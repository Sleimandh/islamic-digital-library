-- =====================================================================
-- دروس قائمة التشغيل: [{"id": "<معرّف المقطع>", "title": "<عنوانه>"}، …] بترتيبها في يوتيوب.
-- تُقرأ من يوتيوب عند حفظ الشرح في لوحة التحكم، وتبقى فارغة للمقطع الواحد
-- أو إن تعذّرت القراءة (فيُعرض مشغّل القائمة كاملة دون فهرس الدروس).
-- =====================================================================
alter table public.videos add column if not exists playlist_items jsonb
  check (playlist_items is null or (jsonb_typeof(playlist_items) = 'array' and jsonb_array_length(playlist_items) between 1 and 500));
