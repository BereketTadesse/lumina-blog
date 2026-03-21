import { Post } from "@/lib/storage";
import { storage } from "@/lib/storage";
import { interactions, PostInteractions } from "@/lib/interactions";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { createBlogComment, toggleBlogLike } from "@/lib/posts-api";

interface Props {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReadMoreModal = ({ post, open, onOpenChange }: Props) => {
  const [data, setData] = useState<PostInteractions | null>(null);
  const [commentText, setCommentText] = useState("");
  const [bookmarked, setBookmarked] = useState(false);
  const [reactionPending, setReactionPending] = useState(false);
  const [commentPending, setCommentPending] = useState(false);

  useEffect(() => {
    if (!post) {
      setData(null);
      return;
    }

    setData(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
      })
    );
    setCommentText("");
  }, [post]);

  const currentData = post ? data ?? interactions.get(post.id) : null;

  if (!post || !currentData) return null;

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const profile = storage.getUserProfile(post.authorUsername);
  const initials = post.authorUsername.slice(0, 2).toUpperCase();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;
  const paragraphs = post.content
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

  const handleLike = async () => {
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setData(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setData(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async () => {
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setData(optimistic);
    setReactionPending(true);

    try {
      if (previous.userLiked !== optimistic.userLiked) {
        await toggleBlogLike(post.id);
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setData(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin} — "${post.title}" by ${post.authorUsername}`);
      toast.success("Link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };
  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (commentPending) return;

    const user = storage.getUser();
    const nextComment = commentText.trim();

    try {
      setCommentPending(true);
      await createBlogComment(post.id, nextComment);
      setData(interactions.addComment(post.id, user?.username ?? "Anonymous", nextComment));
      setCommentText("");
      toast.success("Comment posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post comment.");
    } finally {
      setCommentPending(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[95vh] overflow-y-auto p-0 sm:max-w-4xl">
        {post.coverImage && (
          <div className="relative flex max-h-[70vh] min-h-[260px] w-full items-center justify-center overflow-hidden rounded-t-lg bg-muted sm:min-h-[360px]">
            <img
              src={post.coverImage}
              alt={post.title}
              className="max-h-[70vh] w-full object-contain"
            />
          </div>
        )}
        <div className="space-y-6 px-6 pb-8 pt-5 sm:px-8">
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
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-accent text-accent-foreground text-sm font-semibold">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-medium">{authorName}</p>
              <p className="flex items-center gap-1 text-xs text-muted-foreground">
                <Calendar className="h-3 w-3" />
                {date}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="space-y-4 text-[15px] leading-8 text-foreground/85 sm:text-base">
            {(paragraphs.length > 0 ? paragraphs : [post.content]).map((paragraph, index) => (
              <p key={`${post.id}-paragraph-${index}`} className="whitespace-pre-wrap">
                {paragraph}
              </p>
            ))}
          </div>

          {/* Actions */}
          <div className="flex items-center border-t border-b py-2 gap-1">
            <Button variant="ghost" size="sm" onClick={handleLike} disabled={reactionPending}
              className={cn("gap-1.5", currentData.userLiked && "text-primary font-semibold")}>
              <ThumbsUp className={cn("h-4 w-4", currentData.userLiked && "fill-primary")} />
              <span className="text-xs">{currentData.likes || ""}</span>
            </Button>
            <Button variant="ghost" size="sm" onClick={handleDislike} disabled={reactionPending}
              className={cn("gap-1.5", currentData.userDisliked && "text-destructive font-semibold")}>
              <ThumbsDown className={cn("h-4 w-4", currentData.userDisliked && "fill-destructive")} />
              <span className="text-xs">{currentData.dislikes || ""}</span>
            </Button>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <MessageCircle className="h-4 w-4" />
              <span className="text-xs">{currentData.commentsCount}</span>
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
              disabled={commentPending}
              className="text-sm h-9"
            />
            <Button size="icon" variant="ghost" onClick={handleComment}
              disabled={!commentText.trim() || commentPending} className="shrink-0 text-primary">
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
