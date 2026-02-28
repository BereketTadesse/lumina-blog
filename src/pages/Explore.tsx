import { useState, useMemo } from "react";
import { Navbar } from "@/components/Navbar";
import { PostCard } from "@/components/PostCard";
import { Input } from "@/components/ui/input";
import { storage } from "@/lib/storage";
import { Search, Compass } from "lucide-react";

const Explore = () => {
  const [query, setQuery] = useState("");
  const allPosts = storage.getPosts();

  const filtered = useMemo(
    () => allPosts.filter((p) => p.title.toLowerCase().includes(query.toLowerCase())),
    [allPosts, query]
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container flex-1 py-10">
        <div className="flex flex-col gap-1 mb-8">
          <div className="flex items-center gap-2 text-muted-foreground text-sm">
            <Compass className="h-4 w-4" />
            Explore
          </div>
          <h1 className="font-heading text-3xl font-bold">Discover Posts</h1>
        </div>

        <div className="relative mb-8 max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title..."
            className="pl-10"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-muted/50 p-12 text-center">
            <p className="text-muted-foreground">
              {allPosts.length === 0 ? "No posts yet. Be the first to write one!" : "No posts match your search."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Explore;
