import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CreatePostModal } from "@/components/CreatePostModal";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { EditPostModal } from "@/components/EditPostModal";
import { CommentItem } from "@/components/CommentItem";
import { BlogImage } from "@/components/BlogImage";
import { Post, storage } from "@/lib/storage";
import { deleteBlogPost, fetchCommentsByPost, incrementBlogShare, toggleBlogDislike, updateBlogPost, useBlogs, useDraftBlogs, useSearchBlogs, useUserBlogs, toggleBlogLike, createBlogComment, createBlogCommentReply, deleteBlogComment, extractCreatedComment, updateBlogComment, followUser, unfollowUser } from "@/lib/posts-api";
import { INTERACTIONS_UPDATED_EVENT, interactions, type PostInteractions, FOLLOW_UPDATED_EVENT, type FollowUpdatedDetail } from "@/lib/interactions";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, createPostShareUrl } from "@/lib/utils";
import {
  Bell,
  BookOpen,
  CircleHelp,
  Ellipsis,
  Heart,
  Home,
  LineChart,
  Loader2,
  LogOut,
  MessageCircle,
  MoreVertical,
  Plus,
  Search,
  Send,
  Share2,
  Sparkles,
  SquarePen,
  ThumbsDown,
  ThumbsUp,
  TrendingDown,
  TrendingUp,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

const Dashboard = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const storedUser = storage.getUser();
  const [view, setView] = useState<"all" | "mine">("all");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [allSearch, setAllSearch] = useState("");
  const [mineSearch, setMineSearch] = useState("");
  const [mineTab, setMineTab] = useState<"published" | "drafts">("published");
  const [userId, setUserId] = useState(storedUser?.id);
  const [, setInteractionVersion] = useState(0);
  const allBlogsQuery = useBlogs();
  const myBlogsQuery = useUserBlogs(userId);
  const myDraftsQuery = useDraftBlogs(userId || "");

  const debouncedAllSearch = useDebounce(allSearch, 500);
  const searchQuery = useSearchBlogs(debouncedAllSearch);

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

  useEffect(() => {
    const handleInteractionsUpdated = () => {
      setInteractionVersion((current) => current + 1);
    };

    window.addEventListener(INTERACTIONS_UPDATED_EVENT, handleInteractionsUpdated as EventListener);

    return () => {
      window.removeEventListener(INTERACTIONS_UPDATED_EVENT, handleInteractionsUpdated as EventListener);
    };
  }, []);

  const activeQuery =
    view === "mine"
      ? mineTab === "published"
        ? myBlogsQuery
        : myDraftsQuery
      : debouncedAllSearch
        ? searchQuery
        : allBlogsQuery;
  const posts = activeQuery.data ?? [];
  const isLoading = activeQuery.isLoading || (view === "mine" && !userId);
  const isError = activeQuery.isError;

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["blogs"] });
  }, [queryClient]);

  const handleDeletePost = useCallback(async (post: Post) => {
    setPostToDelete(post);
  }, []);

  const confirmDeletePost = async () => {
    if (!postToDelete || !userId) return;

    try {
      setDeletingId(postToDelete.id);
      await deleteBlogPost(postToDelete.id);
      toast.success("Story removed successfully.");
      setPostToDelete(null);
      refresh();
    } catch (err) {
      toast.error("Failed to delete post.");
    } finally {
      setDeletingId(null);
    }
  };

  const handlePublishPost = async (post: Post) => {
    try {
      setPublishingId(post.id);
      await updateBlogPost(post.id, {
        status: "published",
      });
      toast.success("Post published!");
      refresh();
    } catch (err) {
      console.error("Failed to publish post:", err);
      toast.error("Failed to publish post.");
    } finally {
      setPublishingId(null);
    }
  };

  const currentUsername = storedUser?.username || "editor";
  const currentProfile = storedUser?.username ? storage.getUserProfile(storedUser.username) : null;
  const currentDisplayName = currentProfile?.fullName || currentUsername;
  const currentAvatar = currentProfile?.profileImage || storage.getProfileImage() || undefined;
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();

  const visibleAllPosts = useMemo(() => {
    if (view !== "all") return [];

    if (!debouncedAllSearch) return posts;

    return posts; // Results already filtered by the backend in searchQuery
  }, [debouncedAllSearch, posts, view]);
  const visibleMinePosts = useMemo(() => {
    if (view !== "mine") {
      return [];
    }

    const query = mineSearch.trim().toLowerCase();
    if (!query) {
      return posts;
    }

    return posts.filter((post) => {
      const haystacks = [post.title, post.content, post.excerpt, ...(post.tags ?? [])];
      return haystacks.some((value) => value.toLowerCase().includes(query));
    });
  }, [mineSearch, mineTab, posts, view]);

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900 dark:bg-[#10131a] dark:text-[#e1e2eb]">
      <header className="fixed top-0 z-50 flex h-16 w-full items-center justify-between bg-white/80 px-4 shadow-sm shadow-emerald-900/5 backdrop-blur-xl dark:bg-[#10131a]/70 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-12">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-[#161b23]">
              <img src="/logo-white.jpg" alt="Weg Blog logo" className="h-8 w-8 rounded-full object-cover dark:hidden" />
              <img src="/logo-dark.jpg" alt="Weg Blog logo" className="hidden h-8 w-8 rounded-full object-cover dark:block" />
            </div>
            <div className="min-w-0">
              <p className="font-heading text-[1.75rem] italic leading-none tracking-tight text-slate-900 dark:text-[#f3f5f7]">Weg Blog</p>
              <p className="mt-1 truncate text-[11px] uppercase tracking-[0.32em] text-emerald-700/80 dark:text-[#8e9196]">{currentDisplayName}</p>
            </div>
          </div>

          <div className="relative hidden md:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <Input
                value={view === "all" ? allSearch : mineSearch}
                onChange={(event) => (view === "all" ? setAllSearch(event.target.value) : setMineSearch(event.target.value))}
                placeholder={view === "all" ? "Search insights..." : "Search your posts..."}
                className="w-64 rounded-full border-none bg-zinc-100/70 py-1.5 pl-10 pr-4 text-sm focus-visible:ring-1 focus-visible:ring-emerald-500/30 focus-visible:bg-white dark:bg-white/5 dark:focus-visible:bg-[#1d2026]"
              />
            </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => toast.message("Notifications are not wired yet.")}
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-emerald-50 dark:text-[#c4c6cc] dark:hover:bg-white/10"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
            </button>
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-emerald-600 dark:border-[#10131a]" />
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="rounded-full transition-transform hover:scale-105"
            aria-label="Open profile"
          >
            <Avatar className="h-8 w-8 border border-slate-300 dark:border-white/10">
              <AvatarImage src={currentAvatar} alt={currentDisplayName} />
              <AvatarFallback className="bg-slate-200 text-[9px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {currentInitials}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </header>

      <main className="pb-10 pt-16">
        <div className="flex min-h-[calc(100vh-64px)]">
            <aside className="fixed left-0 top-16 hidden h-[calc(100vh-64px)] w-64 border-r border-zinc-100 bg-zinc-50 lg:flex lg:flex-col dark:border-white/5 dark:bg-[#11141b]">
              <div className="p-6">
                <div className="mb-8">
                  <h2 className="font-heading text-xl text-zinc-900 dark:text-[#e1e2eb]">The Archive</h2>
                  <p className="text-xs font-medium uppercase tracking-[0.24em] text-zinc-500 dark:text-[#8e9196]">Weg Workspace</p>
                </div>
                <CreatePostModal
                  onCreated={refresh}
                  trigger={
                    <button type="button" className="mb-8 flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#006d37] to-[#49e183] py-3 font-bold text-white transition-transform active:scale-95">
                      <Plus className="h-5 w-5" />
                      New Story
                    </button>
                  }
                />
                <nav className="space-y-1">
                  <button
                    type="button"
                    onClick={() => setView("all")}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-2.5 transition-all",
                      view === "all"
                        ? "rounded-md border-r-4 border-emerald-600 bg-emerald-50/60 font-bold text-emerald-800 dark:bg-white/5 dark:text-[#4ae183]"
                        : "font-medium text-zinc-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                    )}
                  >
                    <Home className="h-5 w-5" />
                    Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => setView("mine")}
                    className={cn(
                      "flex w-full items-center gap-3 px-4 py-2.5 transition-all",
                      view === "mine"
                        ? "rounded-md border-r-4 border-emerald-600 bg-emerald-50/60 font-bold text-emerald-800 dark:bg-white/5 dark:text-[#4ae183]"
                        : "font-medium text-zinc-600 hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                    )}
                  >
                    <SquarePen className="h-5 w-5" />
                    Posts
                  </button>
                  <button type="button" onClick={() => navigate("/analytics")} className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]">
                    <LineChart className="h-5 w-5" />
                    Analytics
                  </button>
                </nav>
              </div>
              <div className="mt-auto border-t border-zinc-100 p-6 dark:border-white/5">
                <button type="button" className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-600 transition-colors hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:text-[#4ae183]">
                  <CircleHelp className="h-4 w-4" />
                  Help Center
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    await storage.logoutFromBackend();
                    navigate("/");
                  }}
                  className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-600 transition-colors hover:text-red-600 dark:text-[#c4c6cc] dark:hover:text-red-400"
                >
                  <LogOut className="h-4 w-4" />
                  Log Out
                </button>
              </div>
            </aside>

            <section className="min-w-0 flex-1 px-4 py-12 lg:ml-64 xl:mr-80 xl:px-12">
              <div className="mx-auto max-w-5xl">
                {view === "all" ? (
                  <>
                    <header className="mb-16">
                      <h1 className="mb-4 font-heading text-5xl font-bold text-slate-900 dark:text-[#e1e2eb]">Curated Insights</h1>
                      <p className="max-w-xl text-zinc-500 dark:text-[#c4c6cc]">
                        A selection of the most thought-provoking narratives from the Weg community, curated for clarity and depth.
                      </p>
                    </header>

                    <div className="space-y-16">
                      {isLoading ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          Loading posts...
                        </div>
                      ) : isError ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          We could not load posts right now.
                        </div>
                      ) : visibleAllPosts.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          No posts match your search.
                        </div>
                      ) : (
                        <>
                          {visibleAllPosts[0] && <FeedFeatureCard post={visibleAllPosts[0]} onOpen={setSelectedPost} />}
                          {visibleAllPosts[1] && <FeedStandardCard post={visibleAllPosts[1]} onOpen={setSelectedPost} />}
                          {visibleAllPosts[2] && <FeedVisualCard post={visibleAllPosts[2]} onOpen={setSelectedPost} />}
                          {visibleAllPosts.slice(3).map((post) => (
                            <FeedStandardCard key={post.id} post={post} onOpen={setSelectedPost} compact />
                          ))}
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <header className="mb-10">
                      <h1 className="font-heading text-4xl font-bold text-slate-900 dark:text-[#e1e2eb]">My Posts</h1>
                      <p className="mt-3 max-w-xl text-zinc-500 dark:text-[#c4c6cc]">
                        Manage your published stories from the same workspace shell. Search, edit, and review performance without leaving the feed.
                      </p>
                    </header>

                    <nav className="mb-8 flex w-fit gap-2 rounded-full bg-slate-200 p-1 dark:bg-[#191c22]">
                      <button
                        type="button"
                        onClick={() => setMineTab("published")}
                        className={cn(
                          "rounded-full px-6 py-2 text-sm font-bold tracking-wide transition-all",
                          mineTab === "published" ? "bg-[#4ae183] text-[#003919]" : "text-slate-600 hover:bg-white dark:text-[#c4c6cc] dark:hover:bg-[#1d2026]"
                        )}
                      >
                        Published
                      </button>
                      <button
                        type="button"
                        onClick={() => setMineTab("drafts")}
                        className={cn(
                          "rounded-full px-6 py-2 text-sm font-bold tracking-wide transition-all",
                          mineTab === "drafts" ? "bg-[#4ae183] text-[#003919]" : "text-slate-600 hover:bg-white dark:text-[#c4c6cc] dark:hover:bg-[#1d2026]"
                        )}
                      >
                        Drafts
                      </button>
                    </nav>

                    <section className="space-y-6">
                      {isLoading ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          Loading posts...
                        </div>
                      ) : isError ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          We could not load your posts right now.
                        </div>
                      ) : visibleMinePosts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1d2026] dark:text-[#c4c6cc]">
                          {posts.length === 0 
                            ? (mineTab === "drafts" ? "You have no drafts yet." : "You have not published any posts yet.")
                            : (mineTab === "drafts" ? "No drafts match your search." : "No posts match your search.")
                          }
                        </div>
                      ) : (
                        visibleMinePosts.map((post) => (
                          <MyPostCard
                            key={post.id}
                            post={post}
                            deleting={deletingId === post.id}
                            isDraft={mineTab === "drafts"}
                            onPublish={() => handlePublishPost(post)}
                            onOpen={setSelectedPost}
                            onEdit={setEditingPost}
                            onDelete={handleDeletePost}
                          />
                        ))
                      )}
                    </section>
                  </>
                )}
              </div>
            </section>

            <aside className="fixed right-0 top-16 hidden h-[calc(100vh-64px)] w-80 overflow-y-auto border-l border-zinc-100 bg-white p-8 xl:block dark:border-white/5 dark:bg-[#0f1319]">
              <h3 className="mb-8 font-heading text-2xl font-bold">Trending Today</h3>
              <div className="space-y-10">
                {visibleAllPosts.slice(0, 3).map((post) => (
                  <TrendingPostItem key={`trend-${post.id}`} post={post} onOpen={setSelectedPost} />
                ))}
              </div>

              <div className="relative mt-16 overflow-hidden rounded-xl bg-emerald-900 p-6">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,#4ae183,transparent)] opacity-20" />
                <h5 className="relative z-10 mb-2 text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">Premium Member</h5>
                <p className="relative z-10 mb-6 font-heading text-lg italic text-white">
                  Get the full Weg experience with ad-free browsing and exclusive deep-dives.
                </p>
                <button type="button" className="relative z-10 w-full rounded-lg bg-white py-2 text-sm font-bold text-emerald-900 transition-transform active:scale-95">
                  Upgrade Now
                </button>
              </div>

              <div className="mt-12 space-y-4">
                <h3 className="font-heading text-2xl font-bold">Authors to Follow</h3>
                <div className="space-y-4">
                  {AUTHOR_SUGGESTIONS.map((author) => (
                    <AuthorSuggestion key={author.name} {...author} />
                  ))}
                </div>
              </div>
            </aside>
          </div>
      </main>

      <nav className="fixed bottom-0 left-0 z-50 flex w-full items-end justify-around border-t border-slate-200 bg-white/95 px-4 pb-4 pt-2 shadow-[0_-10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-[#2b3150] dark:bg-[#11141b]/95 dark:shadow-[0_-10px_30px_rgba(0,0,0,0.45)] lg:hidden">
        <button
          type="button"
          onClick={() => setView("all")}
          className={cn(
            "flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] transition-all",
            view === "all" ? "text-[#4ae183]" : "text-slate-500 hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
          )}
        >
          <Home className={cn("mb-1.5 h-[18px] w-[18px]", view === "all" && "fill-current")} />
          Dashboard
        </button>

        <button
          type="button"
          onClick={() => setView("mine")}
          className={cn(
            "flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] transition-all",
            view === "mine" ? "text-[#4ae183]" : "text-slate-500 hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
          )}
        >
          <SquarePen className="mb-1.5 h-[18px] w-[18px]" />
          Posts
        </button>

        <div className="relative -top-7">
          <CreatePostModal
            onCreated={refresh}
            trigger={
              <button
                type="button"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-[#30cf69] text-[#052b12] shadow-[0_0_28px_rgba(48,207,105,0.35)] transition-transform hover:scale-105 active:scale-95"
                aria-label="Create a post"
              >
                <Plus className="h-6 w-6" />
              </button>
            }
          />
        </div>

        <button
          type="button"
          onClick={() => navigate("/analytics")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <LineChart className="mb-1.5 h-[18px] w-[18px]" />
          Analytics
        </button>

        <button
          type="button"
          onClick={() => navigate("/profile")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <Avatar className="mb-1.5 h-[22px] w-[22px] border border-white/10">
            <AvatarImage src={currentAvatar} alt={currentDisplayName} />
            <AvatarFallback className="bg-[#272a31] text-[9px] font-semibold text-[#e1e2eb]">
              {currentInitials}
            </AvatarFallback>
          </Avatar>
          Profile
        </button>
      </nav>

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
        <AlertDialogContent className="border-white/10 bg-[#191c22] text-[#e1e2eb] sm:max-w-lg">
          <AlertDialogHeader className="space-y-4 text-left">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-300">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <AlertDialogTitle className="font-heading text-3xl leading-tight text-[#e1e2eb]">
                Remove this story?
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm leading-7 text-[#c4c6cc]">
                This post will disappear from your dashboard and readers will no longer be able to open it.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>

          {postToDelete && (
            <div className="rounded-[20px] border border-white/8 bg-[#10131a] p-5">
              <p className="text-[11px] uppercase tracking-[0.24em] text-[#8e9196]">Selected Post</p>
              <h3 className="mt-3 font-heading text-xl leading-snug text-[#e1e2eb]">{postToDelete.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#c4c6cc]">{postToDelete.content}</p>
            </div>
          )}

          <AlertDialogFooter className="sm:justify-end">
            <AlertDialogCancel className="rounded-2xl border-white/10 bg-transparent text-[#e1e2eb] hover:bg-white/5 hover:text-white">
              Keep It
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeletePost}
              className="rounded-2xl bg-red-600 text-white hover:bg-red-500"
            >
              {postToDelete && deletingId === postToDelete.id ? "Removing..." : "Yes, Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Dashboard;

const AUTHOR_SUGGESTIONS = [
  { name: "Elena Vance", specialty: "Science Writer", username: "elena_vance" },
  { name: "Marcus Thorne", specialty: "Tech Ethics", username: "marcus_t" },
];

const formatCompactNumber = (value: number) => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`;
  }

  return `${value}`;
};

const getDisplayCommentCount = (post: Post) =>
  Math.max(post.commentsCount ?? 0, interactions.get(post.id).commentsCount ?? 0);

const getAuthorMeta = (post: Post) => {
  const authorUsername = (post.authorUsername || "").trim();
  const profile = storage.getUserProfile(authorUsername);
  const authorName = (post.authorFullName || profile?.fullName || authorUsername).trim();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorId = post.authorId || "";
  const initials = authorName.slice(0, 2).toUpperCase();

  return { authorName, authorImage, initials, authorId };
};

const countComments = (comments: PostInteractions["comments"]): number =>
  comments.reduce((total, comment) => total + 1 + countComments(comment.replies ?? []), 0);

function InlineComments({ postId, comments, loading, onUpdate }: { postId: string; comments: PostInteractions["comments"]; loading: boolean; onUpdate: (data: PostInteractions) => void }) {
  const currentUser = storage.getUser();
  const currentUsername = currentUser?.username;
  const currentUserId = currentUser?.id;
  const currentUserProfile = currentUsername ? storage.getUserProfile(currentUsername) : null;
  const currentDisplayName = currentUserProfile?.fullName || currentUsername || "Anonymous";
  const currentAvatar = currentUserProfile?.profileImage || undefined;
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();

  const [commentText, setCommentText] = useState("");
  const [commentPending, setCommentPending] = useState(false);
  const [commentActionId, setCommentActionId] = useState<string | null>(null);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (commentPending) return;

    const nextComment = commentText.trim();
    try {
      setCommentPending(true);
      const response = await createBlogComment(postId, nextComment);
      const createdComment = extractCreatedComment(response);
      const nextData = interactions.addComment(
        postId,
        currentDisplayName,
        nextComment,
        currentUsername,
        undefined,
        currentUserId,
        createdComment?.id
      );
      onUpdate(nextData);
      setCommentText("");
      toast.success("Comment posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post comment.");
    } finally {
      setCommentPending(false);
    }
  };

  const handleCommentReply = async (parentCommentId: string, text: string) => {
    if (!text.trim()) return;
    if (commentPending) return;

    const nextReply = text.trim();
    try {
      setCommentPending(true);
      setCommentActionId(parentCommentId);
      const response = await createBlogCommentReply(postId, parentCommentId, nextReply);
      const createdReply = extractCreatedComment(response);
      const nextData = interactions.addComment(
        postId,
        currentDisplayName,
        nextReply,
        currentUsername,
        parentCommentId,
        currentUserId,
        createdReply?.id
      );
      onUpdate(nextData);
      toast.success("Reply posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post reply.");
    } finally {
      setCommentPending(false);
      setCommentActionId(null);
    }
  };

  const handleCommentSave = async (commentId: string, text: string) => {
    const previous = interactions.get(postId);
    try {
      setCommentActionId(commentId);
      const nextData = interactions.updateComment(postId, commentId, text);
      onUpdate(nextData);
      await updateBlogComment(commentId, text);
      toast.success("Comment updated.");
    } catch (error) {
      onUpdate(previous);
      const message = error instanceof Error ? error.message : "Failed to update comment.";
      console.error("Failed to update comment", { commentId, postId, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  const handleCommentDelete = async (commentId: string) => {
    const previous = interactions.get(postId);
    try {
      setCommentActionId(commentId);
      const nextData = interactions.deleteComment(postId, commentId);
      onUpdate(nextData);
      await deleteBlogComment(commentId);
      toast.success("Comment deleted.");
    } catch (error) {
      onUpdate(previous);
      const message = error instanceof Error ? error.message : "Failed to delete comment.";
      console.error("Failed to delete comment", { commentId, postId, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  return (
    <div className="space-y-4 border-t border-slate-200 bg-slate-50/80 p-5 dark:border-white/5 dark:bg-[#171a20]">
      {loading && (
        <p className="text-sm text-slate-500 dark:text-[#8e9196]">Loading comments...</p>
      )}

      {comments.length > 0 ? (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUsername={currentUsername}
              currentUserId={currentUserId}
              activeCommentId={commentActionId}
              replyPending={commentPending}
              onReply={handleCommentReply}
              onSave={handleCommentSave}
              onDelete={handleCommentDelete}
            />
          ))}
        </div>
      ) : (
        !loading && (
          <p className="text-sm text-slate-500 dark:text-[#8e9196]">No comments yet.</p>
        )
      )}

      <div className="rounded-[24px] border border-slate-200 bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#1d2026]">
        <div className="flex items-center gap-2">
          <Avatar className="h-9 w-9 border border-slate-200 dark:border-white/10">
            <AvatarImage src={currentAvatar} alt={currentDisplayName} />
            <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
              {currentInitials}
            </AvatarFallback>
          </Avatar>
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleComment()}
            placeholder="Write a comment..."
            disabled={commentPending}
            className="h-10 rounded-full border-none bg-slate-100/50 text-sm shadow-none focus-visible:ring-1 dark:bg-[#191c22]/50"
          />
          <button
            onClick={handleComment}
            disabled={!commentText.trim() || commentPending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-500/10 dark:text-emerald-500 dark:hover:bg-emerald-500/20"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}


function FeedFeatureCard({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const navigate = useNavigate();
  const { authorName, authorImage, initials, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.some(f => (typeof f === 'string' ? f : f._id || f.id) === authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  useEffect(() => {
    if (commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            likes: post.likesCount,
            dislikes: post.dislikesCount,
            commentsCount: countComments(comments),
            comments,
            shares: post.shareCount,
            userLiked: post.userLiked,
            userDisliked: post.userDisliked,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:border-white/5 dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <button type="button" onClick={() => onOpen(post)} className="relative block aspect-[21/9] w-full overflow-hidden bg-slate-100 dark:bg-[#191c22]">
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute bottom-5 left-5">
          <span className="rounded-full bg-[#2fd587] px-4 py-1.5 text-xs font-bold text-white shadow-sm">
            {post.tags[0] || "Feature"}
          </span>
        </div>
      </button>

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(`/user-detail/${post.authorId}`, {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-9 w-9 border border-zinc-200 dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} MIN READ
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-[11px] font-bold uppercase tracking-wider",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className="font-heading text-[2.25rem] font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#e1e2eb]">
            {post.title}
          </h2>
        </button>
        <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-[#c4c6cc]">{post.excerpt}</p>

        <div className="flex items-center gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>

          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}

function FeedStandardCard({ post, onOpen, compact = false }: { post: Post; onOpen: (post: Post) => void; compact?: boolean }) {
  const navigate = useNavigate();
  const { authorName, authorImage, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.some(f => (typeof f === 'string' ? f : f._id || f.id) === authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  useEffect(() => {
    if (commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            likes: post.likesCount,
            dislikes: post.dislikesCount,
            commentsCount: countComments(comments),
            comments,
            shares: post.shareCount,
            userLiked: post.userLiked,
            userDisliked: post.userDisliked,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:border-white/5 dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <button
        type="button"
        onClick={() => onOpen(post)}
        className={cn(
          "relative block w-full overflow-hidden bg-slate-100 dark:bg-[#191c22]",
          compact ? "aspect-[18/9]" : "aspect-[21/9]"
        )}
      >
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute bottom-5 left-5">
          <span className="rounded-full bg-[#2fd587] px-4 py-1.5 text-xs font-bold text-white shadow-sm">
            {post.tags[0] || "Editorial"}
          </span>
        </div>
      </button>

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(`/user-detail/${post.authorId}`, {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-8 w-8 border border-white dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {authorName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} MIN READ
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-[11px] font-bold uppercase tracking-wider",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className={cn("font-heading font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#e1e2eb]", compact ? "text-[2rem]" : "text-[2.2rem]")}>
            {post.title}
          </h2>
        </button>
        <p className="mt-4 text-base leading-8 text-slate-600 dark:text-[#c4c6cc]">{post.excerpt}</p>

        <div className="mt-7 flex flex-wrap items-center gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>
          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}

function FeedVisualCard({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const navigate = useNavigate();
  const { authorName, authorImage, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.some(f => (typeof f === 'string' ? f : f._id || f.id) === authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  useEffect(() => {
    if (commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            likes: post.likesCount,
            dislikes: post.dislikesCount,
            commentsCount: countComments(comments),
            comments,
            shares: post.shareCount,
            userLiked: post.userLiked,
            userDisliked: post.userDisliked,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:border-white/5 dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <div className="relative aspect-[21/9] w-full overflow-hidden bg-slate-100 dark:bg-[#191c22]">
        <BlogImage src={post.coverImage} alt={post.title} className="h-full w-full object-cover grayscale transition-all duration-1000 group-hover:grayscale-0" loading="lazy" />
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/40 to-transparent p-6">
          <span className="rounded-full bg-[#2fd587] px-4 py-1.5 text-xs font-bold text-white">{post.tags[0] || "Feature"}</span>
        </div>
      </div>
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(`/user-detail/${post.authorId}`, {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-8 w-8 border border-white dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {authorName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-[10px] uppercase tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} MIN READ
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-[11px] font-bold uppercase tracking-wider",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>
        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className="font-heading text-[2.2rem] font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#e1e2eb]">{post.title}</h2>
        </button>
        <p className="mt-4 text-base leading-8 text-slate-600 dark:text-[#c4c6cc]">{post.excerpt}</p>
        <div className="mt-7 flex flex-wrap items-center gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>
          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}

function TrendingPostItem({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const likesDisplay = interaction.likes;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  return (
    <div onClick={() => onOpen(post)} className="group flex w-full cursor-pointer gap-4 text-left transition-all hover:scale-[1.02]">
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl border border-zinc-100 dark:border-white/5">
        <BlogImage src={post.coverImage} alt={post.title} className="h-full w-full object-cover transition-transform group-hover:scale-110" loading="lazy" />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="line-clamp-2 text-[14px] font-bold leading-tight transition-colors group-hover:text-primary dark:text-[#e1e2eb]">{post.title}</h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLike}
            className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 transition-colors hover:text-primary dark:text-[#8e9196] dark:hover:text-primary"
          >
            <ThumbsUp className={`h-3 w-3 ${interaction.userLiked ? "fill-primary text-primary" : ""}`} />
            {formatCompactNumber(likesDisplay)}
          </button>
          <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold tracking-widest text-primary">
            <Sparkles className="h-2.5 w-2.5" />
            <span>TRENDING</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function AuthorSuggestion({ name, specialty, username }: { name: string; specialty: string; username?: string }) {
  const navigate = useNavigate();
  const [isFollowing, setIsFollowing] = useState(false);
  const [pending, setPending] = useState(false);

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pending || !username) return;
    
    setPending(true);
    try {
      if (isFollowing) {
        // We'd need the ID here, for now let's just toggle UI or show error if ID missing
        toast.error("Unfollow requires user ID");
      } else {
        // If we don't have the ID, we might need to fetch the profile first or the backend might support username
        toast.info("Following...");
        // await followUser(id);
        setIsFollowing(true);
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <div 
      onClick={() => username && navigate(`/profile/${username}`)}
      className="flex cursor-pointer items-center justify-between transition-transform hover:scale-[1.01]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-bold">{name}</p>
          <p className="text-[10px] font-bold uppercase tracking-tighter text-zinc-400">{specialty}</p>
        </div>
      </div>
      <button 
        type="button" 
        onClick={handleFollow}
        disabled={pending}
        className={cn(
          "text-xs font-bold hover:underline",
          isFollowing ? "text-zinc-400" : "text-primary"
        )}
      >
        {isFollowing ? "Following" : "Follow"}
      </button>
    </div>
  );
}

interface MyPostCardProps {
  post: Post;
  deleting: boolean;
  onOpen: (post: Post) => void;
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => void;
  isDraft?: boolean;
  onPublish?: () => void;
}

const MyPostCard = ({ 
  post, 
  deleting, 
  onOpen, 
  onEdit, 
  onDelete,
  isDraft,
  onPublish
}: MyPostCardProps) => {
  const tag = post.tags[0] || "Post";
  const dateLabel = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const likes = `${interactions.get(post.id).likes}`;
  const comments = `${getDisplayCommentCount(post)}`;

  return (
    <article className="group flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:bg-slate-50 dark:border-transparent dark:bg-[#1d2026] dark:hover:bg-[#272a31] sm:flex-row">
      <button type="button" onClick={() => onOpen(post)} className="h-32 w-full flex-shrink-0 overflow-hidden rounded-lg sm:w-32">
        <img
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </button>

      <div className="flex flex-grow flex-col justify-between py-1">
        <div>
          <div className="mb-1 flex items-start justify-between gap-3">
            <span className="text-[10px] font-bold uppercase tracking-[0.28em] text-[#4ae183]">{tag}</span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-[#c4c6cc]">{dateLabel}</span>
          </div>
          <button type="button" onClick={() => onOpen(post)} className="text-left">
            <h2 className="font-heading text-xl font-bold leading-tight text-slate-900 transition-colors group-hover:text-[#4ae183] dark:text-[#e1e2eb]">
              {post.title}
            </h2>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-6">
          <div className="flex items-center gap-1.5">
            <Heart className="h-4 w-4 fill-current text-slate-500 dark:text-[#8e9196]" />
            <span className="text-xs font-medium text-slate-600 dark:text-[#c4c6cc]">{likes}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4 text-slate-500 dark:text-[#8e9196]" />
            <span className="text-xs font-medium text-slate-600 dark:text-[#c4c6cc]">{comments}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isDraft && onPublish && (
              <button
                type="button"
                onClick={onPublish}
                className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-500 transition-all hover:bg-emerald-500 hover:text-white dark:bg-emerald-500/20 dark:hover:bg-emerald-500 dark:hover:text-emerald-950"
              >
                <Send className="h-3.5 w-3.5" />
                Publish
              </button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="rounded-full p-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-[#8e9196] dark:hover:text-[#e1e2eb]">
                  <Ellipsis className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 rounded-xl border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-[#191c22] dark:text-[#e1e2eb]">
                <DropdownMenuItem onClick={() => onOpen(post)} className="rounded-lg text-xs focus:bg-slate-100 dark:focus:bg-white/10">
                  Open
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(post)} className="rounded-lg text-xs focus:bg-slate-100 dark:focus:bg-white/10">
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(post)}
                  className="rounded-lg text-xs text-red-300 focus:bg-red-500/10 focus:text-red-200"
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </article>
  );
};
