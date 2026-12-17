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

type PostLinkFields = Pick<Post, "id" | "title"> & { slug?: string };

/**
 * In-app path of a post. Uses the backend slug (`/post/<slug>`): that's the
 * address the backend's link previews, sitemap and RSS use. Posts without one
 * fall back to the older `/posts/<title>-<id>` form, which still works.
 */
export function postPath(post: PostLinkFields) {
  return post.slug ? `/post/${encodeURIComponent(post.slug)}` : `/posts/${createPostSlug(post)}`;
}

/** Absolute link for sharing; Telegram/WhatsApp/X show the post's own preview for it. */
export function createPostShareUrl(post: PostLinkFields) {
  return `${window.location.origin}${postPath(post)}`;
}

/** The backend's username rule (registration). Only such names have a /@username page. */
export const USERNAME_PATTERN = /^[A-Za-z0-9_]{3,30}$/;

/** In-app path of a profile: `/@username` when possible, otherwise the ID-based page. */
export function profilePath(user: { id?: string | null; username?: string | null }) {
  const username = user.username?.trim() || "";
  if (USERNAME_PATTERN.test(username)) return `/@${username}`;
  return user.id ? `/user-detail/${user.id}` : "/explore";
}
