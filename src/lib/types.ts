export type Category = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  sort_order: number;
  parent_id: number | null;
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

export type BookSort = "newest" | "downloads" | "title" | "relevance";
