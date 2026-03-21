import { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/Navbar";
import { PostCard } from "@/components/PostCard";
import { CreatePostModal } from "@/components/CreatePostModal";
import { LeftSidebar } from "@/components/LeftSidebar";
import { RightSidebar } from "@/components/RightSidebar";
import { deleteBlogPost, useBlogs, useUserBlogs } from "@/lib/posts-api";
import { useQueryClient } from "@tanstack/react-query";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Post, storage } from "@/lib/storage";
import { EditPostModal } from "@/components/EditPostModal";
import { toast } from "sonner";

const Dashboard = () => {
  const queryClient = useQueryClient();
  const storedUser = storage.getUser();
  const [view, setView] = useState<"all" | "mine">("all");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [userId, setUserId] = useState(storedUser?.id);
  const allBlogsQuery = useBlogs();
  const myBlogsQuery = useUserBlogs(userId);

  useEffect(() => {
    if (storedUser?.id) {
      setUserId(storedUser.id);
      return;
    }

    if (!storage.getIsLoggedIn()) {
      return;
    }

    let cancelled = false;

    const syncUserId = async () => {
      try {
        const response = await fetch("https://weg-blog.onrender.com/api/users/me", {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
        });

        if (!response.ok) return;

        const data = await response.json();
        const backendUser = data?.user;
        const resolvedId = backendUser?._id || backendUser?.id;

        if (!resolvedId || cancelled) return;

        storage.setUser({
          id: resolvedId,
          username: backendUser.username || storedUser?.username || "",
          email: backendUser.email || storedUser?.email || "",
          role: backendUser.role || storedUser?.role || "user",
        });
        setUserId(resolvedId);
      } catch {
        // Keep the dashboard usable even if /me fails.
      }
    };

    void syncUserId();

    return () => {
      cancelled = true;
    };
  }, [storedUser?.email, storedUser?.id, storedUser?.role, storedUser?.username]);

  const activeQuery = view === "mine" ? myBlogsQuery : allBlogsQuery;
  const posts = activeQuery.data ?? [];
  const isLoading = activeQuery.isLoading || (view === "mine" && !userId);
  const isError = activeQuery.isError;

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["blogs"] });
  }, [queryClient]);

  const handleDeletePost = useCallback(
    async (post: Post) => {
      const shouldDelete = window.confirm(`Delete "${post.title}"? This action cannot be undone.`);
      if (!shouldDelete) return;

      try {
        setDeletingId(post.id);
        await deleteBlogPost(post.id);
        toast.success("Post deleted successfully.");
        if (selectedPost?.id === post.id) {
          setSelectedPost(null);
        }
        refresh();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete blog.";
        toast.error(message);
      } finally {
        setDeletingId(null);
      }
    },
    [refresh, selectedPost?.id]
  );

  return (
    <div className="flex min-h-screen flex-col bg-background dark:bg-[#0b1018] lg:h-screen lg:overflow-hidden">
      <Navbar />
      <main className="relative flex-1 overflow-hidden py-8 dark:bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.1,transparent_26%),linear-gradient(180deg,#0b1018_0%,#0d1320_42%,#0b1018_100%)] lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
        <div className="pointer-events-none absolute inset-0 dark:bg-[linear-gradient(90deg,transparent,rgba(22,30,46,0.22)_30%,rgba(22,30,46,0.18)_70%,transparent)]" />
        <div className="relative h-full px-4 sm:px-6 lg:overflow-hidden lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:h-full lg:grid-cols-12">

            {/* Left Sidebar */}
            <div className="self-start lg:col-span-3 lg:h-full">
              <LeftSidebar activeView={view} onChangeView={setView} />
            </div>

            {/* Main Feed */}
            <div className="space-y-6 lg:col-span-6 lg:h-full lg:overflow-y-auto lg:pr-2">
              <CreatePostModal onCreated={refresh} />

              <div className="rounded-2xl border border-border/70 bg-card/70 px-5 py-4 shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                <h2 className="font-heading text-xl font-semibold text-foreground">
                  {view === "mine" ? "My Posts" : "All Posts"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {view === "mine"
                    ? "Showing posts created by your account."
                    : "Showing the latest posts from the platform."}
                </p>
              </div>

              {isLoading ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-card/70 p-12 text-center shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-muted-foreground">Loading posts...</p>
                </div>
              ) : isError ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-card/70 p-12 text-center shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-muted-foreground">
                    {view === "mine"
                      ? "We couldn't load your posts right now."
                      : "We couldn't load posts right now."}
                  </p>
                </div>
              ) : posts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-card/70 p-12 text-center shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-muted-foreground">
                    {view === "mine"
                      ? "You have not published any posts yet."
                      : "No posts yet. Start the conversation!"}
                  </p>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onReadMore={setSelectedPost}
                      canManage={view === "mine"}
                      onEdit={setEditingPost}
                      onDelete={handleDeletePost}
                      deleting={deletingId === post.id}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Right Sidebar */}
            <div className="self-start lg:col-span-3 lg:h-full">
              <RightSidebar />
            </div>

          </div>
        </div>

        <ReadMoreModal
          post={selectedPost}
          open={!!selectedPost}
          onOpenChange={(open) => !open && setSelectedPost(null)}
        />
        <EditPostModal
          post={editingPost}
          open={!!editingPost}
          onOpenChange={(open) => !open && setEditingPost(null)}
          onSaved={refresh}
        />
      </main>
    </div>
  );
};

export default Dashboard;
