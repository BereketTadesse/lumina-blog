import { ThumbsUp, Sparkles } from "lucide-react";
import { Post } from "@/lib/storage";
import { BlogDetailModal } from "./BlogDetailModal";
import { useBlogs, toggleBlogLike } from "@/lib/posts-api";
import { interactions, INTERACTIONS_UPDATED_EVENT } from "@/lib/interactions";
import { useEffect, useState } from "react";
import { BlogImage } from "./BlogImage";

export const RightSidebar = () => {
  const [selectedBlog, setSelectedBlog] = useState<Post | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const { data: allPosts = [] } = useBlogs();

  // For "Trending Today", we can sort by likes or just take the most recent ones
  const trendingPosts = allPosts.slice(0, 5);
  // For "Recommended", we can take another slice
  const recommendedPosts = allPosts.slice(5, 10);

  const openBlog = (blog: Post) => {
    setSelectedBlog(blog);
    setModalOpen(true);
  };

  const handleLike = async (e: React.MouseEvent, postId: string) => {
    e.stopPropagation();
    const previous = interactions.get(postId);
    interactions.toggleLike(postId);
    try {
      await toggleBlogLike(postId);
    } catch (err) {
      interactions.set(postId, previous);
      console.error("Failed to toggle like:", err);
    }
  };

  const SidebarSection = ({ title, posts }: { title: string; posts: Post[] }) => {
    const [, setTick] = useState(0);

    useEffect(() => {
      const handleUpdate = () => setTick((t) => t + 1);
      window.addEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
      return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
    }, []);

    return (
      <div className="space-y-6 rounded-[28px] border border-border/70 bg-card/95 p-6 shadow-sm dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_24px_60px_rgba(0,0,0,0.34)]">
        <h2 className="px-1 font-heading text-2xl font-bold text-foreground">
          {title}
        </h2>
        <div className="space-y-6">
          {posts.map((post) => {
            const interaction = interactions.get(post.id);
            const likesDisplay = interaction.likes;

            return (
              <div
                key={post.id}
                className="group flex cursor-pointer items-start gap-4 transition-all hover:scale-[1.02]"
                onClick={() => openBlog(post)}
              >
                <div className="relative shrink-0">
                  <BlogImage
                    src={post.coverImage}
                    alt={post.title}
                    className="h-[72px] w-[72px] rounded-2xl border border-border/50 object-cover shadow-sm transition-all group-hover:ring-2 group-hover:ring-primary/40"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1.5">
                  <h3 className="line-clamp-2 text-[15px] font-bold leading-[1.3] text-foreground transition-colors group-hover:text-primary">
                    {post.title}
                  </h3>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={(e) => handleLike(e, post.id)}
                      className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground/80 transition-colors hover:text-primary active:scale-95"
                    >
                      <ThumbsUp className={`h-3.5 w-3.5 ${interaction.userLiked ? 'fill-primary text-primary' : ''}`} />
                      <span>{likesDisplay}</span>
                    </button>
                    <div className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold tracking-widest text-primary">
                      <Sparkles className="h-2.5 w-2.5" />
                      <span>TRENDING</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {posts.length === 0 && (
            <p className="px-1 text-sm text-muted-foreground italic">No posts found.</p>
          )}
        </div>
      </div>
    );
  };

  return (
    <aside className="hidden animate-fade-in space-y-6 lg:block">
      {trendingPosts.length > 0 && (
        <SidebarSection title="Trending Today" posts={trendingPosts} />
      )}
      
      {recommendedPosts.length > 0 && (
        <SidebarSection title="Recommended" posts={recommendedPosts} />
      )}

      <BlogDetailModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        blog={selectedBlog}
      />
    </aside>
  );
};
