import { useState } from "react";
import { Post } from "@/lib/storage";
import { interactions, PostInteractions } from "@/lib/interactions";
import { storage } from "@/lib/storage";
import {
  Calendar,
  User,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  Send,
  Bookmark,
  Plus,
  PenLine,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface PostCardProps {
  post: Post;
}

export const PostCard = ({ post }: PostCardProps) => {
  const [data, setData] = useState<PostInteractions>(() =>
    interactions.get(post.id)
  );
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const refresh = () => setData(interactions.get(post.id));

  const handleLike = () => {
    interactions.toggleLike(post.id);
    refresh();
  };

  const handleDislike = () => {
    interactions.toggleDislike(post.id);
    refresh();
  };

  const handleShare = async () => {
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(`${url} — "${post.title}" by ${post.authorUsername}`);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleComment = () => {
    if (!commentText.trim()) return;
    const user = storage.getUser();
    const author = user?.username ?? "Anonymous";
    setData(interactions.addComment(post.id, author, commentText.trim()));
    setCommentText("");
  };

  const initials = post.authorUsername.slice(0, 2).toUpperCase();

  return (
    <article className="group rounded-xl border bg-card shadow-sm transition-all hover:shadow-md overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-5 pt-5 pb-3">
        <Avatar className="h-9 w-9">
          <AvatarFallback className="bg-accent text-accent-foreground text-xs font-semibold">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium text-card-foreground truncate">
            {post.authorUsername}
          </p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {date}
          </p>
        </div>
      </div>

      {/* Post Image (LinkedIn Style) */}
      <div className="w-full bg-muted relative">
        <div className="absolute top-4 left-4 z-10">
          <span className="bg-[#E7F6F2] text-[#2C6E49] text-[10px] font-bold px-2 py-1 rounded uppercase tracking-wider border border-[#2C6E49]/20">
            #{post.tags?.[0] || "Programming"}
          </span>
        </div>
        <img
          src={`https://picsum.photos/seed/${post.id}/800/400`}
          alt="Post cover"
          className="w-full h-auto object-cover max-h-[400px]"
          loading="lazy"
        />
        <div className="absolute bottom-4 left-4 flex gap-2">
          <Button size="sm" className="bg-[#E7F6F2] hover:bg-[#D1EBE5] text-[#2C6E49] border-none text-[11px] font-bold h-8">
            <BookOpen className="h-3 w-3 mr-1.5" />
            Read now on Weg Blog
          </Button>
          <Button variant="secondary" size="sm" className="bg-white/90 hover:bg-white text-foreground border-none text-[11px] font-bold h-8">
            <Bookmark className="h-3 w-3 mr-1.5" />
            Save (for later)
          </Button>
          <Button variant="secondary" size="sm" className="bg-[#3A4750] hover:bg-[#2C363D] text-white border-none text-[11px] font-bold h-8">
            <Plus className="h-3 w-3 mr-1.5" />
            Add to Listening Queue
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="px-5 py-5 space-y-3">
        <h3 className="font-heading text-2xl font-bold leading-tight text-card-foreground hover:text-primary transition-colors cursor-pointer">
          {post.title}
        </h3>
        <p className="text-[13px] text-foreground/80 leading-relaxed line-clamp-3">
          {post.content}
        </p>
      </div>

      {/* Interaction bar */}
      <div className="flex items-center justify-between border-t px-5 py-3">
        <div className="flex items-center gap-6">
          <button
            onClick={handleLike}
            className={cn(
              "flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors",
              data.userLiked && "text-primary"
            )}
          >
            <ThumbsUp className={cn("h-4 w-4", data.userLiked && "fill-primary")} />
            <span>Like</span>
          </button>

          <button
            onClick={handleDislike}
            className={cn(
              "flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-destructive transition-colors",
              data.userDisliked && "text-destructive"
            )}
          >
            <ThumbsDown className={cn("h-4 w-4", data.userDisliked && "fill-destructive")} />
            <span>Dislike</span>
          </button>

          <button
            onClick={() => setShowComments((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Comment</span>
          </button>

          <button className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors">
            <Bookmark className="h-4 w-4" />
            <span>Save</span>
          </button>
        </div>

        <button
          onClick={handleShare}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
        >
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </button>
      </div>

      {/* Comments section */}
      {showComments && (
        <div className="border-t bg-muted/30 px-5 py-4 space-y-3">
          {data.comments.length > 0 && (
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {data.comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <Avatar className="h-7 w-7 mt-0.5">
                    <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-semibold">
                      {c.author.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-foreground">
                        {c.author}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground leading-snug mt-0.5">
                      {c.text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Comment input */}
          <div className="flex items-center gap-2">
            <Input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleComment()}
              placeholder="Write a comment..."
              className="text-sm h-9"
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={handleComment}
              disabled={!commentText.trim()}
              className="shrink-0 text-primary hover:text-primary"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </article>
  );
};
