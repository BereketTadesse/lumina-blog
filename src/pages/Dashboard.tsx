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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";

const Dashboard = () => {
  const queryClient = useQueryClient();
  const storedUser = storage.getUser();
  const [view, setView] = useState<"all" | "mine">("all");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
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

        storage.hydrateUserFromBackend(
          {
            ...backendUser,
            _id: resolvedId,
            username: backendUser.username || storedUser?.username || "",
            email: backendUser.email || storedUser?.email || "",
            role: backendUser.role || storedUser?.role || "user",
          },
          storedUser?.email || ""
        );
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
      setPostToDelete(post);
    },
    []
  );

  const confirmDeletePost = useCallback(
    async () => {
      if (!postToDelete) return;

      try {
        setDeletingId(postToDelete.id);
        await deleteBlogPost(postToDelete.id);
        toast.success("Post deleted successfully.");
        if (selectedPost?.id === postToDelete.id) {
          setSelectedPost(null);
        }
        setPostToDelete(null);
        refresh();
      } catch (error) {
        const message = error instanceof Error ? error.message : "Failed to delete blog.";
        toast.error(message);
      } finally {
        setDeletingId(null);
      }
    },
    [postToDelete, refresh, selectedPost?.id]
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
        <AlertDialog open={!!postToDelete} onOpenChange={(open) => !open && setPostToDelete(null)}>
          <AlertDialogContent className="overflow-hidden border-0 bg-transparent p-0 shadow-none sm:max-w-lg">
            <div className="relative overflow-hidden rounded-[32px] border border-border/70 bg-[linear-gradient(160deg,rgba(255,255,255,0.92),rgba(248,250,252,0.98))] shadow-[0_24px_80px_rgba(15,23,42,0.18)] backdrop-blur-xl dark:border-white/10 dark:bg-[linear-gradient(160deg,rgba(15,23,38,0.96),rgba(10,16,24,0.98))] dark:shadow-[0_28px_90px_rgba(0,0,0,0.55)]">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(239,68,68,0.16),transparent_28%),radial-gradient(circle_at_top_left,rgba(59,130,246,0.14),transparent_24%)]" />
              <div className="relative px-7 pb-6 pt-7">
                <AlertDialogHeader className="space-y-5 text-left">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-red-500/20 bg-[linear-gradient(135deg,rgba(239,68,68,0.18),rgba(248,113,113,0.08))] text-red-500 shadow-sm">
                      <Trash2 className="h-6 w-6" />
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground dark:border-white/10 dark:bg-white/[0.04]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Confirm Action
                    </div>
                  </div>
                  <div className="space-y-3">
                    <AlertDialogTitle className="font-heading text-3xl leading-tight text-foreground">
                      Remove this story?
                    </AlertDialogTitle>
                    <AlertDialogDescription className="text-sm leading-7 text-muted-foreground">
                      This post will be removed from your profile feed and readers will no longer be able to open it.
                    </AlertDialogDescription>
                  </div>
                </AlertDialogHeader>

                {postToDelete && (
                  <div className="mt-6 rounded-3xl border border-border/70 bg-background/80 p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.24em] text-muted-foreground">
                      Selected Post
                    </p>
                    <h3 className="mt-3 font-heading text-xl leading-snug text-foreground">
                      {postToDelete.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">
                      {postToDelete.content}
                    </p>
                  </div>
                )}

                <div className="mt-6 flex items-center gap-2 rounded-2xl border border-amber-500/20 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/15 font-semibold">
                    !
                  </span>
                  This action is permanent and cannot be undone.
                </div>

                <AlertDialogFooter className="mt-7 sm:justify-end">
                  <AlertDialogCancel className="rounded-2xl border-border/70 bg-background/80 px-5 hover:bg-muted/70 dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]">
                    Keep It
                  </AlertDialogCancel>
                  <AlertDialogAction
                    onClick={confirmDeletePost}
                    className="rounded-2xl bg-[linear-gradient(135deg,#ef4444,#dc2626)] px-5 text-white shadow-[0_16px_35px_rgba(220,38,38,0.28)] hover:opacity-95 focus-visible:ring-red-500"
                  >
                    {postToDelete && deletingId === postToDelete.id ? "Removing..." : "Yes, Delete"}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </div>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
};

export default Dashboard;
