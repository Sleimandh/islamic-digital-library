-- =====================================================================
-- مستوى البطاقة التعليمية (١ مبتدئ، ٢ متوسط، ٣ متقدم)، كمستويات الكتب والاختبارات.
-- وإن تُرك فارغاً كانت البطاقة عامة، تظهر مع بطاقات القسم كلها دون مستوى معيّن.
-- =====================================================================
alter table public.learning_cards add column if not exists level smallint check (level between 1 and 3);

-- البطاقات المضافة قبل هذا الترحيل في قسم العقيدة مأخوذة كلها من كتب المستوى الأول
update public.learning_cards k set level = 1
from public.categories c
where c.id = k.category_id and c.slug = 'learn-aqeedah' and k.level is null;
