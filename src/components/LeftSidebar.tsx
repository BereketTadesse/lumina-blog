import { storage } from "@/lib/storage";
import { LayoutDashboard } from "lucide-react";

export const LeftSidebar = () => {
    const user = storage.getUser();

    return (
        <aside className="hidden lg:block space-y-6 animate-fade-in">
            <div className="flex flex-col gap-1 px-2">
                <div className="flex items-center gap-2 text-muted-foreground text-[10px] uppercase tracking-wider font-semibold">
                    <LayoutDashboard className="h-3 w-3" />
                    Personal Dashboard
                </div>
                <h1 className="font-heading text-2xl font-bold">
                    Hi, {user?.username || "Guest"} 👋
                </h1>
            </div>

            {/* Additional left nav could go here */}
            <div className="bg-card border rounded-xl p-4 shadow-sm">
                <nav className="space-y-1">
                    <div className="text-xs font-semibold text-muted-foreground uppercase px-2 mb-2">Manage</div>
                    <button className="w-full text-left px-2 py-1.5 text-sm rounded-md hover:bg-accent transition-colors font-medium">My Posts</button>
                    <button className="w-full text-left px-2 py-1.5 text-sm rounded-md hover:bg-accent transition-colors font-medium">Analytics</button>
                    <button className="w-full text-left px-2 py-1.5 text-sm rounded-md hover:bg-accent transition-colors font-medium">Drafts</button>
                </nav>
            </div>
        </aside>
    );
};
