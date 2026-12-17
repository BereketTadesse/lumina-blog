import { TagList } from "@/components/TagList";
import { useEffect, useRef, useState } from "react";
import { Post, storage } from "@/lib/storage";
import { useNavigate } from "react-router-dom";
import { useRequireAuth } from "@/hooks/use-require-auth";
import {
  INTERACTIONS_UPDATED_EVENT,
  interactions,
  InteractionsUpdatedDetail,
  PostInteractions,
  FOLLOW_UPDATED_EVENT,
  type FollowUpdatedDetail,
} from "@/lib/interactions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BlogImage } from "@/components/BlogImage";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CommentItem } from "@/components/CommentItem";
import {
  Calendar,
  Clock3,
  ThumbsUp,
  ThumbsDown,
  MessageCircle,
  Share2,
  Send,
  Eye,
} from "lucide-react";
import { toast } from "sonner";
import { cn, createPostShareUrl, profilePath } from "@/lib/utils";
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
  usePostViews,
} from "@/lib/posts-api";
import { SaveButton } from "@/components/SaveButton";
import { MarkdownContent } from "@/components/MarkdownContent";
import { MoreFromAuthor } from "@/components/MoreFromAuthor";
import { readingMinutes } from "@/lib/markdown";

interface Props {
  post: Post | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ReadMoreModal = ({ post: postProp, open, onOpenChange }: Props) => {
  const navigate = useNavigate();
  // Leaving for /signin unmounts the page that owns this modal, so it closes itself.
  const requireAuth = useRequireAuth();
  // "More from this author" swaps the post shown without involving the parent.
  const [override, setOverride] = useState<Post | null>(null);
  useEffect(() => setOverride(null), [postProp?.id, open]);
  const post = override ?? postProp;
  // Opening the post counts one view; the response carries the new total.
  const { data: liveViews } = usePostViews(post?.slug, open);
  const views = liveViews ?? post?.views ?? 0;

  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null);
  const articleRef = useRef<HTMLDivElement | null>(null);
  const progress = useReadingProgress(scrollEl, articleRef);
  const user = storage.getUser();
  const isOwnPost = user?.username === post?.authorUsername;
  const resolveFollowingState = () => {
    const currentUser = storage.getUser();
    if (!currentUser?.following || !post?.authorId) return false;
    return currentUser.following.includes(post.authorId);
  };
  const [isFollowing, setIsFollowing] = useState(() => {
    return resolveFollowingState();
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    setIsFollowing(resolveFollowingState());
  }, [open, post?.authorId]);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === post?.authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [post?.authorId]);
  const [data, setData] = useState<PostInteractions | null>(null);
  const [commentText, setCommentText] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [reactionPending, setReactionPending] = useState(false);
  const [commentPending, setCommentPending] = useState(false);
  const [commentActionId, setCommentActionId] = useState<string | null>(null);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const commentInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!post) {
      setData(null);
      setCommentsLoaded(false);
      return;
    }

    setCommentsLoaded(false);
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
    setCommentText("");
    setShowComments(false);
  }, [post]);

  useEffect(() => {
    if (!post || !open || commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);

        if (cancelled) return;

        const nextData = interactions.syncCounts(post.id, {
          likes: post.likesCount,
          dislikes: post.dislikesCount,
          shares: post.shareCount,
          userLiked: post.userLiked,
          userDisliked: post.userDisliked,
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
  }, [commentsLoaded, open, post]);

  useEffect(() => {
    if (!post) return;

    const sync = (event: Event) => {
      const detail = (event as CustomEvent<InteractionsUpdatedDetail>).detail;
      if (detail?.postId && detail.postId !== post.id) {
        return;
      }

      setData(interactions.get(post.id));
    };

    window.addEventListener(INTERACTIONS_UPDATED_EVENT, sync);
    return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, sync);
  }, [post]);

  const currentData = post ? data ?? interactions.get(post.id) : null;

  if (!post || !currentData) return null;

  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const authorUsername = (post.authorUsername || "").trim();
  const profile = storage.getUserProfile(authorUsername);
  const initials = authorUsername.slice(0, 2).toUpperCase();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = (post.authorFullName || profile?.fullName || authorUsername || "Anonymous").trim();
  const readMinutes = readingMinutes(post.content);

  const goToAuthor = () => {
    onOpenChange(false);
    if (!post.authorId?.trim()) return;
    navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
      state: {
        author: {
          id: post.authorId,
          username: authorUsername,
          fullName: authorName,
          profileImage: authorImage,
        },
      },
    });
  };

  const handleLike = async () => {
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

  const handleDislike = async () => {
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

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied!");
      // Share counts are recorded for signed-in readers only.
      if (!storage.getIsLoggedIn()) return;
      setData(interactions.incrementShares(post.id));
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

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (!requireAuth("join the conversation")) return;
    if (commentPending) return;

    const user = storage.getUser();
    const userProfile = user?.username ? storage.getUserProfile(user.username.trim()) : null;
    const nextComment = commentText.trim();

    try {
      setShowComments(true);
      setCommentPending(true);
      const response = await createBlogComment(post.id, nextComment);
      const createdComment = extractCreatedComment(response);
      setData(
        interactions.addComment(
          post.id,
          userProfile?.fullName || user?.username || "Anonymous",
          nextComment,
          user?.username,
          undefined,
          user?.id,
          createdComment?.id
        )
      );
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
    const userProfile = user?.username ? storage.getUserProfile(user.username.trim()) : null;
    const nextReply = text.trim();

    try {
      setCommentPending(true);
      setCommentActionId(parentCommentId);
      const response = await createBlogCommentReply(post.id, parentCommentId, nextReply);
      const createdReply = extractCreatedComment(response);
      setData(
        interactions.addComment(
          post.id,
          userProfile?.fullName || user?.username || "Anonymous",
          nextReply,
          user?.username,
          parentCommentId,
          user?.id,
          createdReply?.id
        )
      );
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

  const handleFollow = async () => {
    if (!requireAuth(`follow ${authorName}`)) return;
    if (followPending || !post?.authorId) return;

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

  const focusCommentInput = () => {
    setShowComments(true);
    requestAnimationFrame(() => {
      commentInputRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      commentInputRef.current?.focus();
    });
  };

  const currentUsername = storage.getUser()?.username;
  const currentUserId = storage.getUser()?.id;
  const currentUserProfile = currentUsername ? storage.getUserProfile(currentUsername.trim()) : null;
  const currentDisplayName = (currentUserProfile?.fullName || currentUsername || "Anonymous").trim();
  const currentAvatar = currentUserProfile?.profileImage || undefined;
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        key={post.id}
        ref={setScrollEl}
        className="max-h-[95vh] overflow-y-auto p-0 sm:max-w-4xl"
      >
        <div
          role="progressbar"
          aria-label="Reading progress"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(progress * 100)}
          className="pointer-events-none sticky top-0 z-30 -mb-4 h-1 w-full"
        >
          <div
            className="h-full origin-left bg-primary transition-transform duration-150 ease-out"
            style={{ transform: `scaleX(${progress})` }}
          />
        </div>
        {post.coverImage && (
          <div className="relative flex max-h-[70vh] min-h-[260px] w-full items-center justify-center overflow-hidden rounded-t-lg bg-muted sm:min-h-[360px]">
            <BlogImage
              src={post.coverImage}
              alt={post.title}
              className="max-h-[70vh] w-full object-contain"
              fallbackClassName="max-h-[70vh] w-full min-h-[260px] object-contain sm:min-h-[360px]"
            />
          </div>
        )}
        <div className="space-y-6 px-6 pb-8 pt-5 sm:px-8">
          <DialogHeader>
            <TagList post={post} className="mb-3" onNavigate={() => onOpenChange(false)} />
            <DialogTitle className="font-heading text-2xl leading-tight">
              {post.title}
            </DialogTitle>
          </DialogHeader>

          <div className="flex items-center justify-between">
            <button 
              type="button"
              onClick={goToAuthor}
              className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
            >
              <Avatar className="h-10 w-10">
                <AvatarImage src={authorImage} alt={authorName} />
                <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{authorName}</p>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Calendar className="h-3 w-3" />
                  {date}
                  <span aria-hidden>·</span>
                  <Clock3 className="h-3 w-3" />
                  {readMinutes} min read
                  <span aria-hidden>·</span>
                  <Eye className="h-3 w-3" aria-hidden="true" />
                  {views.toLocaleString()} {views === 1 ? "view" : "views"}
                </p>
              </div>
            </button>
            
            {!isOwnPost && (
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
          </div>

          <div ref={articleRef}>
            <MarkdownContent content={post.content} className="text-foreground/90" />
          </div>

          <div className="flex flex-wrap items-center gap-4 border-b border-t py-2 text-sm font-medium text-muted-foreground">
            <button
              type="button"
              onClick={handleLike}
              disabled={reactionPending}
              className={cn(
                "flex items-center gap-1.5 transition-colors hover:text-primary disabled:pointer-events-none disabled:opacity-50",
                currentData.userLiked && "font-semibold text-primary"
              )}
            >
              <ThumbsUp
                className={cn(
                  "h-4 w-4",
                  (currentData.likes > 0 || currentData.userLiked) && "fill-primary text-primary"
                )}
              />
              <span className="text-xs whitespace-nowrap">
                {currentData.likes > 0 ? `${currentData.likes} Likes` : "Likes"}
              </span>
            </button>
            <button
              type="button"
              onClick={handleDislike}
              disabled={reactionPending}
              className={cn(
                "flex items-center gap-1.5 transition-colors hover:text-destructive disabled:pointer-events-none disabled:opacity-50",
                currentData.userDisliked && "font-semibold text-destructive"
              )}
            >
              <ThumbsDown
                className={cn(
                  "h-4 w-4",
                  (currentData.dislikes > 0 || currentData.userDisliked) && "fill-destructive text-destructive"
                )}
              />
              <span className="text-xs whitespace-nowrap">
                {currentData.dislikes > 0 ? `${currentData.dislikes} Dislikes` : "Dislikes"}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (showComments) {
                  setShowComments(false);
                  return;
                }

                focusCommentInput();
              }}
              className="flex items-center gap-1.5 transition-colors hover:text-primary"
            >
              <MessageCircle
                className={cn("h-4 w-4", (showComments || currentData.commentsCount > 0) && "text-primary")}
              />
              <span className="text-xs whitespace-nowrap">
                {currentData.commentsCount > 0 ? `${currentData.commentsCount} Comments` : "Comments"}
              </span>
            </button>
            <div className="ml-auto flex gap-1">
              <SaveButton postId={post.id} />
              <button
                type="button"
                onClick={handleShare}
                className="flex items-center gap-1.5 transition-colors hover:text-primary"
              >
                <Share2 className={cn("h-4 w-4", currentData.shares > 0 && "text-primary")} />
                <span className="text-xs whitespace-nowrap">
                  {currentData.shares > 0 ? `${currentData.shares} Shares` : "Shares"}
                </span>
              </button>
            </div>
          </div>

          {showComments && (
            <div className="space-y-4 rounded-[28px] border border-border/70 bg-muted/20 p-4">
              <div className="rounded-[24px] border border-border/70 bg-background/95 p-2 shadow-sm">
                <div className="flex items-center gap-2">
                  <Avatar className="h-9 w-9 border border-border/60">
                    <AvatarImage src={currentAvatar} alt={currentDisplayName} />
                    <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
                      {currentInitials}
                    </AvatarFallback>
                  </Avatar>
                  <Input
                    ref={commentInputRef}
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleComment()}
                    placeholder="Join the conversation..."
                    disabled={commentPending}
                    className="h-10 rounded-full border-none bg-muted/60 text-sm shadow-none focus-visible:ring-1"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between px-1">
                  <p className="text-[11px] text-muted-foreground">
                    Write your comment here, then click Send to post it.
                  </p>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={handleComment}
                    disabled={!commentText.trim() || commentPending}
                    className="h-9 w-9 shrink-0 rounded-full bg-primary/10 text-primary hover:bg-primary/15"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              {commentsLoading && (
                <p className="text-sm text-muted-foreground">Loading comments...</p>
              )}

              {currentData.comments.length > 0 ? (
                <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
                  {currentData.comments.map((c) => (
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
              ) : (
                !commentsLoading && (
                  <p className="text-sm text-muted-foreground">
                    No comments yet. Be the first to add one.
                  </p>
                )
              )}
            </div>
          )}

          <MoreFromAuthor
            authorId={post.authorId}
            authorName={authorName}
            excludePostId={post.id}
            onSelect={setOverride}
            onSeeAll={goToAuthor}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

/** 0..1: how much of the article has scrolled past the bottom of the scroll container. */
function useReadingProgress(
  container: HTMLElement | null,
  articleRef: React.RefObject<HTMLElement>,
) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!container) return;
    let frame = 0;

    const measure = () => {
      frame = 0;
      const article = articleRef.current;
      const viewport = container.clientHeight;
      let end = container.scrollHeight;
      if (article) {
        const top = container.getBoundingClientRect().top;
        end = article.getBoundingClientRect().bottom - top + container.scrollTop;
      }
      const max = end - viewport;
      setProgress(max <= 0 ? 1 : Math.min(1, Math.max(0, container.scrollTop / max)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };

    measure();
    container.addEventListener("scroll", schedule, { passive: true });
    // Images in the post load late and change its height.
    const observer = new ResizeObserver(schedule);
    observer.observe(container);
    if (articleRef.current) observer.observe(articleRef.current);

    return () => {
      container.removeEventListener("scroll", schedule);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [container, articleRef]);

  return progress;
}
