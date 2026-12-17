-- قسمان جديدان بجانب «الرد على النصارى» و«الرد على الملاحدة».
-- يُزاح «الرد على الفِرَق» و«منوعات» درجتين في الترتيب فقط.
update public.categories set sort_order = 19 where slug = 'refuting-sects';
update public.categories set sort_order = 20 where slug = 'misc';

insert into public.categories (slug, name, sort_order, description) values
  ('refuting-hindus-buddhists', 'الرد على الهندوس والبوذية', 17, 'الرد على عقائد الهندوسية والبوذية وبيان بطلانها.'),
  ('refuting-sorcery',          'الرد على السحر والشعوذة',  18, 'بيان حكم السحر والكهانة والشعوذة والرد على أهلها.')
on conflict (slug) do update set name = excluded.name, sort_order = excluded.sort_order;
