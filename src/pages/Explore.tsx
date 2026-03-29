import { useState, useMemo } from "react";
import { Navbar } from "@/components/Navbar";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BlogImage } from "@/components/BlogImage";
import { storage, Post } from "@/lib/storage";
import { useBlogs } from "@/lib/posts-api";
import { Search, Compass, Calendar } from "lucide-react";
import { useNavigate } from "react-router-dom";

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
            placeholder="Search by title, tag, or author..."
            className="pl-10"
          />
        </div>

        {isLoading ? (
          <div className="rounded-lg border border-dashed bg-muted/50 p-12 text-center">
            <p className="text-muted-foreground">Loading posts...</p>
          </div>
        ) : isError ? (
          <div className="rounded-lg border border-dashed bg-muted/50 p-12 text-center">
            <p className="text-muted-foreground">We couldn't load posts right now.</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-lg border border-dashed bg-muted/50 p-12 text-center">
            <p className="text-muted-foreground">
              {allPosts.length === 0
                ? "No posts yet. Be the first to write one!"
                : "No posts match your search."}
            </p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((post) => (
              <ExploreCard
                key={post.id}
                post={post}
                onClick={() => setSelectedPost(post)}
              />
            ))}
          </div>
        )}
      </div>

      <ReadMoreModal
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />
    </div>
  );
};

function ExploreCard({ post, onClick }: { post: Post; onClick: () => void }) {
  const navigate = useNavigate();
  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const profile = storage.getUserProfile(post.authorUsername);
  const initials = post.authorUsername.slice(0, 2).toUpperCase();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;
  const handleAuthorProfile = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!post.authorId?.trim()) return;
    navigate(`/user-detail/${post.authorId}`, {
      state: {
        author: {
          id: post.authorId,
          username: post.authorUsername,
          fullName: authorName,
          profileImage: authorImage,
        },
      },
    });
  };

  return (
    <article
      onClick={onClick}
      className="group cursor-pointer rounded-xl border bg-card shadow-sm transition-all hover:shadow-md overflow-hidden"
    >
      {post.coverImage && (
        <div className="h-40 overflow-hidden">
          <BlogImage
            src={post.coverImage}
            alt={post.title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
      )}
      <div className="p-4 space-y-3">
        <div className="flex flex-wrap gap-1">
          {post.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px]">
              {tag}
            </Badge>
          ))}
        </div>
        <h3 className="font-heading text-lg font-semibold leading-tight group-hover:text-primary transition-colors">
          {post.title}
        </h3>
        <p className="text-sm text-muted-foreground line-clamp-2">{post.excerpt}</p>
        <button
          type="button"
          onClick={handleAuthorProfile}
          className="flex w-full items-center gap-2 pt-1 text-left"
        >
          <Avatar className="h-6 w-6">
            <AvatarImage src={authorImage} alt={authorName} />
            <AvatarFallback className="bg-accent text-accent-foreground text-[9px] font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium">{authorName}</span>
          <span className="text-xs text-muted-foreground flex items-center gap-1 ml-auto">
            <Calendar className="h-3 w-3" />
            {date}
          </span>
        </button>
      </div>
    </article>
  );
}

export default Explore;
