import { useState, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import { PostCard } from "@/components/PostCard";
import { CreatePostModal } from "@/components/CreatePostModal";
import { storage } from "@/lib/storage";
import { LeftSidebar } from "@/components/LeftSidebar";
import { RightSidebar } from "@/components/RightSidebar";

const Dashboard = () => {
  const [posts, setPosts] = useState(() => storage.getPosts());

  const refresh = useCallback(() => {
    setPosts(storage.getPosts());
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-background dark:bg-[#0b1018] lg:h-screen lg:overflow-hidden">
      <Navbar />
      <main className="relative flex-1 overflow-hidden py-8 dark:bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.1,transparent_26%),linear-gradient(180deg,#0b1018_0%,#0d1320_42%,#0b1018_100%)] lg:h-[calc(100vh-4rem)] lg:overflow-hidden">
        <div className="pointer-events-none absolute inset-0 dark:bg-[linear-gradient(90deg,transparent,rgba(22,30,46,0.22)_30%,rgba(22,30,46,0.18)_70%,transparent)]" />
        <div className="relative h-full px-4 sm:px-6 lg:overflow-hidden lg:px-8">
          <div className="grid grid-cols-1 gap-8 lg:h-full lg:grid-cols-12">

            {/* Left Sidebar */}
            <div className="self-start lg:col-span-3 lg:h-full">
              <LeftSidebar />
            </div>

            {/* Main Feed */}
            <div className="space-y-6 lg:col-span-6 lg:h-full lg:overflow-y-auto lg:pr-2">
              <CreatePostModal onCreated={refresh} />

              {posts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border/70 bg-card/70 p-12 text-center shadow-sm dark:border-white/10 dark:bg-white/[0.03]">
                  <p className="text-muted-foreground">No posts yet. Start the conversation!</p>
                </div>
              ) : (
                <div className="flex flex-col gap-6">
                  {posts.map((post) => (
                    <PostCard key={post.id} post={post} />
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
      </main>
    </div>
  );
};

export default Dashboard;
