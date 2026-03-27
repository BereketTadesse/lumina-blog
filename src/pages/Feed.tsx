import { useCallback, useEffect, useRef, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { FeedItem } from "@/components/FeedItem";
import { FeedSkeleton } from "@/components/FeedSkeleton";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Button } from "@/components/ui/button";
import {
  checkForNewFeedPosts,
  fetchFeedPostsPage,
  fetchNewFeedPosts,
} from "@/lib/posts-api";
import { Post } from "@/lib/storage";

const PAGE_SIZE = 10;

const Feed = () => {
  const [posts, setPosts] = useState<Post[]>([]);
  const [newCount, setNewCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isFetchingNew, setIsFetchingNew] = useState(false);
  const [hasNextPage, setHasNextPage] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);

  const firstPostId = posts[0]?.id;
  const lastPostId = posts[posts.length - 1]?.id;

  const mergeUniquePosts = useCallback((incoming: Post[], mode: "append" | "prepend") => {
    if (incoming.length === 0) {
      return;
    }

    setPosts((current) => {
      const existingIds = new Set(current.map((post) => post.id));
      const uniqueIncoming = incoming.filter((post) => !existingIds.has(post.id));

      if (uniqueIncoming.length === 0) {
        return current;
      }

      return mode === "prepend"
        ? [...uniqueIncoming, ...current]
        : [...current, ...uniqueIncoming];
    });
  }, []);

  const loadInitialPosts = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const page = await fetchFeedPostsPage({ limit: PAGE_SIZE });
      setPosts(page.posts);
      setHasNextPage(page.hasNextPage);
      setNewCount(0);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "We couldn't load posts right now.");
      setPosts([]);
      setHasNextPage(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadOlderPosts = useCallback(async () => {
    if (!lastPostId || isLoading || isLoadingMore || !hasNextPage) {
      return;
    }

    setIsLoadingMore(true);

    try {
      const page = await fetchFeedPostsPage({ limit: PAGE_SIZE, after: lastPostId });
      mergeUniquePosts(page.posts, "append");
      setHasNextPage(page.hasNextPage);
    } catch {
      // Preserve the loaded feed if pagination fails temporarily.
    } finally {
      setIsLoadingMore(false);
    }
  }, [hasNextPage, isLoading, isLoadingMore, lastPostId, mergeUniquePosts]);

  const fetchNew = useCallback(async () => {
    if (!firstPostId || isFetchingNew) {
      return;
    }

    setIsFetchingNew(true);
    setError(null);

    try {
      const newestPosts = await fetchNewFeedPosts(firstPostId);
      mergeUniquePosts(newestPosts, "prepend");
      setNewCount(0);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      // Keep the current feed visible if the refresh request fails.
    } finally {
      setIsFetchingNew(false);
    }
  }, [firstPostId, isFetchingNew, mergeUniquePosts]);

  useEffect(() => {
    void loadInitialPosts();
  }, [loadInitialPosts]);

  useEffect(() => {
    const sentinel = sentinelRef.current;

    if (!sentinel || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];

        if (entry?.isIntersecting) {
          void loadOlderPosts();
        }
      },
      {
        root: null,
        rootMargin: "0px 0px 320px 0px",
      }
    );

    observer.observe(sentinel);

    return () => observer.disconnect();
  }, [hasNextPage, loadOlderPosts]);

  useEffect(() => {
    if (!firstPostId) {
      return;
    }

    const intervalId = window.setInterval(async () => {
      try {
        const count = await checkForNewFeedPosts(firstPostId);
        setNewCount(count);
      } catch {
        // Keep polling failures quiet so the feed stays usable.
      }
    }, 30000);

    return () => window.clearInterval(intervalId);
  }, [firstPostId]);

  const showEmptyState = !isLoading && !error && posts.length === 0;

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {newCount > 0 && (
        <div className="sticky top-20 z-40 flex justify-center px-4">
          <Button
            onClick={() => void fetchNew()}
            disabled={isFetchingNew}
            className="rounded-full px-5 shadow-lg"
          >
            {isFetchingNew ? "Loading new posts..." : `See New Posts (${newCount})`}
          </Button>
        </div>
      )}

      <div>
        {isLoading && <FeedSkeleton />}
        {error && (
          <div className="p-8 text-center text-muted-foreground">{error}</div>
        )}
        {showEmptyState && (
          <div className="p-8 text-center text-muted-foreground">
            No posts are available yet.
          </div>
        )}
        {!isLoading &&
          !error &&
          posts.map((post) => (
            <FeedItem key={post.id} post={post} onReadMore={setSelectedPost} />
          ))}
        {!isLoading && !error && hasNextPage && (
          <div ref={sentinelRef} className="h-1 w-full" aria-hidden="true" />
        )}
        {isLoadingMore && <FeedSkeleton />}
        {!isLoading && !error && posts.length > 0 && !hasNextPage && (
          <div className="px-4 py-8 text-center text-sm text-muted-foreground">
            You&apos;ve reached the end of the feed.
          </div>
        )}
      </div>

      <ReadMoreModal
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />
    </div>
  );
};

export default Feed;
