import { storage } from "@/lib/storage";
import { LayoutDashboard } from "lucide-react";

interface LeftSidebarProps {
  activeView: "all" | "mine";
  onChangeView: (view: "all" | "mine") => void;
}

export const LeftSidebar = ({ activeView, onChangeView }: LeftSidebarProps) => {
  const user = storage.getUser();
  const navButton = (label: string, view?: "all" | "mine") => {
    const isActive = view ? activeView === view : false;

    return (
      <button
        onClick={() => view && onChangeView(view)}
        className={`w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          isActive
            ? "bg-accent text-accent-foreground"
            : "text-foreground hover:bg-accent/80 hover:text-accent-foreground"
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <aside className="hidden animate-fade-in space-y-5 lg:block">
      <div className="rounded-3xl border border-border/70 bg-card/85 p-6 shadow-sm dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.32)]">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            <LayoutDashboard className="h-3 w-3" />
            Personal Dashboard
          </div>
          <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
            Hi, {user?.username || "Guest"}
          </h1>
        </div>
      </div>

      <div className="rounded-3xl border border-border/70 bg-card/85 p-5 shadow-sm dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.32)]">
        <nav className="space-y-1">
          <div className="mb-3 px-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">Manage</div>
          {navButton("All Posts", "all")}
          {navButton("My Posts", "mine")}
          {navButton("Analytics")}
          {navButton("Drafts")}
        </nav>
      </div>
    </aside>
  );
};
