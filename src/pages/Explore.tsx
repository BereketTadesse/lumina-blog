import { useState, useMemo } from "react";
import { Navbar } from "@/components/Navbar";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { PostTile } from "@/components/PostTile";
import { Post, storage } from "@/lib/storage";
import { AppLayout } from "@/components/layout/AppLayout";
import { TrendingAside } from "@/components/layout/TrendingAside";
import { useBlogs } from "@/lib/posts-api";
import { Search } from "lucide-react";
import { PopularTopics } from "@/components/PopularTopics";

const Explore = () => {
  const [query, setQuery] = useState("");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const { data: allPosts = [], isLoading, isError } = useBlogs();

  const filtered = useMemo(() => {
    const q = query.toLowerCase();
    return allPosts.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.authorUsername.toLowerCase().includes(q) ||
        p.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [allPosts, query]);

  const inApp = storage.getIsLoggedIn();
  // Between the app's two sidebars there is room for two columns; the public page fits three.
  const gridCols = inApp ? "sm:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3";

  const content = (
    <>
      <header>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight font-condensed md:text-5xl">Explore</h1>
          <p className="mt-3 max-w-xl text-lg text-muted-foreground">
            Every post on Weg, newest first. Search by title, tag or author, or open a topic.
          </p>
          <div className="relative mt-8 max-w-xl">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Try “react”, “golang” or an author's name"
              aria-label="Search posts"
              className="h-12 pl-12 text-base"
            />
          </div>
          <PopularTopics title="Popular topics" period="all" limit={12} showFollowed className="mt-8" />
      </header>

      {/* The right column is hidden below xl (and absent for visitors): show trending inline there. */}
      {!query && (
        <TrendingAside
          className={`mt-8 rounded-xl border border-border bg-card p-5 ${inApp ? "xl:hidden" : "lg:max-w-md"}`}
        />
      )}

      <div className="mt-10">
        {isLoading ? (
          <div className={`grid gap-6 ${gridCols}`}>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            <p className="font-medium">Posts didn't load.</p>
            <p className="mt-1 text-sm text-muted-foreground">Check your connection, then reload the page.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-12 text-center">
            {allPosts.length === 0 ? (
              <>
                <p className="font-medium">No posts yet.</p>
                <p className="mt-1 text-sm text-muted-foreground">Write the first one from your dashboard.</p>
              </>
            ) : (
              <>
                <p className="font-medium">No posts match “{query}”.</p>
                <button type="button" onClick={() => setQuery("")} className="mt-2 text-sm font-semibold text-primary hover:underline">
                  Clear search
                </button>
              </>
            )}
          </div>
        ) : (
          <>
            <p className="mb-5 text-sm text-muted-foreground" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "post" : "posts"}
            </p>
            <div className={`grid gap-6 ${gridCols}`}>
              {filtered.map((post, i) => (
                <PostTile key={post.id} post={post} onOpen={setSelectedPost} featured={i === 0 && !query} />
              ))}
            </div>
          </>
        )}
      </div>

      <ReadMoreModal
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />
    </>
  );

  // Signed-in readers get the app layout; visitors get the public site navbar.
  if (inApp) {
    return <AppLayout aside={<TrendingAside />}>{content}</AppLayout>;
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="container max-w-6xl flex-1 py-12 md:py-14">{content}</div>
    </div>
  );
};

export default Explore;
