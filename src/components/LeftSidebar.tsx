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
        className={`w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
          isActive
            ? "bg-accent font-semibold text-accent-foreground"
            : "text-foreground hover:bg-secondary"
        }`}
      >
        {label}
      </button>
    );
  };

  return (
    <aside className="hidden animate-fade-in space-y-5 lg:block">
      <div className="rounded-xl border border-border bg-card p-5">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
            <LayoutDashboard className="h-3 w-3" />
            Personal Dashboard
          </div>
          <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
            Hi, {user?.username || "Guest"}
          </h1>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card p-3">
        <nav className="space-y-1">
          <div className="mb-3 px-3 text-xs font-semibold tracking-[0.18em] text-muted-foreground">Manage</div>
          {navButton("All Posts", "all")}
          {navButton("My Posts", "mine")}
          {navButton("Analytics")}
          {navButton("Drafts")}
        </nav>
      </div>
    </aside>
  );
};
