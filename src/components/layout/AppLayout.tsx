import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bookmark, Compass, Home, LineChart, LogOut, Plus, Search, Settings, SquarePen, UserRound } from "lucide-react";
import { Logo } from "@/components/Logo";
import { NotificationBell } from "@/components/NotificationBell";
import { ThemeToggle } from "@/components/ThemeToggle";
import { CreatePostModal } from "@/components/CreatePostModal";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { storage } from "@/lib/storage";
import { cn } from "@/lib/utils";

interface AppLayoutProps {
  children: ReactNode;
  /** A search box in the top bar, for pages that filter their content. */
  search?: { value: string; onChange: (value: string) => void; placeholder: string };
  /** Right-hand sidebar content (wide screens only). Leave out for a two-column page. */
  aside?: ReactNode;
}

type NavItem = { to: string; label: string; icon: typeof Home; isActive: (path: string, query: string) => boolean };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Home", icon: Home, isActive: (p, q) => p === "/dashboard" && !q.includes("view=mine") },
  { to: "/dashboard?view=mine", label: "My posts", icon: SquarePen, isActive: (p, q) => p === "/dashboard" && q.includes("view=mine") },
  { to: "/explore", label: "Explore", icon: Compass, isActive: (p) => p === "/explore" },
  { to: "/saved", label: "Saved", icon: Bookmark, isActive: (p) => p === "/saved" },
  { to: "/analytics", label: "Analytics", icon: LineChart, isActive: (p) => p === "/analytics" },
  { to: "/profile", label: "Profile", icon: UserRound, isActive: (p) => p === "/profile" },
  { to: "/settings", label: "Settings", icon: Settings, isActive: (p) => p === "/settings" },
];

const navItem = (to: string) => NAV.find((item) => item.to === to) as NavItem;
// Phone bottom bar: two items each side of the Write button.
const PHONE_LEFT = [navItem("/dashboard"), navItem("/explore")];
const PHONE_RIGHT = [navItem("/dashboard?view=mine"), navItem("/profile")];

/** The signed-in app frame: top bar, left menu, optional right sidebar, and a bottom bar on phones. */
export const AppLayout = ({ children, search, aside }: AppLayoutProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const user = storage.getUser();
  const profile = storage.getProfile();
  const displayName = profile?.fullName || user?.username || "Profile";
  const avatar = storage.getProfileImage() || undefined;
  const initials = displayName.slice(0, 2).toUpperCase();

  const refreshPosts = () => void queryClient.invalidateQueries({ queryKey: ["blogs"] });

  const logout = async () => {
    await storage.logoutFromBackend();
    navigate("/");
  };

  const active = (item: NavItem) => item.isActive(location.pathname, location.search);

  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top bar */}
      <header className="fixed inset-x-0 top-0 z-50 flex h-16 items-center gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6">
        <Link to="/dashboard" className="shrink-0 rounded-lg lg:w-[13.5rem]">
          <Logo size="sm" />
        </Link>

        {search && (
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder}
              aria-label={search.placeholder}
              className="h-10 rounded-full bg-secondary/70 pl-10"
            />
          </div>
        )}

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <NotificationBell />
          <ThemeToggle />
          <Link to="/profile" className="ml-1 rounded-full" aria-label="Your profile">
            <Avatar className="h-9 w-9 border border-border">
              <AvatarImage src={avatar} alt="" />
              <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">{initials}</AvatarFallback>
            </Avatar>
          </Link>
        </div>
      </header>

      {/* Left menu */}
      <aside className="fixed bottom-0 left-0 top-16 hidden w-64 flex-col border-r border-border bg-card lg:flex">
        <div className="flex-1 overflow-y-auto p-4">
          <CreatePostModal
            onCreated={refreshPosts}
            trigger={
              <Button className="mb-6 w-full" size="lg">
                <Plus className="h-5 w-5" />
                Write a post
              </Button>
            }
          />
          <nav aria-label="Main" className="space-y-1">
            {NAV.map((item) => {
              const isActive = active(item);
              return (
                <Link
                  key={item.label}
                  to={item.to}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] font-medium transition-colors",
                    isActive ? "bg-accent font-semibold text-accent-foreground" : "text-foreground/80 hover:bg-secondary hover:text-foreground",
                  )}
                >
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
        <div className="border-t border-border p-4">
          <button
            type="button"
            onClick={() => void logout()}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Log out
          </button>
        </div>
      </aside>

      {/* Right sidebar */}
      {aside && (
        <aside className="fixed bottom-0 right-0 top-16 hidden w-80 overflow-y-auto border-l border-border bg-card p-6 xl:block">
          {aside}
        </aside>
      )}

      {/* Page */}
      <main className={cn("min-h-screen pb-24 pt-16 lg:pb-10 lg:pl-64", aside && "xl:pr-80")}>
        <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 md:py-10">{children}</div>
      </main>

      {/* Phone bottom bar */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-50 flex items-end justify-around border-t border-border bg-background/95 px-2 pb-3 pt-2 backdrop-blur-md lg:hidden"
      >
        {PHONE_LEFT.map((item) => (
          <BottomLink key={item.label} item={item} active={active(item)} />
        ))}
        <div className="relative -top-5">
          <CreatePostModal
            onCreated={refreshPosts}
            trigger={
              <button
                type="button"
                aria-label="Write a post"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg transition-transform active:scale-95"
              >
                <Plus className="h-6 w-6" />
              </button>
            }
          />
        </div>
        {PHONE_RIGHT.map((item) => (
          <BottomLink key={item.label} item={item} active={active(item)} />
        ))}
      </nav>
    </div>
  );
};

const BottomLink = ({ item, active }: { item: NavItem; active: boolean }) => (
  <Link
    to={item.to}
    aria-current={active ? "page" : undefined}
    className={cn(
      "flex min-w-16 flex-col items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium",
      active ? "text-primary" : "text-muted-foreground",
    )}
  >
    <item.icon className="h-5 w-5" aria-hidden="true" />
    {item.label}
  </Link>
);
