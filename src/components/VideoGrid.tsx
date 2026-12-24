import Link from "next/link";
import { VideoPlayer } from "@/components/VideoPlayer";
import type { Video } from "@/lib/types";
import { bookUrl } from "@/lib/urls";

export function VideoGrid({ videos, showBook = true, gridClassName = "sm:grid-cols-2 lg:grid-cols-3" }: { videos: Video[]; showBook?: boolean; gridClassName?: string }) {
  return (
    <div className={`grid gap-6 ${gridClassName}`}>
      {videos.map((v) => (
        <article key={v.id} data-reveal className="flex flex-col overflow-hidden rounded-2xl border border-gold-200 bg-white">
          <VideoPlayer title={v.title} youtube_id={v.youtube_id} playlist_id={v.playlist_id} />
          <div className="flex flex-1 flex-col gap-1.5 p-4">
            <h3 className="font-display text-lg font-bold leading-snug text-brand-900">{v.title}</h3>
            {v.scholar && <p className="text-sm text-muted">{v.scholar}</p>}
            {showBook && v.book && (
              <p className="mt-auto pt-2 text-sm">
                <span className="text-muted">شرح كتاب: </span>
                <Link href={bookUrl(v.book.slug)} className="font-semibold text-brand-700 hover:underline">{v.book.title}</Link>
              </p>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
