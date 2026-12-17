import { TagList } from "@/components/TagList";
import { useNavigate } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { BlogImage } from "@/components/BlogImage";
import { SaveButton } from "@/components/SaveButton";
import { storage, Post } from "@/lib/storage";
import { cn, profilePath } from "@/lib/utils";

export const readingMinutes = (post: Post) =>
  Math.max(1, Math.ceil((post.content || "").split(/\s+/).filter(Boolean).length / 200));

export const formatPostDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

interface PostTileProps {
  post: Post;
  onOpen: (post: Post) => void;
  /** A featured tile spans two columns and shows a larger cover and title. */
  featured?: boolean;
  /** Buttons shown under the post (e.g. Edit / Delete for its author). They sit above the card's click area. */
  actions?: React.ReactNode;
}

/** A compact post preview used on the landing and Explore pages. */
export const PostTile = ({ post, onOpen, featured = false, actions }: PostTileProps) => {
  const navigate = useNavigate();
  const profile = storage.getUserProfile(post.authorUsername);
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorName = post.authorFullName || profile?.fullName || post.authorUsername;
  const initials = (authorName || "?").slice(0, 2).toUpperCase();

  const openAuthor = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!post.authorId?.trim()) return;
    navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
      state: {
        author: { id: post.authorId, username: post.authorUsername, fullName: authorName, profileImage: authorImage },
      },
    });
  };

  return (
    <article
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card transition-shadow hover:shadow-lg",
        featured && "md:col-span-2 md:flex-row",
      )}
    >
      {post.coverImage && (
        <div
          className={cn(
            "overflow-hidden bg-muted",
            featured ? "aspect-[16/9] md:aspect-auto md:w-[55%]" : "aspect-[16/9]",
          )}
        >
          <BlogImage src={post.coverImage} alt="" className="h-full w-full object-cover" />
        </div>
      )}
      <div className={cn("flex flex-1 flex-col gap-3 p-5", featured && "md:p-7")}>
        <TagList post={post} max={3} />
        <h3
          className={cn(
            "font-heading font-bold leading-snug text-card-foreground text-balance",
            featured ? "text-2xl md:text-[1.75rem]" : "text-lg",
          )}
        >
          {/* The title link covers the whole tile so the card is one click target. */}
          <button
            type="button"
            onClick={() => onOpen(post)}
            className="text-left after:absolute after:inset-0 after:content-[''] focus-visible:outline-none group-hover:underline group-hover:decoration-primary group-hover:decoration-2 group-hover:underline-offset-4 [&:focus-visible]:after:rounded-xl [&:focus-visible]:after:ring-2 [&:focus-visible]:after:ring-ring"
          >
            {post.title}
          </button>
        </h3>
        {post.excerpt && (
          <p className={cn("font-serif text-[0.975rem] leading-relaxed text-muted-foreground", featured ? "line-clamp-4" : "line-clamp-2")}>
            {post.excerpt}
          </p>
        )}
        <div className="mt-auto flex items-center gap-2.5 pt-2 text-sm">
          <button
            type="button"
            onClick={openAuthor}
            className="relative z-10 flex min-w-0 items-center gap-2 rounded-md font-medium text-foreground hover:text-primary"
          >
            <Avatar className="h-7 w-7">
              <AvatarImage src={authorImage} alt="" />
              <AvatarFallback className="bg-secondary text-[10px] font-semibold text-foreground">{initials}</AvatarFallback>
            </Avatar>
            <span className="truncate">{authorName}</span>
          </button>
          <span className="ml-auto shrink-0 text-right text-muted-foreground">
            {formatPostDate(post.createdAt)}, {readingMinutes(post)} min read
            {(post.views ?? 0) > 0 && (
              <span className="block text-xs">
                {post.views!.toLocaleString()} {post.views === 1 ? "view" : "views"}
              </span>
            )}
          </span>
          {/* Above the card-wide click area, like the author button. */}
          <SaveButton postId={post.id} className="relative z-10 -mr-1.5 shrink-0" />
        </div>
        {actions && <div className="relative z-10 flex flex-wrap gap-2 border-t border-border pt-3">{actions}</div>}
      </div>
    </article>
  );
};
