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

  const handleLike = () => setData(interactions.toggleLike(post.id));
  const handleDislike = () => setData(interactions.toggleDislike(post.id));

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
      <div className="w-full bg-muted mt-2">
        <img
          src={`https://picsum.photos/seed/${post.id}/800/400`}
          alt="Post cover"
          className="w-full h-auto object-cover max-h-[400px]"
          loading="lazy"
        />
      </div>

      {/* Content */}
      <div className="px-5 py-4">
        <h3 className="font-heading text-xl font-bold leading-tight text-card-foreground hover:text-primary transition-colors cursor-pointer">
          {post.title}
        </h3>
        <p className="mt-2 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap">
          {post.content}
        </p>
      </div>

      {/* Interaction bar */}
      <div className="flex items-center border-t px-3 py-1.5">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleLike}
          className={cn(
            "gap-1.5 text-muted-foreground hover:text-primary",
            data.userLiked && "text-primary font-semibold"
          )}
        >
          <ThumbsUp
            className={cn("h-4 w-4", data.userLiked && "fill-primary")}
          />
          <span className="text-xs">{data.likes || ""}</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleDislike}
          className={cn(
            "gap-1.5 text-muted-foreground hover:text-destructive",
            data.userDisliked && "text-destructive font-semibold"
          )}
        >
          <ThumbsDown
            className={cn("h-4 w-4", data.userDisliked && "fill-destructive")}
          />
          <span className="text-xs">{data.dislikes || ""}</span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={() => setShowComments((v) => !v)}
          className="gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <MessageCircle className="h-4 w-4" />
          <span className="text-xs">
            {data.comments.length || ""}
          </span>
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleShare}
          className="ml-auto gap-1.5 text-muted-foreground hover:text-foreground"
        >
          <Share2 className="h-4 w-4" />
          <span className="text-xs hidden sm:inline">Share</span>
        </Button>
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
