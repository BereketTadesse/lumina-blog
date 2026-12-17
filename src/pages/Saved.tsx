import { useState } from "react";
import { Link } from "react-router-dom";
import { AppLayout } from "@/components/layout/AppLayout";
import { PostTile } from "@/components/PostTile";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSavedPosts } from "@/lib/posts-api";
import type { Post } from "@/lib/storage";

/** Posts the user saved for later, most recently saved first. */
const Saved = () => {
  const [selected, setSelected] = useState<Post | null>(null);
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useSavedPosts();
  // A page can be short (posts turned back into drafts are hidden), so keep paging on hasNextPage.
  const posts = data?.pages.flatMap((page) => page.posts) ?? [];

  return (
    <AppLayout>
      <header className="mb-8">
        <h1 className="font-heading text-4xl font-bold">Saved</h1>
        <p className="mt-2 text-muted-foreground">Posts you saved to read later, newest saves first.</p>
      </header>

      {isLoading ? (
        <div className="grid gap-6 sm:grid-cols-2">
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
      ) : isError ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="font-medium">Your saved posts didn't load.</p>
          <Button variant="outline" className="mt-4" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : posts.length === 0 && !hasNextPage ? (
        <div className="rounded-xl border border-dashed border-border p-12 text-center">
          <p className="font-medium">No saved posts yet.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Tap the bookmark on any post to keep it here for later.
          </p>
          <Button asChild className="mt-5">
            <Link to="/explore">Browse posts</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="grid gap-6 sm:grid-cols-2">
            {posts.map((post) => (
              <PostTile key={post.id} post={post} onOpen={setSelected} />
            ))}
          </div>
          {hasNextPage && (
            <div className="mt-8 text-center">
              <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
                {isFetchingNextPage ? "Loading..." : "Load more"}
              </Button>
            </div>
          )}
        </>
      )}

      <ReadMoreModal post={selected} open={!!selected} onOpenChange={(open) => !open && setSelected(null)} />
    </AppLayout>
  );
};

export default Saved;
