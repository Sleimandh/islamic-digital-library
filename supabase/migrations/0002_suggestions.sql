-- اقتراحات الزوار: نوع الرسالة ورابط الصفحة، والاسم والبريد اختياريان
alter table public.contact_messages add column if not exists kind text not null default 'other';
alter table public.contact_messages add column if not exists page_url text;
alter table public.contact_messages alter column name drop not null;
alter table public.contact_messages alter column email drop not null;

alter table public.contact_messages drop constraint if exists contact_messages_kind_check;
alter table public.contact_messages add constraint contact_messages_kind_check
  check (kind in ('book', 'author', 'improvement', 'error', 'other'));
alter table public.contact_messages drop constraint if exists contact_messages_page_url_check;
alter table public.contact_messages add constraint contact_messages_page_url_check
  check (page_url is null or char_length(page_url) <= 500);

create index if not exists contact_messages_kind_idx on public.contact_messages (kind, created_at desc);
