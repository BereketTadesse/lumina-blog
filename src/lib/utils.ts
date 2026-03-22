import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Post } from "@/lib/storage";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function createPostSlug(post: Pick<Post, "id" | "title">) {
  const titleSlug = post.title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return `${titleSlug || "post"}-${post.id}`;
}

export function createPostShareUrl(post: Pick<Post, "id" | "title">) {
  return `${window.location.origin}/posts/${createPostSlug(post)}`;
}
