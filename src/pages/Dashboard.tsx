import { useState, useCallback } from "react";
import { Navbar } from "@/components/Navbar";
import { PostCard } from "@/components/PostCard";
import { CreatePostModal } from "@/components/CreatePostModal";
import { storage } from "@/lib/storage";
import { LayoutDashboard } from "lucide-react";

const Dashboard = () => {
  const user = storage.getUser();
  const [posts, setPosts] = useState(() =>
    storage.getPosts().filter((p) => p.authorUsername === user?.username)
  );

  const refresh = useCallback(() => {
    setPosts(storage.getPosts().filter((p) => p.authorUsername === user?.username));
  }, [user?.username]);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container flex-1 py-10">
        <div className="flex flex-col gap-1 mb-8">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <LayoutDashboard className="h-4 w-4" />
            Dashboard
          </div>
          <h1 className="font-heading text-3xl font-bold">
            Welcome, {user?.username}
          </h1>
          <p className="text-muted-foreground text-sm">
            Role: <span className="font-medium text-foreground">{user?.role}</span>
          </p>
        </div>

        <div className="mb-8">
          <CreatePostModal onCreated={refresh} />
        </div>

        {posts.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-muted/50 p-12 text-center">
            <p className="text-muted-foreground">No posts yet. Create your first one!</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
