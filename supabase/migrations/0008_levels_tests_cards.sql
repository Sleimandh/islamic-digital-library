-- =====================================================================
-- مستويات أقسام «طلب العلم الشرعي»، واختبارات «اختبر معلوماتك» لكل تصنيف،
-- والبطاقات التعليمية. المحتوى كله يضيفه المشرف من لوحة التحكم.
-- =====================================================================

-- ---------------------------------------------------------------------
-- مستوى الكتاب داخل قسم التعلّم (١ مبتدئ، ٢ متوسط، ٣ متقدم).
-- المستوى خاص بالقسم: قد يكون الكتاب مبتدئاً في قسم ومتوسطاً في آخر.
-- ---------------------------------------------------------------------
create table if not exists public.section_book_levels (
  category_id int      not null references public.categories(id) on delete cascade,
  book_id     uuid     not null references public.books(id) on delete cascade,
  level       smallint not null check (level between 1 and 3),
  sort_order  int      not null default 0,
  created_at  timestamptz not null default now(),
  primary key (category_id, book_id)
);
create index if not exists section_book_levels_book_idx on public.section_book_levels (book_id);

-- مستوى الشرح المرئي؛ وإن تُرك فارغاً أخذ الشرح مستوى كتابه في القسم
alter table public.videos add column if not exists level smallint check (level between 1 and 3);

-- كتب مستويات القسم المنشورة، ما دامت ما زالت معروضة فيه (مباشرة أو عبر تصنيفه المقابل)
create or replace function public.section_level_books(p_category_id int)
returns table (book_id uuid, level smallint)
language sql
stable
as $$
  select l.book_id, l.level
  from public.section_book_levels l
  join public.categories c on c.id = l.category_id
  join public.books b on b.id = l.book_id and b.is_published
  where l.category_id = p_category_id
    and exists (select 1 from public.book_categories bc
                where bc.book_id = l.book_id and bc.category_id in (c.id, c.library_category_id))
  order by l.level, l.sort_order, b.title;
$$;

-- ---------------------------------------------------------------------
-- أسئلة الاختبارات (اختيار من متعدد).
-- test = 0: الاختبار التمهيدي لأقسام التعلّم، أو الاختبار الوحيد لبقية التصنيفات.
-- test = 1..3: اختبارات مستويات أقسام التعلّم.
-- ---------------------------------------------------------------------
create table if not exists public.quiz_questions (
  id            uuid primary key default gen_random_uuid(),
  category_id   int      not null references public.categories(id) on delete cascade,
  test          smallint not null default 0 check (test between 0 and 3),
  question      text     not null check (char_length(question) between 1 and 1000),
  options       text[]   not null check (cardinality(options) between 2 and 6 and array_position(options, null) is null),
  correct_index smallint not null,
  explanation   text     check (char_length(explanation) <= 2000),
  sort_order    int      not null default 0,
  is_published  boolean  not null default true,
  created_at    timestamptz not null default now(),
  constraint quiz_correct_in_range check (correct_index >= 0 and correct_index < cardinality(options))
);
create index if not exists quiz_questions_test_idx on public.quiz_questions (category_id, test, sort_order);

-- عدد أسئلة كل اختبار (تسري عليه سياسات القارئ، فالزائر يرى عدد المنشور فقط)
create or replace view public.quiz_counts with (security_invoker = true) as
  select category_id, test, count(*)::int as total, (count(*) filter (where is_published))::int as published
  from public.quiz_questions
  group by category_id, test;

-- ---------------------------------------------------------------------
-- البطاقات التعليمية: وجه (سؤال أو مصطلح) وظهر (جواب أو تعريف)
-- ---------------------------------------------------------------------
create table if not exists public.learning_cards (
  id           uuid primary key default gen_random_uuid(),
  category_id  int  not null references public.categories(id) on delete cascade,
  front        text not null check (char_length(front) between 1 and 500),
  back         text not null check (char_length(back) between 1 and 2000),
  sort_order   int  not null default 0,
  is_published boolean not null default true,
  created_at   timestamptz not null default now()
);
create index if not exists learning_cards_category_idx on public.learning_cards (category_id, sort_order);

-- ---------------------------------------------------------------------
-- سياسات أمان الصفوف: القراءة للجميع، والكتابة للمشرف
-- ---------------------------------------------------------------------
alter table public.section_book_levels enable row level security;
alter table public.quiz_questions      enable row level security;
alter table public.learning_cards      enable row level security;

create policy "public read section_book_levels" on public.section_book_levels for select using (true);
create policy "admin write section_book_levels" on public.section_book_levels for all using (public.is_admin()) with check (public.is_admin());
create policy "public read quiz_questions" on public.quiz_questions for select using (is_published or public.is_admin());
create policy "admin write quiz_questions" on public.quiz_questions for all using (public.is_admin()) with check (public.is_admin());
create policy "public read learning_cards" on public.learning_cards for select using (is_published or public.is_admin());
create policy "admin write learning_cards" on public.learning_cards for all using (public.is_admin()) with check (public.is_admin());

grant select on public.section_book_levels, public.quiz_questions, public.learning_cards, public.quiz_counts to anon, authenticated;
grant insert, update, delete on public.section_book_levels, public.quiz_questions, public.learning_cards to authenticated;
grant execute on function public.section_level_books(int) to anon, authenticated;
