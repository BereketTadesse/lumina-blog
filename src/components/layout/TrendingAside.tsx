import { useId, useState } from "react";
import { BlogImage } from "@/components/BlogImage";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingWriters } from "@/components/layout/TrendingWriters";
import { cn } from "@/lib/utils";
import { useTrending, type TrendingPeriod, type TrendingPost } from "@/lib/posts-api";

const PERIODS: { value: TrendingPeriod; label: string; phrase: string; empty: string; emptyWriters: string }[] = [
  { value: "day", label: "Today", phrase: "today", empty: "Nothing trending today yet.", emptyWriters: "No trending writers today yet." },
  { value: "week", label: "Week", phrase: "this week", empty: "Nothing trending this week yet.", emptyWriters: "No trending writers this week yet." },
  { value: "month", label: "Month", phrase: "this month", empty: "Nothing trending this month yet.", emptyWriters: "No trending writers this month yet." },
  { value: "all", label: "All time", phrase: "all time", empty: "No one has liked or shared a post yet.", emptyWriters: "No trending writers yet. Check back later." },
];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * The period's numbers (trending.likes / trending.shares), never the post's
 * all-time likesCount / shareCount, which the post cards already show.
 */
const periodStats = (post: TrendingPost, phrase: string) => {
  const parts: string[] = [];
  if (post.trending.likes > 0) parts.push(plural(post.trending.likes, "like"));
  if (post.trending.shares > 0) parts.push(plural(post.trending.shares, "share"));
  return parts.length ? `${parts.join(", ")} ${phrase}` : "";
};

/** The backend's stand-in when a post has no cover; not worth showing as a thumbnail. */
const hasRealCover = (url?: string) => !!url && !/placeholder\.com|No\+Image/i.test(url);

const Thumb = ({ post }: { post: TrendingPost }) =>
  hasRealCover(post.coverImage) ? (
    <BlogImage
      src={post.coverImage}
      alt=""
      sizes="64px"
      loading="lazy"
      className="h-14 w-14 shrink-0 rounded-lg object-cover"
      fallbackClassName="h-14 w-14 shrink-0 rounded-lg"
    />
  ) : (
    <span
      aria-hidden="true"
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-lg bg-accent font-heading text-xl font-bold text-accent-foreground"
    >
      {post.title.trim().charAt(0).toUpperCase() || "W"}
    </span>
  );

interface TrendingAsideProps {
  limit?: number;
  className?: string;
}

/** Trending posts and writers for one period (GET /api/posts/trending, /api/users/trending). */
export const TrendingAside = ({ limit = 5, className }: TrendingAsideProps) => {
  const headingId = useId();
  const [period, setPeriod] = useState<TrendingPeriod>("week");
  const [selected, setSelected] = useState<TrendingPost | null>(null);
  const { data, isLoading, isError, refetch } = useTrending(period, limit);
  const current = PERIODS.find((p) => p.value === period) ?? PERIODS[1];
  const posts = data?.posts ?? [];

  return (
    <section aria-labelledby={headingId} className={className}>
      <h2 id={headingId} className="font-heading text-lg font-bold">
        Trending
      </h2>

      <div role="group" aria-label="Trending period" className="mt-3 flex gap-1 rounded-lg bg-secondary p-1">
        {PERIODS.map((p) => (
          <button
            key={p.value}
            type="button"
            aria-pressed={period === p.value}
            onClick={() => setPeriod(p.value)}
            className={cn(
              "flex-1 rounded-md px-2 py-1 text-xs font-semibold transition-colors",
              period === p.value
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>

      <h3 className="mt-5 text-sm font-semibold text-muted-foreground">Posts</h3>
      <ol className="mt-1">
        {isLoading &&
          Array.from({ length: Math.min(limit, 4) }).map((_, i) => (
            <li key={i} className="flex gap-3 py-2.5">
              <Skeleton className="h-6 w-5" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <Skeleton className="h-14 w-14 rounded-lg" />
            </li>
          ))}

        {posts.map((post, index) => {
          const stats = periodStats(post, current.phrase);
          return (
            <li key={post.id}>
              <button
                type="button"
                onClick={() => setSelected(post)}
                className="-mx-2 flex w-[calc(100%+1rem)] items-start gap-3 rounded-lg px-2 py-2.5 text-left transition-colors hover:bg-secondary/70"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "w-5 shrink-0 font-heading text-xl font-bold leading-none tabular-nums",
                    index === 0 ? "text-primary" : "text-muted-foreground/60",
                  )}
                >
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-sm font-semibold leading-snug">{post.title}</span>
                  <span className="mt-1 block truncate text-xs text-muted-foreground">
                    {post.authorFullName || post.authorUsername}
                  </span>
                  {stats && <span className="mt-0.5 block text-xs font-medium text-primary">{stats}</span>}
                </span>
                <Thumb post={post} />
              </button>
            </li>
          );
        })}
      </ol>

      {!isLoading && isError && (
        <div className="py-3 text-sm text-muted-foreground">
          <p>Trending didn't load.</p>
          <button type="button" onClick={() => refetch()} className="mt-1 font-semibold text-primary hover:underline">
            Try again
          </button>
        </div>
      )}

      {!isLoading && !isError && posts.length === 0 && (
        <div className="py-3 text-sm text-muted-foreground">
          <p>{current.empty}</p>
          {period !== "all" && (
            <button
              type="button"
              onClick={() => setPeriod("all")}
              className="mt-1 font-semibold text-primary hover:underline"
            >
              Show all time
            </button>
          )}
        </div>
      )}

      <div className="mt-6">
        <TrendingWriters
          period={period}
          phrase={current.phrase}
          emptyText={current.emptyWriters}
          onShowAllTime={period !== "all" ? () => setPeriod("all") : undefined}
          limit={limit}
        />
      </div>

      <ReadMoreModal post={selected} open={!!selected} onOpenChange={(open) => !open && setSelected(null)} />
    </section>
  );
};
