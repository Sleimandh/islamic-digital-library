-- =====================================================================
-- المكتبة الإسلامية الرقمية — مخطط قاعدة البيانات (Supabase / PostgreSQL)
-- شغّل هذا الملف مرة واحدة في Supabase → SQL Editor
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;

-- ---------------------------------------------------------------------
-- تطبيع النص العربي للبحث: حذف التشكيل والتطويل وتوحيد الهمزات والتاء والياء
-- ---------------------------------------------------------------------
create or replace function public.normalize_ar(input text)
returns text
language sql
immutable
parallel safe
as $$
  select trim(lower(
    regexp_replace(
      translate(
        regexp_replace(coalesce(input, ''), '[ً-ٰٟـۖ-ۭ]', '', 'g'),
        'أإآٱؤئىة',
        'ااااوييه'
      ),
      '\s+', ' ', 'g'
    )
  ));
$$;

-- ---------------------------------------------------------------------
-- الجداول
-- ---------------------------------------------------------------------
create table if not exists public.categories (
  id          serial primary key,
  slug        text not null unique,
  name        text not null unique,
  description text,
  sort_order  int  not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists public.authors (
  id           uuid primary key default gen_random_uuid(),
  slug         text not null unique,
  name         text not null,
  full_name    text,
  birth_year   text,
  death_year   text,
  bio          text,
  photo_key    text,
  is_featured  boolean not null default false,
  name_normalized text generated always as (public.normalize_ar(name || ' ' || coalesce(full_name, ''))) stored,
  first_letter text generated always as (left(regexp_replace(public.normalize_ar(name), '^ال', ''), 1)) stored,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.books (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique,
  title          text not null,
  subtitle       text,
  author_id      uuid references public.authors(id) on delete set null,
  description    text,
  pages          int check (pages is null or pages > 0),
  language       text not null default 'العربية',
  publisher      text,
  edition        text,
  file_key       text,              -- مسار ملف PDF داخل Cloudflare R2
  file_size      bigint,            -- بالبايت
  file_name      text,              -- اسم الملف الأصلي
  cover_key      text,              -- مسار صورة الغلاف داخل R2
  is_featured    boolean not null default false,
  is_published   boolean not null default true,
  download_count bigint  not null default 0,
  search_text    text    not null default '',
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create table if not exists public.book_categories (
  book_id     uuid not null references public.books(id) on delete cascade,
  category_id int  not null references public.categories(id) on delete cascade,
  primary key (book_id, category_id)
);

create table if not exists public.downloads (
  id         bigserial primary key,
  book_id    uuid not null references public.books(id) on delete cascade,
  country    text,
  created_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  email      text,
  role       text not null default 'admin' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.contact_messages (
  id         bigserial primary key,
  name       text not null check (char_length(name) between 1 and 200),
  email      text not null check (char_length(email) between 3 and 320),
  subject    text check (char_length(subject) <= 300),
  message    text not null check (char_length(message) between 1 and 5000),
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- الفهارس
-- ---------------------------------------------------------------------
create index if not exists books_search_trgm   on public.books using gin (search_text gin_trgm_ops);
create index if not exists books_created_idx   on public.books (created_at desc) where is_published;
create index if not exists books_downloads_idx on public.books (download_count desc) where is_published;
create index if not exists books_featured_idx  on public.books (is_featured) where is_published and is_featured;
create index if not exists books_author_idx    on public.books (author_id);
create index if not exists book_categories_cat on public.book_categories (category_id);
create index if not exists downloads_book_idx  on public.downloads (book_id, created_at desc);
create index if not exists downloads_date_idx  on public.downloads (created_at desc);
create index if not exists authors_name_trgm   on public.authors using gin (name_normalized gin_trgm_ops);
create index if not exists authors_letter_idx  on public.authors (first_letter);

-- ---------------------------------------------------------------------
-- نص البحث المجمّع لكل كتاب (العنوان + المؤلف + الوصف + التصنيفات)
-- ---------------------------------------------------------------------
create or replace function public.compute_book_search_text(p_book_id uuid)
returns text
language sql
stable
as $$
  select public.normalize_ar(
    coalesce(b.title, '') || ' ' ||
    coalesce(b.subtitle, '') || ' ' ||
    coalesce(a.name, '') || ' ' || coalesce(a.full_name, '') || ' ' ||
    coalesce(b.publisher, '') || ' ' ||
    coalesce((select string_agg(c.name, ' ')
              from public.book_categories bc
              join public.categories c on c.id = bc.category_id
              where bc.book_id = b.id), '') || ' ' ||
    coalesce(b.description, '')
  )
  from public.books b
  left join public.authors a on a.id = b.author_id
  where b.id = p_book_id;
$$;

create or replace function public.books_before_write()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  new.search_text := public.normalize_ar(
    coalesce(new.title, '') || ' ' || coalesce(new.subtitle, '') || ' ' ||
    coalesce((select a.name || ' ' || coalesce(a.full_name, '') from public.authors a where a.id = new.author_id), '') || ' ' ||
    coalesce(new.publisher, '') || ' ' ||
    coalesce((select string_agg(c.name, ' ') from public.book_categories bc
              join public.categories c on c.id = bc.category_id where bc.book_id = new.id), '') || ' ' ||
    coalesce(new.description, '')
  );
  return new;
end;
$$;

drop trigger if exists books_before_write on public.books;
create trigger books_before_write
before insert or update
on public.books
for each row execute function public.books_before_write();

-- تحديث نص البحث عند تغيير تصنيفات الكتاب
create or replace function public.book_categories_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book uuid := coalesce(new.book_id, old.book_id);
begin
  update public.books set search_text = public.compute_book_search_text(v_book) where id = v_book;
  return null;
end;
$$;

drop trigger if exists book_categories_changed on public.book_categories;
create trigger book_categories_changed
after insert or delete on public.book_categories
for each row execute function public.book_categories_changed();

-- تحديث نصوص البحث لكتب المؤلف عند تغيير اسمه
create or replace function public.authors_after_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.name is distinct from old.name or new.full_name is distinct from old.full_name then
    update public.books set search_text = public.compute_book_search_text(id) where author_id = new.id;
  end if;
  return null;
end;
$$;

drop trigger if exists authors_after_update on public.authors;
create trigger authors_after_update
after update on public.authors
for each row execute function public.authors_after_update();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end; $$;

drop trigger if exists authors_touch on public.authors;
create trigger authors_touch before update on public.authors
for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- الصلاحيات
-- ---------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- البحث: يدعم البحث بدون تشكيل، وتصفية حسب التصنيف والمؤلف، وترقيم الصفحات
-- ---------------------------------------------------------------------
create or replace function public.search_books(
  q text default '',
  p_category text default null,   -- slug التصنيف
  p_author uuid default null,
  p_sort text default 'relevance', -- relevance | newest | downloads | title
  p_limit int default 24,
  p_offset int default 0
)
returns table (id uuid, total_count bigint)
language sql
stable
as $$
  with params as (
    select public.normalize_ar(q) as nq,
           array(select '%' || w || '%' from unnest(string_to_array(public.normalize_ar(q), ' ')) w where w <> '') as words
  ),
  matched as (
    select b.id, b.created_at, b.download_count, b.title,
           (case when public.normalize_ar(b.title) = p.nq then 100 else 0 end) +
           (case when public.normalize_ar(b.title) like p.nq || '%' then 50 else 0 end) +
           (case when public.normalize_ar(b.title) like '%' || p.nq || '%' then 25 else 0 end) +
           similarity(b.search_text, p.nq) * 10 as score
    from public.books b, params p
    where b.is_published
      and (cardinality(p.words) = 0 or b.search_text like all (p.words))
      and (p_author is null or b.author_id = p_author)
      and (p_category is null or exists (
            select 1 from public.book_categories bc
            join public.categories c on c.id = bc.category_id
            where bc.book_id = b.id and c.slug = p_category))
  )
  select m.id, count(*) over () as total_count
  from matched m
  order by
    case when p_sort = 'relevance' then m.score end desc nulls last,
    case when p_sort = 'downloads' then m.download_count end desc nulls last,
    case when p_sort = 'title' then m.title end asc nulls last,
    m.created_at desc
  limit greatest(1, least(p_limit, 100)) offset greatest(0, p_offset);
$$;

create or replace function public.search_authors(q text default '', p_limit int default 10)
returns setof public.authors
language sql
stable
as $$
  select * from public.authors
  where name_normalized like '%' || public.normalize_ar(q) || '%'
  order by (case when name_normalized like public.normalize_ar(q) || '%' then 0 else 1 end), name
  limit greatest(1, least(p_limit, 50));
$$;

-- ---------------------------------------------------------------------
-- تسجيل التحميل (يُستدعى من الخادم فقط عبر مسار /api/download)
-- ---------------------------------------------------------------------
create or replace function public.register_download(p_book_id uuid, p_country text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.books set download_count = download_count + 1
  where id = p_book_id and is_published;
  if found then
    insert into public.downloads (book_id, country) values (p_book_id, left(p_country, 8));
  end if;
end;
$$;

-- إحصاءات لوحة التحكم
create or replace function public.download_stats(p_days int default 30)
returns table (day date, total bigint)
language sql
stable
security definer
set search_path = public
as $$
  select d::date as day, count(dl.id) as total
  from generate_series(current_date - (p_days - 1), current_date, interval '1 day') d
  left join public.downloads dl on dl.created_at::date = d::date
  where public.is_admin()
  group by d
  order by d;
$$;

-- ---------------------------------------------------------------------
-- سياسات أمان الصفوف (RLS)
-- ---------------------------------------------------------------------
alter table public.categories       enable row level security;
alter table public.authors          enable row level security;
alter table public.books            enable row level security;
alter table public.book_categories  enable row level security;
alter table public.downloads        enable row level security;
alter table public.admins           enable row level security;
alter table public.contact_messages enable row level security;

-- القراءة العامة
drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories for select using (true);
drop policy if exists "public read authors" on public.authors;
create policy "public read authors" on public.authors for select using (true);
drop policy if exists "public read books" on public.books;
create policy "public read books" on public.books for select using (is_published or public.is_admin());
drop policy if exists "public read book_categories" on public.book_categories;
create policy "public read book_categories" on public.book_categories for select using (true);

-- الكتابة للمشرفين فقط
drop policy if exists "admin write categories" on public.categories;
create policy "admin write categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin write authors" on public.authors;
create policy "admin write authors" on public.authors for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin write books" on public.books;
create policy "admin write books" on public.books for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin write book_categories" on public.book_categories;
create policy "admin write book_categories" on public.book_categories for all using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin read downloads" on public.downloads;
create policy "admin read downloads" on public.downloads for select using (public.is_admin());
drop policy if exists "admin read admins" on public.admins;
create policy "admin read admins" on public.admins for select using (public.is_admin());

-- نموذج التواصل: يستطيع أي زائر الإرسال، والمشرف فقط يقرأ
drop policy if exists "anyone send contact" on public.contact_messages;
create policy "anyone send contact" on public.contact_messages for insert with check (true);
drop policy if exists "admin manage contact" on public.contact_messages;
create policy "admin manage contact" on public.contact_messages for all using (public.is_admin()) with check (public.is_admin());

grant execute on function public.search_books(text, text, uuid, text, int, int) to anon, authenticated;
grant execute on function public.search_authors(text, int) to anon, authenticated;
grant execute on function public.register_download(uuid, text) to anon, authenticated;
grant execute on function public.normalize_ar(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- التصنيفات الأساسية (كما وردت حرفياً). «مؤلفين» قسم مستقل هو دليل المؤلفين.
-- ---------------------------------------------------------------------
insert into public.categories (slug, name, sort_order, description) values
  ('fiqh',               'فقه',               1,  'كتب الفقه الإسلامي في المذاهب المختلفة وأحكام العبادات والمعاملات.'),
  ('usul-al-fiqh',       'أصول فقه',          2,  'قواعد استنباط الأحكام الشرعية من أدلتها التفصيلية.'),
  ('arabic-language',    'لغة عربية',         3,  'النحو والصرف والبلاغة والمعاجم وعلوم العربية.'),
  ('tajweed',            'تجويد',             4,  'أحكام تلاوة القرآن الكريم ومتون التجويد والقراءات.'),
  ('hadith',             'حديث',              5,  'كتب السنة النبوية ومتونها وشروحها.'),
  ('mustalah-al-hadith', 'مصطلح حديث',        6,  'علوم الحديث وقواعد الرواية والجرح والتعديل.'),
  ('ulum-al-tafsir',     'علوم تفسير',        7,  'علوم القرآن وأصول التفسير ومناهج المفسرين.'),
  ('aqeedah',            'عقيدة',             8,  'كتب الاعتقاد والتوحيد وأصول الدين.'),
  ('seerah',             'سيرة نبوية',        9,  'سيرة النبي ﷺ وشمائله وغزواته.'),
  ('tafsir',             'تفاسير قرآن',       10, 'تفاسير القرآن الكريم بالمأثور والرأي.'),
  ('tazkiyah',           'تزكية نفس',         12, 'كتب الرقائق والآداب وتزكية النفوس.'),
  ('islamic-medicine',   'طب إسلامي',         13, 'الطب النبوي وكتب الطب في التراث الإسلامي.'),
  ('history',            'تاريخ',             14, 'التاريخ الإسلامي والتراجم والحضارة.'),
  ('refuting-christians','الرد على النصارى',  15, 'كتب مقارنة الأديان والرد على عقائد النصارى.'),
  ('refuting-atheists',  'الرد على الملاحدة', 16, 'الرد على الإلحاد والشبهات المعاصرة.'),
  ('refuting-sects',     'الرد على الفِرَق',  17, 'الرد على الفرق المخالفة وبيان مقالاتها.'),
  ('misc',               'منوعات',            18, 'كتب متنوعة في شتى أبواب المعرفة الإسلامية.')
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;

-- صلاحيات الأدوار (الحماية الفعلية عبر سياسات RLS أعلاه)
grant usage on schema public to anon, authenticated;
grant select on public.categories, public.authors, public.books, public.book_categories to anon, authenticated;
grant insert on public.contact_messages to anon, authenticated;
grant all on public.categories, public.authors, public.books, public.book_categories,
             public.downloads, public.admins, public.contact_messages to authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;
