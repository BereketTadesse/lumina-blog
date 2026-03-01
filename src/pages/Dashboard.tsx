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
    <div className="flex min-h-screen flex-col bg-[#F8F9FA]">
      <Navbar />
      <main className="container flex-1 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Sidebar */}
          <div className="lg:col-span-3 sticky top-24 self-start">
            <LeftSidebar />
          </div>

          {/* Main Feed */}
          <div className="lg:col-span-6 space-y-6">
            <CreatePostModal onCreated={refresh} />

            {posts.length === 0 ? (
              <div className="rounded-xl border border-dashed bg-card/50 p-12 text-center shadow-sm">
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
          <div className="lg:col-span-3 sticky top-24 self-start">
            <RightSidebar />
          </div>

        </div>
      </main>
    </div>
  );
};

export default Dashboard;
