import { useState, useRef, useCallback, useEffect } from "react";
import { Navbar } from "@/components/Navbar";
import { FeedItem } from "@/components/FeedItem";
import { FeedSkeleton } from "@/components/FeedSkeleton";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Post } from "@/lib/storage";
import { useBlogs } from "@/lib/posts-api";

const BATCH_SIZE = 5;

const Feed = () => {
  const { data: posts = [], isLoading, isError } = useBlogs();
  const allPosts = useRef<Post[]>([]);
  const [visible, setVisible] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    allPosts.current = posts;
    setVisible(posts.slice(0, BATCH_SIZE));
  }, [posts]);

  const loadMore = useCallback(() => {
    if (loading) return;
    if (visible.length >= allPosts.current.length) return;
    setLoading(true);
    // Simulate network delay
    setTimeout(() => {
      setVisible((prev) => {
        const next = allPosts.current.slice(0, prev.length + BATCH_SIZE);
        return next;
      });
      setLoading(false);
    }, 600);
  }, [loading, visible.length]);

  // Detect scroll near bottom
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = container;
      if (scrollHeight - scrollTop - clientHeight < clientHeight * 1.5) {
        loadMore();
      }
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [loadMore]);

  return (
    <div className="h-screen flex flex-col">
      <Navbar />
      <div
        ref={containerRef}
        className="flex-1 snap-y snap-mandatory overflow-y-scroll"
      >
        {isLoading && <FeedSkeleton />}
        {isError && (
          <div className="p-8 text-center text-muted-foreground">We couldn't load posts right now.</div>
        )}
        {!isLoading && !isError && visible.map((post) => (
          <FeedItem key={post.id} post={post} onReadMore={setSelectedPost} />
        ))}
        {loading && <FeedSkeleton />}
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
