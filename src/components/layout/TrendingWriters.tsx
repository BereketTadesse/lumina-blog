import { profilePath } from "@/lib/utils";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ApiError } from "@/lib/api/client";
import {
  followUser,
  patchTrendingWriterFollow,
  unfollowUser,
  useTrendingWriters,
  type TrendingPeriod,
  type TrendingWriter,
} from "@/lib/posts-api";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** Period numbers only: likes and shares received, posts published. */
const writerStats = (w: TrendingWriter, phrase: string) => {
  if (!w.trending) return "";
  const parts: string[] = [];
  if (w.trending.likes > 0) parts.push(plural(w.trending.likes, "like"));
  if (w.trending.shares > 0) parts.push(plural(w.trending.shares, "share"));
  if (w.trending.posts > 0) parts.push(plural(w.trending.posts, "post"));
  return parts.length ? `${parts.join(", ")} ${phrase}` : "";
};

const avatarUrl = (pic?: string) => {
  const url = pic?.trim() || "";
  if (url.startsWith("//")) return `https:${url}`;
  return url.startsWith("http") ? url : "";
};

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "?";

interface TrendingWritersProps {
  period: TrendingPeriod;
  phrase: string;
  emptyText: string;
  onShowAllTime?: () => void;
  limit?: number;
}

export const TrendingWriters = ({ period, phrase, emptyText, onShowAllTime, limit = 5 }: TrendingWritersProps) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const location = useLocation();
  const { data, isLoading, isError, refetch } = useTrendingWriters(period, limit);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const trending = data?.trending ?? [];
  const suggested = data?.suggested ?? [];

  const toggleFollow = async (writer: TrendingWriter) => {
    const userId = writer.user._id || writer.user.id;
    const name = writer.user.profileDetail.fullName?.trim() || writer.user.username;

    // Visitor, or a login the backend no longer accepts: send them to sign in.
    if (writer.isFollowing === null) {
      navigate("/signin", { state: { from: location.pathname } });
      return;
    }

    const next = !writer.isFollowing;
    setPendingId(userId);
    patchTrendingWriterFollow(queryClient, userId, next);
    try {
      await (next ? followUser(userId) : unfollowUser(userId));
      toast.success(next ? `You're following ${name}.` : `You unfollowed ${name}.`);
    } catch (error) {
      // 409: already in the state we asked for, which is what the user wanted.
      if (!(error instanceof ApiError && error.status === 409)) {
        patchTrendingWriterFollow(queryClient, userId, !next);
        toast.error(next ? `Couldn't follow ${name}. Try again.` : `Couldn't unfollow ${name}. Try again.`);
      }
    } finally {
      setPendingId(null);
      queryClient.invalidateQueries({ queryKey: ["blogs"] });
    }
  };

  const renderRow = (writer: TrendingWriter) => {
    const userId = writer.user._id || writer.user.id;
    const name = writer.user.profileDetail.fullName?.trim() || writer.user.username;
    const isTrending = writer.trending != null;
    const stats = writerStats(writer, phrase);
    const bio = writer.user.profileDetail.bio?.trim();
    return (
      <li key={userId} className="relative -mx-2 flex items-start gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-secondary/70">
        <Avatar className="h-10 w-10 shrink-0">
          <AvatarImage src={avatarUrl(writer.user.profileDetail.profilePic) || undefined} alt="" className="object-cover" />
          <AvatarFallback className="bg-accent text-xs font-bold text-accent-foreground">{initialsOf(name)}</AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          {/* The name's link covers the whole row; the Follow button sits above it. */}
          <Link
            to={profilePath({ id: userId, username: writer.user.username })}
            className="block truncate text-sm font-semibold leading-snug after:absolute after:inset-0 after:rounded-lg"
          >
            {name}
          </Link>
          <p className="truncate text-xs text-muted-foreground">@{writer.user.username}</p>
          {isTrending
            ? stats && <p className="mt-0.5 text-xs font-medium text-primary">{stats}</p>
            : (
              <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                {bio || plural(writer.user.followersCount, "follower")}
              </p>
            )}
        </div>

        {!writer.isSelf && (
          <Button
            type="button"
            size="sm"
            variant={writer.isFollowing ? "outline" : "default"}
            disabled={pendingId === userId}
            onClick={() => toggleFollow(writer)}
            aria-label={`${writer.isFollowing ? "Unfollow" : "Follow"} ${name}`}
            className="relative z-10 h-8 shrink-0 px-3 text-xs"
          >
            {writer.isFollowing ? "Following" : "Follow"}
          </Button>
        )}
      </li>
    );
  };

  // With no one trending in this period, the list is all suggestions: say so.
  const heading = !isLoading && trending.length === 0 && suggested.length > 0 ? "Writers to follow" : "Writers";

  return (
    <div>
      <h3 className="mb-1 text-sm font-semibold text-muted-foreground">{heading}</h3>
      {isLoading && (
        <ol>
          {Array.from({ length: Math.min(limit, 3) }).map((_, i) => (
            <li key={i} className="flex items-center gap-3 py-2.5">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ol>
      )}

      {trending.length > 0 && <ol>{trending.map(renderRow)}</ol>}

      {/* Only when there's nothing at all: with suggestions, "Writers to follow" says enough. */}
      {!isLoading && !isError && trending.length === 0 && suggested.length === 0 && (
        <div className="pb-1 pt-2 text-sm text-muted-foreground">
          <p>{emptyText}</p>
          {onShowAllTime && (
            <button type="button" onClick={onShowAllTime} className="mt-1 font-semibold text-primary hover:underline">
              Show all time
            </button>
          )}
        </div>
      )}

      {suggested.length > 0 && trending.length > 0 && (
        <h4 className="mt-4 text-xs font-semibold text-muted-foreground">More writers to follow</h4>
      )}
      {suggested.length > 0 && <ul className="mt-1">{suggested.map(renderRow)}</ul>}

      {!isLoading && isError && (
        <div className="py-3 text-sm text-muted-foreground">
          <p>Trending writers didn't load.</p>
          <button type="button" onClick={() => refetch()} className="mt-1 font-semibold text-primary hover:underline">
            Try again
          </button>
        </div>
      )}
    </div>
  );
};
