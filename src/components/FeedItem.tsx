import { Post, storage } from "@/lib/storage";
import { interactions, PostInteractions } from "@/lib/interactions";
import { useEffect, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ThumbsUp,
  Bookmark,
  Share2,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { toggleBlogLike } from "@/lib/posts-api";

interface Props {
  post: Post;
  onReadMore: (post: Post) => void;
}

export const FeedItem = ({ post, onReadMore }: Props) => {
  const [data, setData] = useState<PostInteractions>(() =>
    interactions.get(post.id)
  );
  const [bookmarked, setBookmarked] = useState(false);
  const [reactionPending, setReactionPending] = useState(false);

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

  const profile = storage.getUserProfile(post.authorUsername);
  const initials = post.authorUsername.slice(0, 2).toUpperCase();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;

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

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(
        `${window.location.origin} — "${post.title}" by ${post.authorUsername}`
      );
      toast.success("Link copied!");
    } catch {
      toast.error("Could not copy link");
    }
  };

  return (
    <div className="snap-start h-screen w-full relative flex items-end">
      {/* Cover image */}
      <div className="absolute inset-0">
        <img
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover"
          loading="lazy"
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
      </div>

      {/* Content overlay */}
      <div className="relative z-10 w-full px-5 pb-10 sm:px-10 sm:pb-16 max-w-3xl">
        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {post.tags.map((tag) => (
            <Badge
              key={tag}
              className="bg-white/15 text-white border-white/20 backdrop-blur-sm text-xs hover:bg-white/25"
            >
              {tag}
            </Badge>
          ))}
        </div>

        {/* Title */}
        <h2 className="font-heading text-2xl sm:text-4xl font-bold text-white leading-tight mb-3">
          {post.title}
        </h2>

        {/* Excerpt */}
        <p className="text-white/80 text-sm sm:text-base leading-relaxed mb-5 max-w-xl">
          {post.excerpt}
        </p>

        {/* Author */}
        <div className="flex items-center gap-3 mb-6">
          <Avatar className="h-10 w-10 border-2 border-white/30">
            <AvatarImage src={authorImage} alt={authorName} />
            <AvatarFallback className="bg-white/20 text-white text-xs font-semibold">
              {initials}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-white text-sm font-medium">{authorName}</p>
            <p className="text-white/60 text-xs">{date}</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <Button
            onClick={() => onReadMore(post)}
            className="bg-white text-black hover:bg-white/90 rounded-full px-5 gap-2"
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
              "rounded-full text-white/80 hover:text-white hover:bg-white/15 disabled:pointer-events-none disabled:opacity-60",
              data.userLiked && "text-primary bg-white/10"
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
              "rounded-full text-white/80 hover:text-white hover:bg-white/15",
              bookmarked && "text-primary bg-white/10"
            )}
          >
            <Bookmark
              className={cn("h-5 w-5", bookmarked && "fill-primary text-primary")}
            />
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleShare}
            className="rounded-full text-white/80 hover:text-white hover:bg-white/15"
          >
            <Share2 className="h-5 w-5" />
          </Button>
        </div>
      </div>

      {/* Right-side like count indicator */}
      {data.likes > 0 && (
        <div className="absolute right-5 bottom-14 sm:right-10 z-10 flex flex-col items-center gap-1">
          <div className="text-white/70 text-xs font-medium">{data.likes}</div>
          <ThumbsUp className="h-4 w-4 text-white/50" />
        </div>
      )}
    </div>
  );
};
