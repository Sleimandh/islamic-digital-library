import Link from "next/link";
import { PlaylistPlayer } from "@/components/PlaylistPlayer";
import { VideoPlayer } from "@/components/VideoPlayer";
import type { Video } from "@/lib/types";
import { bookUrl } from "@/lib/urls";

function VideoInfo({ video: v, showBook }: { video: Video; showBook: boolean }) {
  return (
    <div className="flex flex-1 flex-col gap-1.5 p-4">
      <h3 className="font-display text-lg font-bold leading-snug text-brand-900">{v.title}</h3>
      {v.scholar && <p className="text-sm text-muted">{v.kind === "audio" && "بصوت: "}{v.scholar}</p>}
      {showBook && v.book && (
        <p className="mt-auto pt-2 text-sm">
          <span className="text-muted">{v.kind === "audio" ? "كتاب: " : "شرح كتاب: "}</span>
          <Link href={bookUrl(v.book.slug)} className="font-semibold text-brand-700 hover:underline">{v.book.title}</Link>
        </p>
      )}
    </div>
  );
}

/** المقطع الواحد بطاقة في الشبكة، والسلسلة بعرضها كاملاً لأن معها فهرس دروسها. */
export function VideoGrid({ videos, showBook = true, gridClassName = "sm:grid-cols-2 lg:grid-cols-3" }: { videos: Video[]; showBook?: boolean; gridClassName?: string }) {
  return (
    <div className={`grid grid-flow-dense gap-6 ${gridClassName}`}>
      {videos.map((v) => v.playlist_id && v.playlist_items?.length ? (
        <article key={v.id} data-reveal className="col-span-full overflow-hidden rounded-2xl border border-gold-200 bg-white">
          <PlaylistPlayer title={v.title} items={v.playlist_items} audio={v.kind === "audio"}><VideoInfo video={v} showBook={showBook} /></PlaylistPlayer>
        </article>
      ) : (
        <article key={v.id} data-reveal className="flex flex-col overflow-hidden rounded-2xl border border-gold-200 bg-white">
          <VideoPlayer title={v.title} youtube_id={v.youtube_id} playlist_id={v.playlist_id} audio={v.kind === "audio"} />
          <VideoInfo video={v} showBook={showBook} />
        </article>
      ))}
    </div>
  );
}
