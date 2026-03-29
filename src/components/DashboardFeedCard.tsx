import { useEffect, useMemo, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Post, storage } from "@/lib/storage";
import { cn, createPostShareUrl } from "@/lib/utils";
import { BlogImage } from "@/components/BlogImage";
import { Calendar, Ellipsis, MessageCircle, Pencil, Share2, ThumbsUp, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { interactions, FOLLOW_UPDATED_EVENT, type FollowUpdatedDetail } from "@/lib/interactions";
import { followUser, incrementBlogShare, toggleBlogDislike, toggleBlogLike, unfollowUser } from "@/lib/posts-api";

interface DashboardFeedCardProps {
  post: Post;
  featured?: boolean;
  compact?: boolean;
  canManage?: boolean;
  deleting?: boolean;
  onOpen: (post: Post) => void;
  onEdit?: (post: Post) => void;
  onDelete?: (post: Post) => void;
}

const formatRelativeTime = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.max(1, Math.floor((now.getTime() - date.getTime()) / 1000));

  if (diffInSeconds < 60) return "Just now";
  if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
  if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
  if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)} days ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

export const DashboardFeedCard = ({
  post,
  featured = false,
  compact = false,
  canManage = false,
  deleting = false,
  onOpen,
  onEdit,
  onDelete,
}: DashboardFeedCardProps) => {
  const navigate = useNavigate();
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !post.authorId) return false;
    return user.following.some(f => (typeof f === 'string' ? f : f._id || f.id) === post.authorId);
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

  const profile = useMemo(() => storage.getUserProfile(post.authorUsername), [post.authorUsername]);
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;
  const initials = authorName.slice(0, 2).toUpperCase();
  const tag = post.tags[0] || "Story";
  const timeLabel = formatRelativeTime(post.createdAt);
  const dateLabel = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const likesDisplay = interaction.likes;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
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
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard.");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link.");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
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

  if (compact) {
    return (
      <article className="overflow-hidden rounded-[20px] border border-slate-200 bg-white shadow-[0_20px_60px_rgba(15,23,42,0.08)] dark:border-white/5 dark:bg-[#1d2026] dark:shadow-[0_20px_60px_rgba(0,0,0,0.22)]">
        <div className="flex flex-col md:flex-row">
          <div className="aspect-square w-full overflow-hidden bg-slate-100 dark:bg-[#191c22] md:w-2/5 md:aspect-auto">
            <BlogImage
              src={post.coverImage}
              alt={post.title}
              className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
            />
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="mb-4 flex items-center gap-3">
              <button 
                type="button"
                onClick={() => {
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
                }}
                className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
              >
                <Avatar className="h-8 w-8 border border-slate-200 dark:border-white/10">
                  <AvatarImage src={authorImage} alt={authorName} />
                  <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#32353c] dark:text-[#e1e2eb]">
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <p className="text-xs font-bold text-slate-900 dark:text-[#e1e2eb]">{authorName}</p>
              </button>
              <span className="ml-auto text-[10px] uppercase tracking-[0.28em] text-slate-500 dark:text-[#8e9196]">
                {timeLabel}
              </span>
            </div>

            <h2 className="font-heading text-[1.65rem] font-bold leading-tight text-slate-900 dark:text-[#e1e2eb]">
              {post.title}
            </h2>
            <p className="mt-3 flex-grow text-sm leading-6 text-slate-600 dark:text-[#c4c6cc]">{post.excerpt}</p>

            <div className="mt-5 flex items-center justify-between">
              <div className="flex gap-4 text-slate-500 dark:text-[#c4c6cc]">
                <button
                  type="button"
                  onClick={handleLike}
                  className={cn("transition-colors hover:text-[#4ae183]", interaction.userLiked && "text-[#4ae183]")}
                >
                  <ThumbsUp className={cn("h-4 w-4", interaction.userLiked && "fill-[#4ae183]")} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpen(post);
                  }}
                  className="transition-colors hover:text-[#47d6ff]"
                >
                  <MessageCircle className="h-4 w-4" />
                </button>
              </div>
              <Button
                type="button"
                variant="outline"
                className="rounded-full border-[#4ae183]/20 bg-transparent px-4 text-[11px] font-semibold uppercase tracking-[0.28em] text-[#4ae183] hover:bg-[#4ae183]/10 hover:text-[#6bfe9c]"
                onClick={() => onOpen(post)}
              >
                Read More
              </Button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_22px_70px_rgba(15,23,42,0.08)] dark:border-white/5 dark:bg-[#1d2026] dark:shadow-[0_22px_70px_rgba(0,0,0,0.24)]">
      <div className="flex items-center justify-between p-5">
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => {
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
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-10 w-10 border border-slate-200 dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#32353c] dark:text-[#e1e2eb]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-[#e1e2eb]">{authorName}</p>
              <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.24em] text-slate-500 dark:text-[#8e9196]">
                <Calendar className="h-3 w-3" />
                <span>{featured ? timeLabel : dateLabel}</span>
              </div>
            </div>
          </button>
        </div>

        {canManage ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button type="button" className="rounded-full p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-[#c4c6cc] dark:hover:bg-[#272a31] dark:hover:text-white">
                <Ellipsis className="h-4 w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-40 rounded-xl border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-[#191c22] dark:text-[#e1e2eb]">
              <DropdownMenuItem onClick={() => onEdit?.(post)} className="gap-2 rounded-lg text-xs focus:bg-slate-100 dark:focus:bg-white/10">
                <Pencil className="h-3.5 w-3.5" />
                Edit
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => onDelete?.(post)}
                className="gap-2 rounded-lg text-xs text-red-300 focus:bg-red-500/10 focus:text-red-200"
                disabled={deleting}
              >
                <Trash2 className="h-3.5 w-3.5" />
                {deleting ? "Deleting..." : "Delete"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          !isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-[11px] font-bold uppercase tracking-wider",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )
        )}
      </div>

      <div className="px-5 pb-4">
        <div className="mb-3 inline-flex rounded-full border border-[#4ae183]/20 bg-[#00200b] px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.24em] text-[#6bfe9c]">
          {tag}
        </div>
        <h2 className="font-heading text-[2rem] font-bold leading-tight text-slate-900 dark:text-[#e1e2eb]">{post.title}</h2>
        <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600 dark:text-[#c4c6cc]">{post.excerpt}</p>
      </div>

      <button type="button" className="block aspect-video w-full overflow-hidden bg-slate-100 dark:bg-[#191c22]" onClick={() => onOpen(post)}>
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className={cn(
            "h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]",
            featured ? "aspect-video" : "aspect-[4/3]"
          )}
        />
      </button>

      <div className="flex items-center justify-between border-t border-slate-200 p-5 dark:border-white/5">
        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={handleLike}
            className={cn("group flex items-center gap-2 transition-transform active:scale-95", interaction.userLiked && "text-[#4ae183]")}
          >
            <ThumbsUp className={cn("h-4 w-4 text-slate-500 transition-colors group-hover:text-[#4ae183] dark:text-[#c4c6cc]", interaction.userLiked && "text-[#4ae183] fill-[#4ae183]")} />
            <span className="text-xs">{likesDisplay}</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen(post);
            }}
            className="group flex items-center gap-2 transition-transform active:scale-95"
          >
            <MessageCircle className="h-4 w-4 text-slate-500 transition-colors group-hover:text-[#47d6ff] dark:text-[#c4c6cc]" />
            <span className="text-xs text-slate-500 dark:text-[#c4c6cc]">{post.commentsCount ?? 0}</span>
          </button>
          <button type="button" onClick={handleShare} className="group flex items-center gap-2 transition-transform active:scale-95">
            <Share2 className="h-4 w-4 text-slate-500 transition-colors group-hover:text-[#6bfe9c] dark:text-[#c4c6cc]" />
            <span className="text-xs text-slate-500 dark:text-[#c4c6cc]">{interaction.shares || post.shareCount || 0}</span>
          </button>
        </div>
        <button type="button" onClick={() => onOpen(post)} className="text-xs font-semibold uppercase tracking-[0.28em] text-slate-500 transition-colors hover:text-[#4ae183] dark:text-[#8e9196]">
          Open
        </button>
      </div>
    </article>
  );
};
