-- تصنيف رئيسي جديد «جرح وتعديل» بعد «مصطلح حديث» مباشرة.
-- الترتيب 11 شاغر في الجدول، فيكفي إزاحة التصنيفات 7 إلى 10 درجة واحدة؛
-- وتبقى بطاقة «مؤلفين» بعد التفاسير لأن CategoryGrid يضعها قبل أول ترتيب يزيد على 11.
update public.categories set sort_order = 8  where slug = 'ulum-al-tafsir';
update public.categories set sort_order = 9  where slug = 'aqeedah';
update public.categories set sort_order = 10 where slug = 'seerah';
update public.categories set sort_order = 11 where slug = 'tafsir';

insert into public.categories (slug, name, sort_order, description) values
  ('jarh-wa-tadil', 'جرح وتعديل', 7, 'كتب الرجال وأحوال الرواة ومراتبهم وأقوال أئمة النقد فيهم.')
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order, description = excluded.description;
