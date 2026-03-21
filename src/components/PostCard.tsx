import { useEffect, useState } from "react";
import { Post, storage } from "@/lib/storage";
import { interactions, PostInteractions } from "@/lib/interactions";
import {
  Calendar,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  Send,
  Bookmark,
  Plus,
  BookOpen,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { createBlogComment, toggleBlogLike } from "@/lib/posts-api";

interface PostCardProps {
  post: Post;
  onReadMore: (post: Post) => void;
  canManage?: boolean;
  onEdit?: (post: Post) => void;
  onDelete?: (post: Post) => void;
  deleting?: boolean;
}

export const PostCard = ({
  post,
  onReadMore,
  canManage = false,
  onEdit,
  onDelete,
  deleting = false,
}: PostCardProps) => {
  const [data, setData] = useState<PostInteractions>(() => interactions.get(post.id));
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [reactionPending, setReactionPending] = useState(false);
  const [commentPending, setCommentPending] = useState(false);

  useEffect(() => {
    setData(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount]);

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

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
    const url = window.location.origin;
    try {
      await navigator.clipboard.writeText(`${url} - "${post.title}" by ${post.authorUsername}`);
      toast.success("Link copied to clipboard!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (commentPending) return;

    const user = storage.getUser();
    const author = user?.username ?? "Anonymous";
    const nextComment = commentText.trim();

    try {
      setCommentPending(true);
      await createBlogComment(post.id, nextComment);
      setData(interactions.addComment(post.id, author, nextComment));
      setCommentText("");
      toast.success("Comment posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post comment.");
    } finally {
      setCommentPending(false);
    }
  };

  const initials = post.authorUsername.slice(0, 2).toUpperCase();
  const profile = storage.getUserProfile(post.authorUsername);
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;

  return (
    <article className="group overflow-hidden rounded-[28px] border border-border/70 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md dark:border-white/8 dark:bg-white/[0.045] dark:shadow-[0_24px_60px_rgba(0,0,0,0.34)]">
      <div className="flex items-center gap-3 px-6 pb-4 pt-6">
        <Avatar className="h-9 w-9">
          <AvatarImage src={authorImage} alt={authorName} />
          <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
            {initials}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-card-foreground">{authorName}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Calendar className="h-3 w-3" />
            {date}
          </p>
        </div>
        {canManage && (
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="h-8 rounded-full"
              onClick={() => onEdit?.(post)}
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              Edit
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              className="h-8 rounded-full"
              onClick={() => onDelete?.(post)}
              disabled={deleting}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </div>
        )}
      </div>

      <div className="relative w-full bg-muted">
        <div className="absolute left-5 top-5 z-10">
          <span className="rounded border border-primary/20 bg-accent px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-accent-foreground">
            #{post.tags?.[0] || "Programming"}
          </span>
        </div>
        <img
          src={post.coverImage}
          alt="Post cover"
          className="h-auto max-h-[400px] w-full object-cover"
          loading="lazy"
          onClick={() => onReadMore(post)}
        />
        <div className="absolute bottom-5 left-5 flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={() => onReadMore(post)}
            className="h-8 border-none bg-accent text-[11px] font-bold text-accent-foreground hover:bg-accent/90"
          >
            <BookOpen className="mr-1.5 h-3 w-3" />
            See more
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 border-none bg-background/85 text-[11px] font-bold text-foreground backdrop-blur-sm hover:bg-background"
          >
            <Bookmark className="mr-1.5 h-3 w-3" />
            Save (for later)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 border-none bg-foreground/80 text-[11px] font-bold text-background backdrop-blur-sm hover:bg-foreground"
          >
            <Plus className="mr-1.5 h-3 w-3" />
            Add to Listening Queue
          </Button>
        </div>
      </div>

      <div className="space-y-3 px-6 py-6">
        <h3
          onClick={() => onReadMore(post)}
          className="cursor-pointer font-heading text-2xl font-bold leading-tight text-card-foreground transition-colors hover:text-primary"
        >
          {post.title}
        </h3>
        <p className="line-clamp-3 text-[13px] leading-relaxed text-foreground/80">
          {post.content}
        </p>
        <Button
          variant="link"
          className="h-auto px-0 text-sm font-semibold text-primary"
          onClick={() => onReadMore(post)}
        >
          See more
        </Button>
      </div>

      <div className="flex items-center justify-between border-t border-border/70 px-6 py-4 dark:border-white/8">
        <div className="flex items-center gap-6">
          <button
            onClick={handleLike}
            disabled={reactionPending}
            className={cn(
              "flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-60",
              data.userLiked && "text-primary"
            )}
          >
            <ThumbsUp className={cn("h-4 w-4", data.userLiked && "fill-primary")} />
            <span>{data.likes} Likes</span>
          </button>

          <button
            onClick={handleDislike}
            disabled={reactionPending}
            className={cn(
              "flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-60",
              data.userDisliked && "text-destructive"
            )}
          >
            <ThumbsDown className={cn("h-4 w-4", data.userDisliked && "fill-destructive")} />
            <span>{data.dislikes} Dislikes</span>
          </button>

          <button
            onClick={() => setShowComments((v) => !v)}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{data.commentsCount} Comments</span>
          </button>

          <button className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary">
            <Bookmark className="h-4 w-4" />
            <span>Save</span>
          </button>
        </div>

        <button
          onClick={handleShare}
          className="flex items-center gap-2 text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          <Share2 className="h-4 w-4" />
          <span>Share</span>
        </button>
      </div>

      {showComments && (
        <div className="space-y-3 border-t border-border/70 bg-muted/30 px-6 py-4 dark:border-white/8 dark:bg-white/[0.03]">
          {data.comments.length > 0 && (
            <div className="max-h-48 space-y-3 overflow-y-auto">
              {data.comments.map((c) => (
                <div key={c.id} className="flex gap-2.5">
                  <Avatar className="mt-0.5 h-7 w-7">
                    <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground">
                      {c.author.slice(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-medium text-foreground">{c.author}</span>
                      <span className="text-[10px] text-muted-foreground">
                        {new Date(c.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm leading-snug text-muted-foreground">{c.text}</p>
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
              className="h-9 text-sm"
            />
            <Button
              size="icon"
              variant="ghost"
              onClick={handleComment}
              disabled={!commentText.trim() || commentPending}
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
