import { useEffect, useState } from "react";
import { Post, storage } from "@/lib/storage";
import { INTERACTIONS_UPDATED_EVENT, interactions, PostInteractions } from "@/lib/interactions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BlogImage } from "@/components/BlogImage";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ThumbsUp,
  Bookmark,
  Share2,
  ArrowRight,
  MessageCircle,
} from "lucide-react";
import { toast } from "sonner";
import { cn, createPostShareUrl } from "@/lib/utils";
import { fetchCommentsByPost, toggleBlogLike, incrementBlogShare } from "@/lib/posts-api";
import { useNavigate } from "react-router-dom";

interface Props {
  post: Post;
  onReadMore: (post: Post) => void;
}

export const FeedItem = ({ post, onReadMore }: Props) => {
  const navigate = useNavigate();
  const [data, setData] = useState<PostInteractions>(() => interactions.get(post.id));
  const [bookmarked, setBookmarked] = useState(false);
  const [reactionPending, setReactionPending] = useState(false);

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
    const sync = () => {
      setData(interactions.get(post.id));
    };

    window.addEventListener(INTERACTIONS_UPDATED_EVENT, sync);
    void fetchCommentsByPost(post.id).then(sync).catch(() => undefined);

    return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, sync);
  }, [post.id]);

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
          postsCount: undefined,
        },
      },
    });
  };

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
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

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied!");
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

  return (
    <div className="relative flex h-screen w-full snap-start items-end">
      <div className="absolute inset-0">
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      </div>

      <div className="relative z-10 w-full max-w-3xl px-5 pb-10 sm:px-10 sm:pb-16">
        <div className="mb-3 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <Badge
              key={tag}
              className="border-white/20 bg-white/15 text-xs text-white backdrop-blur-sm hover:bg-white/25"
            >
              {tag}
            </Badge>
          ))}
        </div>

        <h2 className="mb-3 font-heading text-2xl font-bold leading-tight text-white sm:text-4xl">
          {post.title}
        </h2>

        <p className="mb-5 max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
          {post.excerpt}
        </p>

        <button
          type="button"
          onClick={handleAuthorProfile}
          className="mb-6 flex items-center gap-3 text-left transition-opacity hover:opacity-85"
        >
          <Avatar className="h-10 w-10 border-2 border-white/30">
            <AvatarImage src={authorImage} alt={authorName} />
            <AvatarFallback className="bg-white/20 text-xs font-semibold text-white">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium text-white">{authorName}</p>
            <p className="text-xs text-white/60">{date}</p>
          </div>
        </button>

        <div className="flex items-center gap-2">
          <Button
            onClick={() => onReadMore(post)}
            className="gap-2 rounded-full bg-white px-5 text-black hover:bg-white/90"
          >
            Read More
            <ArrowRight className="h-4 w-4" />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleLike}
            disabled={reactionPending}
            className={cn(
              "rounded-full text-white/80 hover:bg-white/15 hover:text-white disabled:pointer-events-none disabled:opacity-60",
              data.userLiked && "bg-white/10 text-primary"
            )}
          >
            <ThumbsUp
              className={cn("h-5 w-5", data.userLiked && "fill-primary text-primary")}
            />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={() => setBookmarked(!bookmarked)}
            className={cn(
              "rounded-full text-white/80 hover:bg-white/15 hover:text-white",
              bookmarked && "bg-white/10 text-primary"
            )}
          >
            <Bookmark
              className={cn("h-5 w-5", bookmarked && "fill-primary text-primary")}
            />
          </Button>

          <div className="flex flex-col items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleShare}
              className="rounded-full text-white/80 hover:bg-white/15 hover:text-white"
            >
              <Share2 className="h-5 w-5" />
            </Button>
            <span className="text-[10px] font-bold text-white/70">{data.shares || 0}</span>
          </div>
        </div>
      </div>

      {(data.likes > 0 || data.commentsCount > 0) && (
        <div className="absolute bottom-14 right-5 z-10 flex flex-col items-end gap-2 sm:right-10">
          <div className="flex items-center gap-2 text-xs font-medium text-white/70">
            <span>{data.likes}</span>
            <ThumbsUp className="h-4 w-4 text-white/50" />
          </div>
          <div className="flex items-center gap-2 text-xs font-medium text-white/70">
            <span>{data.commentsCount}</span>
            <MessageCircle className="h-4 w-4 text-white/50" />
          </div>
        </div>
      )}
    </div>
  );
};
