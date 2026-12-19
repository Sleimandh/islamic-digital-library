-- =====================================================================
-- الكتب متعددة المجلدات: كتاب واحد له عدة ملفات PDF (مجلد لكل ملف).
-- الكتب ذات الملف الواحد تبقى كما هي (books.file_key).
-- =====================================================================

create table if not exists public.book_volumes (
  id            uuid primary key default gen_random_uuid(),
  book_id       uuid not null references public.books(id) on delete cascade,
  volume_number int  not null check (volume_number > 0),
  title         text check (char_length(title) <= 300),  -- عنوان اختياري للمجلد
  file_key      text not null,                            -- مسار ملف PDF داخل R2
  file_size     bigint,
  file_name     text,
  pages         int check (pages is null or pages > 0),
  created_at    timestamptz not null default now(),
  unique (book_id, volume_number)
);

create index if not exists book_volumes_book_idx on public.book_volumes (book_id, volume_number);

-- عدد مجلدات كل كتاب (للتصفية والعرض في لوحة التحكم دون استعلامات إضافية)
alter table public.books add column if not exists volume_count int not null default 0;

create or replace function public.book_volumes_changed()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_book uuid := coalesce(new.book_id, old.book_id);
begin
  update public.books
     set volume_count = (select count(*) from public.book_volumes where book_id = v_book)
   where id = v_book;
  return null;
end;
$$;

drop trigger if exists book_volumes_changed on public.book_volumes;
create trigger book_volumes_changed
after insert or delete on public.book_volumes
for each row execute function public.book_volumes_changed();

-- سياسات أمان الصفوف
alter table public.book_volumes enable row level security;

drop policy if exists "public read book_volumes" on public.book_volumes;
create policy "public read book_volumes" on public.book_volumes for select using (
  public.is_admin() or exists (select 1 from public.books b where b.id = book_id and b.is_published)
);
drop policy if exists "admin write book_volumes" on public.book_volumes;
create policy "admin write book_volumes" on public.book_volumes for all
  using (public.is_admin()) with check (public.is_admin());

grant select on public.book_volumes to anon, authenticated;
grant all on public.book_volumes to authenticated;
