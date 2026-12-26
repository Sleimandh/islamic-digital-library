export type Category = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  parent_id: number | null;
  /** أقسام «طلب العلم الشرعي»: تصنيف المكتبة الذي يستمد منه القسم كتبه. */
  library_category_id?: number | null;
};

export type Author = {
  id: string;
  slug: string;
  name: string;
  full_name: string | null;
  birth_year: string | null;
  death_year: string | null;
  bio: string | null;
  photo_key: string | null;
  is_featured: boolean;
  first_letter?: string;
  created_at: string;
};

export type AuthorRef = Pick<Author, "id" | "slug" | "name">;

export type BookVolume = {
  id: string;
  volume_number: number;
  title: string | null;
  file_key: string;
  file_size: number | null;
  file_name: string | null;
  pages: number | null;
};

export type Book = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author_id: string | null;
  description: string | null;
  pages: number | null;
  language: string;
  publisher: string | null;
  edition: string | null;
  file_key: string | null;
  file_size: number | null;
  file_name: string | null;
  cover_key: string | null;
  is_featured: boolean;
  is_published: boolean;
  download_count: number;
  volume_count?: number;
  created_at: string;
  updated_at: string;
  author: AuthorRef | null;
  categories: Pick<Category, "id" | "slug" | "name">[];
  /** مجلدات الكتاب مرتبة (فارغة للكتب ذات الملف الواحد أو عند عدم تحميلها في الاستعلام). */
  volumes: BookVolume[];
};

/** شرح مرئي من يوتيوب مرتبط بقسم أو كتاب أو بهما. */
/** درس من قائمة تشغيل؛ العنوان فارغ إن تعذّرت قراءته. */
export type PlaylistItem = { id: string; title: string };

export type Video = {
  id: string;
  /** شرح للعلماء، أو قراءة صوتية للكتاب نفسه (والعالم حينها هو القارئ). */
  kind: "explanation" | "audio";
  title: string;
  scholar: string | null;
  youtube_id: string | null;
  playlist_id: string | null;
  /** دروس قائمة التشغيل بترتيبها (فارغ: مقطع واحد، أو قائمة لم تُقرأ دروسها). */
  playlist_items: PlaylistItem[] | null;
  category_id: number | null;
  book_id: string | null;
  /** فارغ: يأخذ الشرح مستوى كتابه في القسم. */
  level: Level | null;
  sort_order: number;
  is_published: boolean;
  book: Pick<Book, "id" | "slug" | "title"> | null;
};

export type BookSort = "newest" | "downloads" | "title" | "relevance";

/** مستوى الدراسة في أقسام «طلب العلم الشرعي». */
export type Level = 1 | 2 | 3;

export type QuestionInput = {
  question: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
};

/** سؤال اختيار من متعدد. test: ‏0 التمهيدي (أو اختبار التصنيف)، و1–3 اختبارات المستويات. */
export type QuizQuestion = QuestionInput & {
  id: string;
  category_id: number;
  test: number;
  sort_order: number;
  is_published: boolean;
};

/** بطاقة تعليمية. level فارغ: بطاقة عامة لا تخص مستوى بعينه. */
export type LearningCard = {
  id: string;
  category_id: number;
  level: Level | null;
  front: string;
  back: string;
  sort_order: number;
  is_published: boolean;
};
