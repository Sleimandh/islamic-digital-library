-- التصنيفات الفرعية: عمود parent_id يربط التصنيف الفرعي بتصنيفه الأب.
-- كتب التصنيف الفرعي تظهر أيضاً في صفحة التصنيف الأب وبحثه.
alter table public.categories add column if not exists parent_id int references public.categories(id) on delete cascade;
create index if not exists categories_parent_idx on public.categories (parent_id);

alter table public.categories drop constraint if exists categories_parent_not_self;
alter table public.categories add constraint categories_parent_not_self check (parent_id is null or parent_id <> id);

-- أقسام «الرد على الفِرَق»
insert into public.categories (slug, name, sort_order, parent_id, description)
select v.slug, v.name, v.sort_order, p.id, v.description
from (values
  ('refuting-ashairah',           'الرد على الأشاعرة',            1, 'كتب في بيان مذهب الأشاعرة في الصفات والإيمان والرد عليه.'),
  ('refuting-sufis',              'الرد على الصوفية',             2, 'كتب في نقد بدع التصوف والطرق الصوفية.'),
  ('refuting-muslim-brotherhood', 'الرد على الإخوان المسلمين',    3, 'كتب في نقد منهج جماعة الإخوان المسلمين.'),
  ('refuting-ahbash',             'الرد على الأحباش',             4, 'كتب في الرد على جماعة الأحباش (جمعية المشاريع).'),
  ('refuting-rafidah',            'الرد على الروافض (الشيعة)',    5, 'كتب في الرد على عقائد الرافضة الإمامية.'),
  ('refuting-druze',              'الرد على الدروز',              6, 'كتب في بيان عقائد الدروز والرد عليها.'),
  ('refuting-nusayris',           'الرد على النصيريين (العلويين)', 7, 'كتب في بيان عقائد النصيرية والرد عليها.'),
  ('refuting-takfiris',           'الرد على التكفيريين (الخوارج)', 8, 'كتب في الرد على الغلو في التكفير ومنهج الخوارج.'),
  ('refuting-tablighi',           'الرد على جماعة التبليغ',       9, 'كتب في نقد منهج جماعة التبليغ والدعوة.')
) as v(slug, name, sort_order, description)
cross join (select id from public.categories where slug = 'refuting-sects') p
on conflict (slug) do update
  set name = excluded.name, sort_order = excluded.sort_order, parent_id = excluded.parent_id, description = excluded.description;

-- البحث بتصنيف أب يشمل كتب تصنيفاته الفرعية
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
  cats as (
    select c.id from public.categories c
    left join public.categories p on p.id = c.parent_id
    where p_category is not null and (c.slug = p_category or p.slug = p_category)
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
