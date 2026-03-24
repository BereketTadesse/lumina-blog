import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { CreatePostModal } from "@/components/CreatePostModal";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import { storage, type Post } from "@/lib/storage";
import { useBlogs } from "@/lib/posts-api";
import { cn } from "@/lib/utils";
import {
  Bell,
  CircleHelp,
  Eye,
  Globe2,
  Home,
  LineChart,
  LogOut,
  Plus,
  Search,
  Sparkles,
  SquarePen,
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

          <section className="min-w-0 flex-1 px-4 py-12 lg:ml-64 xl:mr-80 xl:px-12">
            <div className="mx-auto max-w-5xl space-y-8">
              <section className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <div className="space-y-2">
                  <h1 className="font-heading text-5xl font-bold tracking-tight text-slate-900 dark:text-[#e1e2eb] md:text-6xl">
                    Analytics
                  </h1>
                  <p className="max-w-md text-slate-600 dark:text-[#c4c6cc]">
                    Performance insights for your editorial journey. Your audience grew by 12% this week.
                  </p>
                </div>
                <div className="flex gap-2 rounded-full bg-slate-200 p-1 dark:bg-[#191c22]">
                  {RANGE_OPTIONS.map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setRange(option)}
                      className={cn(
                        "rounded-full px-6 py-2 text-xs uppercase tracking-[0.24em] transition-all",
                        range === option
                          ? "bg-[#3e4960] text-[#adb8d3]"
                          : "text-slate-600 hover:text-slate-900 dark:text-[#c4c6cc] dark:hover:text-[#e1e2eb]"
                      )}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </section>

              <section className="relative overflow-hidden rounded-xl bg-white p-6 shadow-2xl shadow-slate-200/60 md:p-8 dark:bg-[#1d2026] dark:shadow-black/20">
                <div className="mb-8 flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-2xl font-bold">Traffic Pulse</h2>
                    <p className="text-xs uppercase tracking-[0.24em] text-slate-500 dark:text-[#c4c6cc]">
                      Total Page Views
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="font-heading text-3xl font-bold text-[#4ae183]">
                      {metrics.totalViews.toLocaleString()}
                    </span>
                    <div className="flex items-center justify-end gap-1 text-xs font-bold text-[#4ae183]">
                      <TrendingUp className="h-4 w-4" />
                      {metrics.growth}
                    </div>
                  </div>
                </div>

                <div className="relative h-64 w-full">
                  <svg className="h-full w-full drop-shadow-[0_0_15px_rgba(74,225,131,0.2)]" viewBox="0 0 1000 200">
                    <defs>
                      <linearGradient id="chartGradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#4ae183" stopOpacity="0.3" />
                        <stop offset="100%" stopColor="#4ae183" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    <path
                      d="M0,180 Q100,160 150,140 T250,110 T350,130 T450,80 T550,60 T650,90 T750,40 T850,70 T1000,50 L1000,200 L0,200 Z"
                      fill="url(#chartGradient)"
                    />
                    <path
                      d="M0,180 Q100,160 150,140 T250,110 T350,130 T450,80 T550,60 T650,90 T750,40 T850,70 T1000,50"
                      fill="none"
                      stroke="#4ae183"
                      strokeLinecap="round"
                      strokeWidth="3"
                    />
                    <circle cx="750" cy="40" r="6" fill="#4ae183" className="animate-pulse" />
                  </svg>
                  <div className="absolute bottom-0 left-0 flex w-full justify-between border-t border-white/5 px-2 pt-4">
                    {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                      <span
                        key={day}
                        className={cn(
                          "text-[10px] uppercase text-slate-500 dark:text-[#c4c6cc]",
                          day === "Tue" && "font-bold text-[#4ae183]"
                        )}
                      >
                        {day}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
                <div className="space-y-6 rounded-xl bg-white p-6 shadow-sm md:col-span-2 dark:bg-[#1d2026]">
                  <div className="flex items-center justify-between">
                    <h3 className="font-heading text-xl font-bold">Top Traffic Sources</h3>
                    <span className="text-slate-500 dark:text-[#c4c6cc]">+</span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    {metrics.sources.map((source) => (
                      <div
                        key={source.label}
                        className="rounded-xl border-l-4 bg-slate-50 p-5 dark:bg-[#191c22]"
                        style={{ borderLeftColor: source.accent }}
                      >
                        <div className="mb-2 flex items-center gap-2">
                          <span className={cn("h-2.5 w-2.5 rounded-full", source.color)} />
                          <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500 dark:text-[#c4c6cc]">
                            {source.label}
                          </span>
                        </div>
                        <div className="font-heading text-2xl font-bold">{source.value.toLocaleString()}</div>
                        <div className="mt-3 h-1 w-full rounded-full bg-slate-200 dark:bg-[#32353c]">
                          <div className={cn("h-full rounded-full", source.color)} style={{ width: source.width }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between rounded-xl bg-slate-100 p-4 dark:bg-[#0b0e14]">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-200 dark:bg-[#272a31]">
                        <LineChart className="h-5 w-5 text-[#4ae183]" />
                      </div>
                      <div>
                        <p className="text-sm font-bold">Editorial Insight</p>
                        <p className="text-xs text-slate-600 dark:text-[#c4c6cc]">
                          Social shares are driving the strongest momentum in this range.
                        </p>
                      </div>
                    </div>
                    <button type="button" className="rounded-xl bg-[#4ae183] px-4 py-2 text-xs font-bold text-[#003919]">
                      Optimize
                    </button>
                  </div>
                </div>

                <div className="space-y-6 rounded-xl bg-white p-6 shadow-sm dark:bg-[#1d2026]">
                  <h3 className="font-heading text-xl font-bold">Audience</h3>
                  <div className="space-y-4">
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs uppercase tracking-[0.24em] text-slate-500 dark:text-[#c4c6cc]">
                        <span>Locations</span>
                        <span>%</span>
                      </div>
                      {[
                        { label: "United States", value: "45%", color: "bg-[#4ae183]" },
                        { label: "United Kingdom", value: "22%", color: "bg-[#47d6ff]" },
                        { label: "Germany", value: "12%", color: "bg-[#bbc6e2]" },
                      ].map((item) => (
                        <div key={item.label} className="flex items-center gap-3">
                          <span className={cn("h-2 w-2 rounded-full", item.color)} />
                          <span className="flex-1 text-sm font-medium">{item.label}</span>
                          <span className="text-sm font-bold">{item.value}</span>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-2 border-t border-white/5 pt-6">
                      <div className="text-xs uppercase tracking-[0.24em] text-slate-500 dark:text-[#c4c6cc]">
                        Devices
                      </div>
                      <div className="flex items-center justify-around py-2">
                        {[
                          { label: "Mobile", value: "68%" },
                          { label: "Desktop", value: "28%" },
                          { label: "Tablet", value: "4%" },
                        ].map((item, index) => (
                          <div key={item.label} className="text-center">
                            <div
                              className={cn(
                                "text-3xl",
                                index === 0 ? "text-[#4ae183]" : "text-slate-500 dark:text-[#c4c6cc]"
                              )}
                            >
                              *
                            </div>
                            <p className="mt-1 text-[10px] font-bold">{item.label}</p>
                            <p
                              className={cn(
                                "text-xs",
                                index === 0 ? "text-[#4ae183]" : "text-slate-500 dark:text-[#c4c6cc]"
                              )}
                            >
                              {item.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              <section className="group relative h-64 overflow-hidden rounded-xl bg-slate-100 dark:bg-[#191c22]">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(74,225,131,0.16),transparent_32%),linear-gradient(180deg,rgba(16,19,26,0.12),rgba(16,19,26,0.85))]" />
                <div className="absolute inset-0 opacity-30 transition-all duration-700 group-hover:opacity-45">
                  <div className="h-full w-full bg-[linear-gradient(120deg,transparent_10%,rgba(74,225,131,0.12)_20%,transparent_30%),linear-gradient(60deg,transparent_40%,rgba(71,214,255,0.12)_55%,transparent_70%)]" />
                </div>
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
                  <Globe2 className="mb-4 h-10 w-10 text-[#4ae183]" />
                  <h4 className="mb-2 font-heading text-3xl font-bold">Global Presence</h4>
                  <p className="max-w-sm text-sm text-slate-600 dark:text-[#c4c6cc]">
                    Your content is being read across 42 different countries this month.
                  </p>
                  <div className="mt-6 flex -space-x-3">
                    {["US", "UK", "DE"].map((item) => (
                      <div
                        key={item}
                        className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-slate-200 text-xs font-bold dark:border-[#10131a] dark:bg-[#272a31]"
                      >
                        {item}
                      </div>
                    ))}
                    <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-[#dff8e8] text-xs font-bold text-[#2e9e5a] dark:border-[#10131a] dark:bg-[#00200b] dark:text-[#4ae183]">
                      +8k
                    </div>
                  </div>
                </div>
              </section>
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
  return (
    <div className="group flex gap-4">
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg">
        <img
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform group-hover:scale-110"
          loading="lazy"
        />
      </div>
      <div>
        <h4 className="mb-2 text-sm font-bold leading-tight transition-colors group-hover:text-primary">
          {post.title}
        </h4>
        <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-zinc-400">
          <span className="flex items-center gap-1">
            <Eye className="h-3 w-3" />
            {formatCompactNumber(Math.max((post.likesCount ?? 0) * 7, 6200))}
          </span>
          <span className="flex items-center gap-1">
            <Sparkles className="h-3 w-3" />
            Trending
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
