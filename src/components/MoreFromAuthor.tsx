import { ArrowRight } from "lucide-react";
import type { Post } from "@/lib/storage";
import { useUserBlogs } from "@/lib/posts-api";
import { readingMinutes, toPlainExcerpt } from "@/lib/markdown";
import { BlogImage } from "@/components/BlogImage";
import { Skeleton } from "@/components/ui/skeleton";

interface Props {
  authorId?: string;
  authorName: string;
  excludePostId: string;
  onSelect: (post: Post) => void;
  onSeeAll?: () => void;
  limit?: number;
}

export const MoreFromAuthor = ({ authorId, authorName, excludePostId, onSelect, onSeeAll, limit = 3 }: Props) => {
  const { data = [], isLoading } = useUserBlogs(authorId);
  const others = data.filter((p) => p.id !== excludePostId);
  const posts = others.slice(0, limit);

  if (!authorId) return null;
  if (!isLoading && posts.length === 0) return null;

  return (
    <section aria-labelledby="more-from-author" className="space-y-4 border-t pt-6">
      <div className="flex items-baseline justify-between gap-4">
        <h3 id="more-from-author" className="font-heading text-lg font-semibold">
          More from {authorName}
        </h3>
        {onSeeAll && others.length > limit && (
          <button
            type="button"
            onClick={onSeeAll}
            className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            See all <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {isLoading
          ? Array.from({ length: limit }).map((_, i) => (
              <div key={i} className="space-y-2">
                <Skeleton className="aspect-[16/10] w-full rounded-xl" />
                <Skeleton className="h-4 w-4/5" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            ))
          : posts.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelect(p)}
                className="group flex flex-col gap-2 rounded-xl text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl bg-muted">
                  {p.coverImage && (
                    <BlogImage
                      src={p.coverImage}
                      alt=""
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      fallbackClassName="h-full w-full object-cover"
                    />
                  )}
                </div>
                <p className="line-clamp-2 font-heading text-sm font-semibold leading-snug group-hover:text-primary">
                  {p.title}
                </p>
                <p className="line-clamp-2 text-xs text-muted-foreground">{toPlainExcerpt(p.content, 90)}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(p.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })} ·{" "}
                  {readingMinutes(p.content)} min read
                </p>
              </button>
            ))}
      </div>
    </section>
  );
};
