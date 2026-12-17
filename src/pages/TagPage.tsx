import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Check, Hash, Plus, Rss } from "lucide-react";
import { toast } from "sonner";
import { Navbar } from "@/components/Navbar";
import { AppLayout } from "@/components/layout/AppLayout";
import { PostTile } from "@/components/PostTile";
import { PopularTopics } from "@/components/PopularTopics";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getErrorMessage } from "@/lib/api/client";
import { type Post, storage } from "@/lib/storage";
import { normalizeTag, tagPath, useTagInfo, useTagPosts, useToggleTagFollow } from "@/lib/tags-api";
import { cn } from "@/lib/utils";

const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

/** /tag/:tag — every published post with a topic, and a button to follow it. */
const TagPage = () => {
  const { tag: rawTag = "" } = useParams();
  const navigate = useNavigate();
  const tag = normalizeTag(rawTag); // the router has already URL-decoded it
  const [selected, setSelected] = useState<Post | null>(null);
  const loggedIn = storage.getIsLoggedIn();

  const info = useTagInfo(tag);
  const posts = useTagPosts(tag);
  const toggleFollow = useToggleTagFollow();

  // Use the backend's spelling as the canonical URL: /tag/React%20JS -> /tag/react-js.
  const canonical = info.data?.tag || tag;
  useEffect(() => {
    if (canonical && rawTag !== canonical) navigate(tagPath(canonical), { replace: true });
  }, [canonical, rawTag, navigate]);

  useEffect(() => {
    document.title = canonical ? `#${canonical} · Weg Blog` : "Topic · Weg Blog";
  }, [canonical]);

  // Load the next page when the end of the list scrolls into view.
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = posts;
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && !isFetchingNextPage && void fetchNextPage(),
      { rootMargin: "0px 0px 400px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const allPosts = posts.data?.pages.flatMap((p) => p.posts) ?? [];
  const isFollowing = info.data?.isFollowing ?? false;

  const onToggleFollow = () => {
    toggleFollow.mutate(
      { tag: canonical, follow: !isFollowing },
      {
        onSuccess: (r) => toast.success(r.isFollowing ? `Following #${r.tag}` : `Unfollowed #${r.tag}`),
        onError: (error) => toast.error(getErrorMessage(error, "Couldn't update this topic. Try again.")),
      },
    );
  };

  const gridCols = loggedIn ? "sm:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";

  const content = !tag ? (
    <div className="rounded-xl border border-dashed border-border p-12 text-center">
      <p className="font-medium">That isn't a valid topic.</p>
      <Link to="/explore" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
        Browse topics on Explore
      </Link>
    </div>
  ) : (
    <>
      <header className="flex flex-col gap-6 border-b border-border pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <Hash className="h-8 w-8" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Topic</p>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight md:text-5xl">{canonical}</h1>
            <div className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {info.isLoading ? (
                <Skeleton className="inline-block h-4 w-40 align-middle" />
              ) : info.data ? (
                <>
                  {plural(info.data.postCount, "post")} · {plural(info.data.followerCount, "follower")}
                </>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="ghost" size="icon" className="rounded-full" title={`RSS feed for #${canonical}`}>
            <a href={`/rss/tag/${encodeURIComponent(canonical)}`} aria-label={`RSS feed for #${canonical}`}>
              <Rss className="h-4 w-4" />
            </a>
          </Button>
          {loggedIn ? (
            <Button
              type="button"
              onClick={onToggleFollow}
              disabled={info.isLoading || toggleFollow.isPending}
              variant={isFollowing ? "outline" : "default"}
              aria-pressed={isFollowing}
              className={cn("min-w-[8.5rem] rounded-full", isFollowing && "border-primary/30 text-primary")}
            >
              {isFollowing ? <Check className="mr-1.5 h-4 w-4" /> : <Plus className="mr-1.5 h-4 w-4" />}
              {isFollowing ? "Following" : "Follow topic"}
            </Button>
          ) : (
            <Button asChild variant="outline" className="rounded-full">
              <Link to="/signin">Sign in to follow</Link>
            </Button>
          )}
        </div>
      </header>

      {isFollowing && (
        <p className="mt-4 text-sm text-muted-foreground">
          New #{canonical} posts will show up in your Following feed.
        </p>
      )}

      <PopularTopics period="week" limit={10} activeTag={canonical} title="Trending topics" className="mt-8 xl:hidden" />

      <div className="mt-10">
        {posts.isLoading ? (
          <div className={`grid gap-6 ${gridCols}`}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : posts.isError ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <p className="font-medium">Posts didn't load.</p>
            <button type="button" onClick={() => void posts.refetch()} className="mt-2 text-sm font-semibold text-primary hover:underline">
              Try again
            </button>
          </div>
        ) : allPosts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <p className="font-medium">No posts tagged #{canonical} yet.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {loggedIn ? "Write the first one, or follow the topic to hear about new posts." : "Check back soon."}
            </p>
          </div>
        ) : (
          <>
            <div className={`grid gap-6 ${gridCols}`}>
              {allPosts.map((post, i) => (
                <PostTile key={post.id} post={post} onOpen={setSelected} featured={i === 0} />
              ))}
            </div>
            {hasNextPage && <div ref={sentinelRef} className="h-1" aria-hidden />}
            {isFetchingNextPage && <p className="py-6 text-center text-sm text-muted-foreground">Loading more…</p>}
          </>
        )}
      </div>

      <ReadMoreModal post={selected} open={!!selected} onOpenChange={(open) => !open && setSelected(null)} />
    </>
  );

  if (loggedIn) {
    return (
      <AppLayout aside={<PopularTopics period="week" limit={15} activeTag={canonical} title="Trending topics" showFollowed />}>
        {content}
      </AppLayout>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container max-w-6xl flex-1 py-12 md:py-14">{content}</div>
    </div>
  );
};

export default TagPage;
