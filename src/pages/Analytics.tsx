import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreatePostModal } from "@/components/CreatePostModal";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { BlogImage } from "@/components/BlogImage";
import { storage, type Post } from "@/lib/storage";
import { useBlogs, toggleBlogLike } from "@/lib/posts-api";
import { interactions, INTERACTIONS_UPDATED_EVENT } from "@/lib/interactions";
import { cn } from "@/lib/utils";
import {
  Bell,
  CircleHelp,
  Globe2,
  Home,
  LineChart,
  LogOut,
  Plus,
  Search,
  Sparkles,
  SquarePen,
  ThumbsUp,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";

const RANGE_OPTIONS = ["7 Days", "30 Days", "1 Year"] as const;

const AUTHOR_SUGGESTIONS = [
  { name: "Elena Vance", specialty: "Science Writer" },
  { name: "Marcus Thorne", specialty: "Tech Ethics" },
];

const Analytics = () => {
  const navigate = useNavigate();
  const [range, setRange] = useState<(typeof RANGE_OPTIONS)[number]>("7 Days");
  const [search, setSearch] = useState("");
  const currentUser = storage.getUser();
  const currentProfile = currentUser?.username ? storage.getUserProfile(currentUser.username) : null;
  const currentDisplayName = currentProfile?.fullName || currentUser?.username || "Editor";
  const currentAvatar = currentProfile?.profileImage || storage.getProfileImage() || undefined;
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();
  const { data: posts = [] } = useBlogs();
  const [, setInteractionVersion] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setInteractionVersion((v) => v + 1);
    window.addEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
  }, []);

  const visiblePosts = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return posts;

    return posts.filter((post) => {
      const haystacks = [post.title, post.content, post.excerpt, post.authorUsername, ...(post.tags ?? [])];
      return haystacks.some((value) => value.toLowerCase().includes(query));
    });
  }, [posts, search]);

  const metrics = useMemo(() => {
    const totalLikes = posts.reduce((sum, post) => sum + (post.likesCount ?? 0), 0);
    const totalComments = posts.reduce((sum, post) => sum + (post.commentsCount ?? 0), 0);
    const totalViews = Math.max(posts.length * 1427 + totalLikes * 23 + totalComments * 11, 42891);

    return {
      totalViews,
      growth: "+14.2%",
      sources: [
        { label: "Social", value: Math.round(totalViews * 0.42), width: "42%", color: "bg-[#4ae183]", accent: "#4ae183" },
        { label: "Search", value: Math.round(totalViews * 0.29), width: "29%", color: "bg-[#47d6ff]", accent: "#47d6ff" },
        { label: "Direct", value: Math.round(totalViews * 0.29), width: "29%", color: "bg-[#bbc6e2]", accent: "#bbc6e2" },
      ],
    };
  }, [posts]);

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
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search insights..."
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
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-zinc-500 dark:text-[#8e9196]">
                  Weg Workspace
                </p>
              </div>
              <CreatePostModal
                onCreated={() => {}}
                trigger={
                  <button
                    type="button"
                    className="mb-8 flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#006d37] to-[#49e183] py-3 font-bold text-white transition-transform active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                    New Story
                  </button>
                }
              />
              <nav className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                >
                  <Home className="h-5 w-5" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                >
                  <SquarePen className="h-5 w-5" />
                  Posts
                </button>
                <button
                  type="button"
                  className="flex w-full items-center gap-3 rounded-md border-r-4 border-emerald-600 bg-emerald-50/60 px-4 py-2.5 font-bold text-emerald-800 dark:bg-white/5 dark:text-[#4ae183]"
                >
                  <LineChart className="h-5 w-5" />
                  Analytics
                </button>
              </nav>
            </div>
            <div className="mt-auto border-t border-zinc-100 p-6 dark:border-white/5">
              <button
                type="button"
                className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-600 transition-colors hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:text-[#4ae183]"
              >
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

          <section className="flex-1 flex flex-col items-center justify-center px-4 py-12 lg:ml-64 xl:mr-80 xl:px-12">
            <div className="max-w-2xl w-full text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
              <div className="relative inline-block">
                <div className="absolute -inset-4 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-full blur-2xl opacity-20 animate-pulse" />
                <LineChart className="relative h-24 w-24 text-emerald-500 mx-auto" strokeWidth={1.5} />
              </div>
              
              <div className="space-y-4">
                <h1 className="font-heading text-5xl font-bold tracking-tight text-slate-900 dark:text-[#e1e2eb] md:text-7xl">
                  Analytics <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-500 to-cyan-500 font-serif italic">Coming Soon</span>
                </h1>
                <p className="max-w-md mx-auto text-lg text-slate-600 dark:text-[#c4c6cc] leading-relaxed">
                  We're building a sophisticated engine to track your editorial impact. Deep insights, audience demographics, and growth metrics are on their way.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
                <button 
                  onClick={() => navigate("/dashboard")}
                  className="px-8 py-3 rounded-full bg-slate-900 text-white font-bold transition-transform hover:scale-105 active:scale-95 dark:bg-emerald-500 dark:text-emerald-950 shadow-xl shadow-emerald-500/10"
                >
                  Back to Dashboard
                </button>
                <div className="flex items-center gap-2 px-6 py-3 rounded-full border border-slate-200 bg-white/50 backdrop-blur-sm dark:border-white/10 dark:bg-white/5">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                  <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400 tracking-wide uppercase">Under Construction</span>
                </div>
              </div>

              <div className="pt-16 grid grid-cols-3 gap-8 opacity-40 grayscale hover:grayscale-0 transition-all duration-500">
                <div className="space-y-2">
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full w-2/3 bg-emerald-500 rounded-full" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-bold">Audience</p>
                </div>
                <div className="space-y-2">
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full w-1/2 bg-cyan-500 rounded-full" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-bold">Referrals</p>
                </div>
                <div className="space-y-2">
                  <div className="h-1.5 w-full bg-slate-200 dark:bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full w-3/4 bg-blue-500 rounded-full" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-bold">Retention</p>
                </div>
              </div>
            </div>
          </section>

          <aside className="fixed right-0 top-16 hidden h-[calc(100vh-64px)] w-80 overflow-y-auto border-l border-zinc-100 bg-white p-8 xl:block dark:border-white/5 dark:bg-[#0f1319]">
            <h3 className="mb-8 font-heading text-2xl font-bold">Trending Today</h3>
            <div className="space-y-10">
              {visiblePosts.slice(0, 3).map((post) => (
                <TrendingPostItem key={`trend-${post.id}`} post={post} />
              ))}
              {visiblePosts.length === 0 && (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-slate-50 p-4 text-sm text-zinc-500 dark:border-white/10 dark:bg-[#151922] dark:text-[#c4c6cc]">
                  No trending stories match your search.
                </div>
              )}
            </div>

            <div className="relative mt-16 overflow-hidden rounded-xl bg-emerald-900 p-6">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,#4ae183,transparent)] opacity-20" />
              <h5 className="relative z-10 mb-2 text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                Premium Member
              </h5>
              <p className="relative z-10 mb-6 font-heading text-lg italic text-white">
                Get the full Archive experience with ad-free browsing and exclusive deep-dives.
              </p>
              <button
                type="button"
                className="relative z-10 w-full rounded-lg bg-white py-2 text-sm font-bold text-emerald-900 transition-transform active:scale-95"
              >
                Upgrade Now
              </button>
            </div>

            <div className="mt-12 space-y-4">
              <h3 className="font-heading text-2xl font-bold">Authors to Follow</h3>
              <div className="space-y-4">
                {AUTHOR_SUGGESTIONS.map((author) => (
                  <AuthorSuggestion key={author.name} name={author.name} specialty={author.specialty} />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 z-50 flex w-full items-center justify-around border-t border-slate-200/70 bg-white/90 px-4 py-3 shadow-[0_-10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-[#2b3150] dark:bg-[#11141b]/95 dark:shadow-[0_-10px_30px_rgba(0,0,0,0.45)] lg:hidden">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <Home className="mb-1.5 h-[18px] w-[18px]" />
          Dashboard
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <SquarePen className="mb-1.5 h-[18px] w-[18px]" />
          Posts
        </button>

        <div className="relative -top-7">
          <CreatePostModal
            onCreated={() => {}}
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
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-[#4ae183] transition-all"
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
    </div>
  );
};

export default Analytics;

const formatCompactNumber = (value: number) => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`;
  }

  return `${value}`;
};

function TrendingPostItem({ post }: { post: Post }) {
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
      console.error("Failed to toggle like:", error);
    } finally {
      setReactionPending(false);
    }
  };

  return (
    <div className="group flex gap-4 transition-all hover:scale-[1.02] cursor-pointer">
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl border border-zinc-100 dark:border-white/5">
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform group-hover:scale-110"
          loading="lazy"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="line-clamp-2 text-[14px] font-bold leading-tight transition-colors group-hover:text-primary dark:text-[#e1e2eb]">
          {post.title}
        </h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLike}
            className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 transition-colors hover:text-primary dark:text-[#8e9196] dark:hover:text-primary"
          >
            <ThumbsUp className={`h-3 w-3 ${interaction.userLiked ? 'fill-primary text-primary' : ''}`} />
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

function AuthorSuggestion({ name, specialty }: { name: string; specialty: string }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-bold">{name}</p>
          <p className="text-[10px] font-bold uppercase tracking-tighter text-zinc-400">{specialty}</p>
        </div>
      </div>
      <button type="button" className="text-xs font-bold text-primary hover:underline">
        Follow
      </button>
    </div>
  );
}
