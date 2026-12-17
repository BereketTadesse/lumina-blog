import { useId } from "react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { tagPath, useFollowedTags, usePopularTags } from "@/lib/tags-api";
import type { TrendingPeriod } from "@/lib/posts-api";
import { storage } from "@/lib/storage";

interface Props {
  title?: string;
  period?: TrendingPeriod;
  limit?: number;
  /** Highlight this tag (e.g. the topic page you're on). */
  activeTag?: string;
  /** Also list the topics the signed-in user follows. */
  showFollowed?: boolean;
  className?: string;
}

const chip = "rounded-full border px-3 py-1 text-sm font-medium transition-colors";

/** Popular topics (GET /api/tags/popular) as links to their topic pages. */
export const PopularTopics = ({
  title = "Popular topics",
  period = "all",
  limit = 12,
  activeTag,
  showFollowed = false,
  className,
}: Props) => {
  const headingId = useId();
  const { data: tags = [], isLoading } = usePopularTags(period, limit);
  const { data: followed = [] } = useFollowedTags();
  const loggedIn = storage.getIsLoggedIn();

  if (!isLoading && tags.length === 0 && !(showFollowed && followed.length)) return null;

  const renderChip = (tag: string, count?: number) => (
    <li key={tag}>
      <Link
        to={tagPath(tag)}
        aria-current={tag === activeTag ? "page" : undefined}
        className={cn(
          chip,
          "inline-flex items-center gap-1.5",
          tag === activeTag
            ? "border-primary bg-primary text-primary-foreground"
            : "border-border bg-background hover:border-primary/40 hover:text-primary",
        )}
      >
        #{tag}
        {count !== undefined && <span className="text-xs opacity-60">{count}</span>}
      </Link>
    </li>
  );

  return (
    <section aria-labelledby={headingId} className={className}>
      {showFollowed && loggedIn && followed.length > 0 && (
        <div className="mb-5">
          <h2 className="font-heading text-lg font-bold">Your topics</h2>
          <ul className="mt-3 flex flex-wrap gap-2">{followed.map((t) => renderChip(t))}</ul>
        </div>
      )}

      <h2 id={headingId} className="font-heading text-lg font-bold">
        {title}
      </h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {isLoading
          ? Array.from({ length: 8 }).map((_, i) => (
              <li key={i}>
                <Skeleton className="h-7 w-20 rounded-full" />
              </li>
            ))
          : tags.map((t) => renderChip(t.tag, t.postCount))}
      </ul>
    </section>
  );
};
