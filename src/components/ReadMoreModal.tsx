import { Post } from "@/lib/storage";
import { storage } from "@/lib/storage";
import { interactions, PostInteractions } from "@/lib/interactions";
import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Calendar,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  Send,
  Bookmark,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface Props {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReadMoreModal = ({ post, open, onOpenChange }: Props) => {
  const [data, setData] = useState<PostInteractions | null>(null);
  const [commentText, setCommentText] = useState("");
  const [bookmarked, setBookmarked] = useState(false);

  // Sync interaction data when post changes
  const currentData = post
    ? data && data === interactions.get(post.id)
      ? data
      : (() => {
          const d = interactions.get(post.id);
          if (data !== d) setData(d);
          return d;
        })()
    : null;

  if (!post || !currentData) return null;

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const profile = storage.getUserProfile(post.authorUsername);
  const initials = post.authorUsername.slice(0, 2).toUpperCase();

  const handleLike = () => setData(interactions.toggleLike(post.id));
  const handleDislike = () => setData(interactions.toggleDislike(post.id));
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin} — "${post.title}" by ${post.authorUsername}`);
      toast.success("Link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };
  const handleComment = () => {
    if (!commentText.trim()) return;
    const user = storage.getUser();
    setData(interactions.addComment(post.id, user?.username ?? "Anonymous", commentText.trim()));
    setCommentText("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0">
        {post.coverImage && (
          <div className="relative h-56 w-full overflow-hidden rounded-t-lg">
            <img
              src={post.coverImage}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}
        <div className="px-6 pt-4 pb-6 space-y-5">
          <DialogHeader>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {post.tags.map((tag) => (
                <Badge key={tag} variant="secondary" className="text-xs">
                  {tag}
                </Badge>
              ))}
            </div>
            <DialogTitle className="font-heading text-2xl leading-tight">
              {post.title}
            </DialogTitle>
          </DialogHeader>

          {/* Author */}
          <div className="flex items-center gap-3">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-accent text-accent-foreground text-sm font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{profile?.fullName || post.authorUsername}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {date}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="prose prose-sm max-w-none text-muted-foreground leading-relaxed whitespace-pre-line">
            {post.content}
          </div>

          {/* Actions */}
          <div className="flex items-center border-t border-b py-2 gap-1">
            <Button variant="ghost" size="sm" onClick={handleLike}
              className={cn("gap-1.5", currentData.userLiked && "text-primary font-semibold")}>
              <ThumbsUp className={cn("h-4 w-4", currentData.userLiked && "fill-primary")} />
              <span className="text-xs">{currentData.likes || ""}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDislike}
              className={cn("gap-1.5", currentData.userDisliked && "text-destructive font-semibold")}>
              <ThumbsDown className={cn("h-4 w-4", currentData.userDisliked && "fill-destructive")} />
              <span className="text-xs">{currentData.dislikes || ""}</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs">{currentData.comments.length || ""}</span>
            </Button>
            <div className="ml-auto flex gap-1">
              <Button variant="ghost" size="sm" onClick={() => setBookmarked(!bookmarked)}
                className={cn(bookmarked && "text-primary")}>
                <Bookmark className={cn("h-4 w-4", bookmarked && "fill-primary")} />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleShare}>
                <Share2 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Comments */}
          {currentData.comments.length > 0 && (
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {currentData.comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <Avatar className="h-7 w-7 mt-0.5">
                    <AvatarFallback className="bg-secondary text-secondary-foreground text-[10px] font-semibold">
                      {c.author.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium">{c.author}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-0.5">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <Input
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleComment()}
              placeholder="Write a comment..."
              className="text-sm h-9"
            />
            <Button size="icon" variant="ghost" onClick={handleComment}
              disabled={!commentText.trim()} className="shrink-0 text-primary">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
