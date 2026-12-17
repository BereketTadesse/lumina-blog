import { Link } from "react-router-dom";
import type { Post } from "@/lib/storage";
import { tagPath } from "@/lib/tags-api";
import { cn } from "@/lib/utils";

interface Props {
  post: Post;
  max?: number;
  /** Styles each chip; the default suits a light card. */
  chipClassName?: string;
  className?: string;
  /** Called before navigating, e.g. to close the modal the list is in. */
  onNavigate?: () => void;
}

/**
 * A post's topics as links to their /tag pages. Posts without topics show
 * their category as plain text, since categories have no topic page.
 */
export const TagList = ({ post, max = 5, chipClassName, className, onNavigate }: Props) => {
  const topics = post.topics ?? [];
  const chip = cn("rounded-md bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground", chipClassName);

  if (topics.length === 0) {
    const label = post.category || post.tags[0];
    return label ? (
      <ul className={cn("flex flex-wrap gap-1.5", className)} aria-label="Category">
        <li className={chip}>{label}</li>
      </ul>
    ) : null;
  }

  return (
    <ul className={cn("relative z-10 flex flex-wrap gap-1.5", className)} aria-label="Topics">
      {topics.slice(0, max).map((tag) => (
        <li key={tag}>
          <Link
            to={tagPath(tag)}
            onClick={(e) => {
              e.stopPropagation();
              onNavigate?.();
            }}
            className={cn(chip, "inline-block transition-colors hover:bg-primary hover:text-primary-foreground")}
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
};
