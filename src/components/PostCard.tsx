import { toPlainExcerpt } from "@/lib/markdown";
import { useEffect, useState } from "react";
import { Post, storage } from "@/lib/storage";
import { useNavigate } from "react-router-dom";
import { useRequireAuth } from "@/hooks/use-require-auth";
import {
  INTERACTIONS_UPDATED_EVENT,
  interactions,
  InteractionsUpdatedDetail,
  PostInteractions,
  FOLLOW_UPDATED_EVENT,
  FollowUpdatedDetail,
} from "@/lib/interactions";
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
import { CommentItem } from "@/components/CommentItem";
import { BlogImage } from "@/components/BlogImage";
import { toast } from "sonner";
import { cn, createPostShareUrl, postPath, profilePath } from "@/lib/utils";
import {
  createBlogComment,
  createBlogCommentReply,
  deleteBlogComment,
  extractCreatedComment,
  fetchCommentsByPost,
  incrementBlogShare,
  toggleBlogDislike,
  toggleBlogLike,
  unfollowUser,
  updateBlogComment,
  followUser,
} from "@/lib/posts-api";

interface PostCardProps {
  post: Post;
  /** Defaults to opening the post's own page. */
  onReadMore?: (post: Post) => void;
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
  const navigate = useNavigate();
  const requireAuth = useRequireAuth();
  const handleReadMore = () =>
    onReadMore ? onReadMore(post) : navigate(postPath(post));
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !post.authorId) return false;
    return user.following.includes(post.authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === post.authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [post.authorId]);
  const [data, setData] = useState<PostInteractions>(() => interactions.get(post.id));
  const [showComments, setShowComments] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [reactionPending, setReactionPending] = useState(false);
  const [commentPending, setCommentPending] = useState(false);
  const [commentActionId, setCommentActionId] = useState<string | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);

  useEffect(() => {
    setData(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userLiked, post.userDisliked]);

  useEffect(() => {
    const sync = (event: Event) => {
      const detail = (event as CustomEvent<InteractionsUpdatedDetail>).detail;
      if (detail?.postId && detail.postId !== post.id) {
        return;
      }

      setData(interactions.get(post.id));
    };

    window.addEventListener(INTERACTIONS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, sync);
  }, [post.id]);

  useEffect(() => {
    if (!showComments || commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);

        if (cancelled) return;

        const nextData = interactions.syncCounts(post.id, {
          commentsCount: interactions.get(post.id).commentsCount,
          comments,
        });

        setData(nextData);
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.id, showComments]);

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!requireAuth("like this post")) return;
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

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!requireAuth("react to this post")) return;
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setData(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setData(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setData(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      // Share counts are recorded for signed-in readers only.
      if (!storage.getIsLoggedIn()) return;
      const optimistic = interactions.incrementShares(post.id);
      setData(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setData(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!requireAuth(`follow ${authorName}`)) return;
    if (followPending || !post.authorId) return;

    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(post.authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(post.authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (!requireAuth("join the conversation")) return;
    if (commentPending) return;

    const user = storage.getUser();
    const profile = user?.username ? storage.getUserProfile(user.username) : null;
    const author = profile?.fullName || user?.username || "Anonymous";
    const authorUsername = user?.username;
    const nextComment = commentText.trim();

    try {
      setCommentPending(true);
      const response = await createBlogComment(post.id, nextComment);
      const createdComment = extractCreatedComment(response);
      setData(interactions.addComment(post.id, author, nextComment, authorUsername, undefined, user?.id, createdComment?.id));
      setCommentText("");
      toast.success("Comment posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post comment.");
    } finally {
      setCommentPending(false);
    }
  };

  const handleCommentReply = async (parentCommentId: string, text: string) => {
    if (!text.trim()) return;
    if (!requireAuth("reply to comments")) return;
    if (commentPending) return;

    const user = storage.getUser();
    const profile = user?.username ? storage.getUserProfile(user.username) : null;
    const author = profile?.fullName || user?.username || "Anonymous";
    const authorUsername = user?.username;
    const nextReply = text.trim();

    try {
      setCommentPending(true);
      setCommentActionId(parentCommentId);
      const response = await createBlogCommentReply(post.id, parentCommentId, nextReply);
      const createdReply = extractCreatedComment(response);
      setData(interactions.addComment(post.id, author, nextReply, authorUsername, parentCommentId, user?.id, createdReply?.id));
      toast.success("Reply posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post reply.");
    } finally {
      setCommentPending(false);
      setCommentActionId(null);
    }
  };

  const handleCommentSave = async (commentId: string, text: string) => {
    const previous = interactions.get(post.id);

    try {
      setCommentActionId(commentId);
      setData(interactions.updateComment(post.id, commentId, text));
      await updateBlogComment(commentId, text);
      toast.success("Comment updated.");
    } catch (error) {
      interactions.set(post.id, previous);
      setData(previous);
      const message = error instanceof Error ? error.message : "Failed to update comment.";
      console.error("Failed to update comment", { commentId, postId: post.id, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  const handleCommentDelete = async (commentId: string) => {
    const previous = interactions.get(post.id);

    try {
      setCommentActionId(commentId);
      setData(interactions.deleteComment(post.id, commentId));
      await deleteBlogComment(commentId);
      toast.success("Comment deleted.");
    } catch (error) {
      interactions.set(post.id, previous);
      setData(previous);
      const message = error instanceof Error ? error.message : "Failed to delete comment.";
      console.error("Failed to delete comment", { commentId, postId: post.id, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  const initials = post.authorUsername.slice(0, 2).toUpperCase();
  const profile = storage.getUserProfile(post.authorUsername);
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;
  const currentUser = storage.getUser();
  const currentUsername = currentUser?.username;
  const currentUserId = currentUser?.id;
  const currentUserProfile = currentUsername ? storage.getUserProfile(currentUsername) : null;
  const currentDisplayName = currentUserProfile?.fullName || currentUsername || "Anonymous";
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();
  const currentAvatar = currentUserProfile?.profileImage || undefined;

  return (
    <article className="group overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-shadow hover:shadow-md">
      <div className="flex items-center gap-3 px-5 pb-4 pt-5 sm:px-6">
        <button 
          type="button"
          onClick={() => {
            if (!post.authorId?.trim()) return;
            navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
              state: {
                author: {
                  id: post.authorId,
                  username: post.authorUsername,
                  fullName: authorName,
                  profileImage: authorImage,
                },
              },
            });
          }}
          className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
        >
          <Avatar className="h-9 w-9">
            <AvatarImage src={authorImage} alt={authorName} />
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.95rem] font-semibold text-card-foreground">{authorName}</p>
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Calendar className="h-3 w-3" />
              {date}
            </p>
          </div>
        </button>
        
        {!isOwnPost && !canManage && (
          <Button
            type="button"
            size="sm"
            variant={isFollowing ? "outline" : "ghost"}
            onClick={handleFollow}
            disabled={followPending}
            className={cn(
               "h-8 rounded-full text-xs font-bold text-primary hover:bg-primary/10 hover:text-primary",
               isFollowing && "border-primary/20 bg-primary/5"
            )}
          >
            {isFollowing ? "Following" : "Follow"}
          </Button>
        )}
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
          <span className="rounded-md bg-card/95 px-2.5 py-1 text-xs font-semibold text-foreground shadow-sm backdrop-blur">
            #{post.tags?.[0] || "Programming"}
          </span>
        </div>
        <BlogImage
          src={post.coverImage}
          alt="Post cover"
          className="h-auto max-h-[400px] w-full object-cover"
          onClick={handleReadMore}
        />
        <div className="absolute bottom-5 left-5 flex flex-wrap gap-2">
          <Button
            size="sm"
            onClick={handleReadMore}
            className="h-8 rounded-md border-none bg-primary px-3 text-xs font-semibold text-primary-foreground hover:bg-primary/90"
          >
            <BookOpen className="mr-1.5 h-3 w-3" />
            See more
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 rounded-md border-none bg-card/95 px-3 text-xs font-semibold text-foreground backdrop-blur-sm hover:bg-card"
          >
            <Bookmark className="mr-1.5 h-3 w-3" />
            Save for later
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 rounded-md border-none bg-ink/85 px-3 text-xs font-semibold text-white backdrop-blur-sm hover:bg-ink"
          >
            <Plus className="mr-1.5 h-3 w-3" />
            Listen later
          </Button>
        </div>
      </div>

      <div className="space-y-3 px-5 py-6 sm:px-6">
        <h3
          onClick={handleReadMore}
          className="cursor-pointer font-heading text-2xl font-bold leading-tight tracking-tight text-card-foreground text-balance hover:underline hover:decoration-primary hover:decoration-2 hover:underline-offset-4"
        >
          {post.title}
        </h3>
        <p className="line-clamp-3 font-serif text-base leading-relaxed text-foreground/80">
          {toPlainExcerpt(post.content, 400)}
        </p>
        <Button
          variant="link"
          className="h-auto px-0 text-sm font-semibold text-primary"
          onClick={handleReadMore}
        >
          Read the full post
        </Button>
      </div>

      <div className="flex items-center justify-between border-t border-border px-5 py-3.5 sm:px-6">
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
          <span>{data.shares || 0} Shares</span>
        </button>
      </div>

      {showComments && (
        <div className="space-y-3 border-t border-border bg-secondary/50 px-5 py-4 sm:px-6">
          {data.comments.length > 0 && (
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {data.comments.map((c) => (
                <CommentItem
                  key={c.id}
                  comment={c}
                  currentUsername={currentUsername}
                  currentUserId={currentUserId}
                  activeCommentId={commentActionId}
                  replyPending={commentPending}
                  onReply={handleCommentReply}
                  onSave={handleCommentSave}
                  onDelete={handleCommentDelete}
                />
              ))}
            </div>
          )}

          {commentsLoading && (
            <p className="text-sm text-muted-foreground">Loading comments...</p>
          )}

          <div className="rounded-xl border border-border bg-card p-2">
            <div className="flex items-center gap-2">
              <Avatar className="h-9 w-9 border border-border/60">
                <AvatarImage src={currentAvatar} alt={currentDisplayName} />
                <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
                  {currentInitials}
                </AvatarFallback>
              </Avatar>
              <Input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleComment()}
                placeholder="Reply with something thoughtful..."
                disabled={commentPending}
                className="h-10 rounded-full border-none bg-muted/60 text-sm shadow-none focus-visible:ring-1"
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={handleComment}
                disabled={!commentText.trim() || commentPending}
                className="h-9 w-9 shrink-0 rounded-full bg-primary/10 text-primary hover:bg-primary/15 hover:text-primary"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
};
