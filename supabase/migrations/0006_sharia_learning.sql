-- =====================================================================
-- «طلب العلم الشرعي»: تصنيف لتعلّم علوم الشريعة، فيه قسم لكل علم.
-- صفحة كل قسم تعرض كتبه مع كتب التصنيف المقابل له في المكتبة
-- (library_category_id)، وشروح العلماء المرئية (videos) التي يضيفها المشرف.
-- =====================================================================

-- التصنيف الذي يستمد منه القسم كتبه، فلا يلزم إعادة تصنيف الكتب الموجودة
alter table public.categories add column if not exists library_category_id int references public.categories(id) on delete set null;

insert into public.categories (slug, name, sort_order, description) values
  ('learn-sharia', 'طلب العلم الشرعي', 0, 'ابدأ طلب العلم من هنا: اختر العلم الذي تريد دراسته لتجد كتبه وشروح العلماء المرئية عليها.')
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order, description = excluded.description;

insert into public.categories (slug, name, sort_order, description, parent_id, library_category_id)
select v.slug, v.name, v.sort_order, v.description, p.id, l.id
from (values
  ('learn-aqeedah',        'تعلّم العقيدة',            1,  'aqeedah',            'كتب التوحيد وأصول الإيمان وشروح العلماء عليها.'),
  ('learn-fiqh',           'تعلّم الفقه',              2,  'fiqh',               'كتب الفقه في العبادات والمعاملات وشروح العلماء عليها.'),
  ('learn-usul-al-fiqh',   'تعلّم أصول الفقه',         3,  'usul-al-fiqh',       'كتب أصول الفقه وقواعد الاستنباط وشروح العلماء عليها.'),
  ('learn-hadith',         'تعلّم الحديث',             4,  'hadith',             'كتب السنة النبوية ومتونها وشروح العلماء عليها.'),
  ('learn-mustalah',       'تعلّم مصطلح الحديث',       5,  'mustalah-al-hadith', 'كتب علوم الحديث وقواعد الرواية وشروح العلماء عليها.'),
  ('learn-tafsir',         'تعلّم التفسير',            6,  'tafsir',             'كتب تفسير القرآن الكريم ودروس العلماء فيها.'),
  ('learn-ulum-al-quran',  'تعلّم علوم القرآن',        7,  'ulum-al-tafsir',     'كتب علوم القرآن وأصول التفسير وشروح العلماء عليها.'),
  ('learn-tajweed',        'تعلّم التجويد',            8,  'tajweed',            'متون التجويد وأحكام التلاوة وشروح العلماء عليها.'),
  ('learn-arabic',         'تعلّم اللغة العربية',      9,  'arabic-language',    'كتب النحو والصرف والبلاغة وشروح العلماء عليها.'),
  ('learn-seerah',         'تعلّم السيرة النبوية',     10, 'seerah',             'كتب سيرة النبي ﷺ ودروس العلماء فيها.'),
  ('learn-tazkiyah',       'تعلّم التزكية والآداب',    11, 'tazkiyah',           'كتب الرقائق وآداب طالب العلم وشروح العلماء عليها.')
) as v(slug, name, sort_order, library_slug, description)
cross join (select id from public.categories where slug = 'learn-sharia') p
left join public.categories l on l.slug = v.library_slug
on conflict (slug) do update
  set name = excluded.name, sort_order = excluded.sort_order, description = excluded.description,
      parent_id = excluded.parent_id, library_category_id = excluded.library_category_id;

-- ---------------------------------------------------------------------
-- الشروح المرئية: مقطع أو قائمة تشغيل من يوتيوب، مرتبطة بقسم أو كتاب أو بهما معاً
-- ---------------------------------------------------------------------
create table if not exists public.videos (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (char_length(title) between 1 and 300),
  scholar      text check (char_length(scholar) <= 200),            -- اسم الشيخ الشارح
  youtube_id   text check (youtube_id ~ '^[A-Za-z0-9_-]{11}$'),
  playlist_id  text check (playlist_id ~ '^[A-Za-z0-9_-]{10,64}$'),
  category_id  int  references public.categories(id) on delete cascade,
  book_id      uuid references public.books(id) on delete cascade,
  sort_order   int  not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint videos_has_source check (youtube_id is not null or playlist_id is not null),
  constraint videos_has_target check (category_id is not null or book_id is not null)
);

create index if not exists videos_category_idx on public.videos (category_id, sort_order);
create index if not exists videos_book_idx     on public.videos (book_id, sort_order);

alter table public.videos enable row level security;
create policy "public read videos" on public.videos for select using (is_published or public.is_admin());
create policy "admin write videos" on public.videos for all using (public.is_admin()) with check (public.is_admin());

grant select on public.videos to anon, authenticated;
grant all on public.videos to authenticated;

-- شروح القسم: المرتبطة به مباشرة، والمرتبطة بأي كتاب منشور معروض فيه
create or replace function public.section_videos(p_category_id int)
returns setof public.videos
language sql
stable
as $$
  with cats as (
    select c.id from public.categories c where c.id = p_category_id
    union
    select c.library_category_id from public.categories c where c.id = p_category_id and c.library_category_id is not null
  )
  select v.* from public.videos v
  where v.is_published
    and (v.category_id = p_category_id
      or exists (select 1 from public.book_categories bc
                 join public.books b on b.id = bc.book_id and b.is_published
                 where bc.book_id = v.book_id and bc.category_id in (select id from cats)))
  order by v.sort_order, v.created_at;
$$;

grant execute on function public.section_videos(int) to anon, authenticated;

-- البحث داخل قسم تعلّم يشمل كتب التصنيف المقابل له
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
  own_cats as (
    select c.id, c.library_category_id from public.categories c
    left join public.categories p on p.id = c.parent_id
    where p_category is not null and (c.slug = p_category or p.slug = p_category)
  ),
  cats as (
    select o.id from own_cats o
    union
    select o.library_category_id from own_cats o where o.library_category_id is not null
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
            where bc.book_id = b.id and bc.category_id in (select id from cats)))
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

grant execute on function public.search_books(text, text, uuid, text, int, int) to anon, authenticated;
