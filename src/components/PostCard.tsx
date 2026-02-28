import { Post } from "@/lib/storage";
import { Calendar, User } from "lucide-react";

interface PostCardProps {
  post: Post;
}

export const PostCard = ({ post }: PostCardProps) => {
  const date = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <article className="group rounded-lg border bg-card p-6 shadow-card transition-all hover:shadow-md">
      <h3 className="font-heading text-lg font-semibold leading-tight text-card-foreground group-hover:text-primary transition-colors">
        {post.title}
      </h3>
      <p className="mt-2 line-clamp-3 text-sm text-muted-foreground leading-relaxed">
        {post.content}
      </p>
      <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <User className="h-3 w-3" />
          {post.authorUsername}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {date}
        </span>
      </div>
    </article>
  );
};
