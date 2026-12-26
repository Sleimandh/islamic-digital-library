-- =====================================================================
-- نوع المقطع: شرح للعلماء (explanation) أو قراءة صوتية للكتاب نفسه (audio).
-- القراءة الصوتية مرتبطة بكتاب دائماً، وتظهر حيث يظهر كتابها.
-- =====================================================================
alter table public.videos add column if not exists kind text not null default 'explanation'
  constraint videos_kind_check check (kind in ('explanation', 'audio'))
  constraint videos_audio_has_book check (kind <> 'audio' or book_id is not null);
