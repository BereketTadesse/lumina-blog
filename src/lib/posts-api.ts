import { useEffect } from "react";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Post, storage, type BackendUserProfileResponse } from "@/lib/storage";
import { Comment, interactions, FOLLOW_UPDATED_EVENT } from "@/lib/interactions";
import type { FollowUpdatedDetail } from "@/lib/interactions";
import { api, ApiError, type ApiPayload, type RequestOptions } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { toPlainExcerpt } from "@/lib/markdown";

type ApiAuthor = {
  _id?: string;
  id?: string;
  userId?: string;
  user_id?: string;
  username?: string;
  fullName?: string;
  name?: string;
  profileDetail?: {
    profilePic?: string;
    fullName?: string;
    bio?: string;
    aboutMe?: string;
  };
};

type ApiBlog = {
  _id?: string;
  id?: string;
  authorId?: string;
  author_id?: string;
  userId?: string;
  user_id?: string;
  createdBy?: string | ApiAuthor;
  created_by?: string | ApiAuthor;
  owner?: string | ApiAuthor;
  postedBy?: string | ApiAuthor;
  posted_by?: string | ApiAuthor;
  title?: string;
  content?: string;
  excerpt?: string;
  summary?: string;
  category?: string;
  tags?: string[] | string;
  featuredImage?: string;
  featuredImg?: string;
  image?: string;
  coverImage?: string;
  thumbnail?: string;
  featured_image?: string;
  createdAt?: string;
  updatedAt?: string;
  author?: ApiAuthor | string;
  user?: ApiAuthor | string;
  username?: string;
  authorName?: string;
  likes?: unknown[] | number;
  dislikes?: unknown[] | number;
  comments?: unknown[] | number;
  commentsCount?: number;
  shareCount?: number;
  slug?: string;
  views?: number;
};

type ApiComment = {
  _id?: string;
  id?: string;
  comment?: string;
  text?: string;
  content?: string;
  createdAt?: string;
  updatedAt?: string;
  parentCommentId?: string;
  parentId?: string;
  parentComment?: string | { _id?: string; id?: string };
  parent?: string | { _id?: string; id?: string };
  replyTo?: string | { _id?: string; id?: string };
  replyToComment?: string | { _id?: string; id?: string };
  user?: {
    _id?: string;
    id?: string;
    username?: string;
    fullName?: string;
    name?: string;
  } | string;
  author?: {
    _id?: string;
    id?: string;
    username?: string;
    fullName?: string;
    name?: string;
  } | string;
  username?: string;
  authorName?: string;
  replies?: ApiComment[];
  children?: ApiComment[];
  replyCount?: number;
};

type BlogsPage = {
  posts: Post[];
  nextCursor: string | null;
  hasMore: boolean;
};

type FeedPostsPage = {
  posts: Post[];
  hasNextPage: boolean;
};

type ImageCandidate =
  | string
  | {
      secure_url?: string;
      url?: string;
    }
  | null
  | undefined;

const extractImageUrl = (...candidates: ImageCandidate[]): string => {
  const CLOUDINARY_BASE = "https://res.cloudinary.com/dqehxoxxh/image/upload/";
  const isAbsolute = (url: string) =>
    url.startsWith("http://") || url.startsWith("https://") || url.startsWith("//");
  const isDefaultAvatar = (url: string) => {
    const normalized = url.trim().toLowerCase();
    return (
      normalized === "default-avatar.png" ||
      normalized.endsWith("/default-avatar.png") ||
      // The backend's old default cover; that service is gone, so treat it as "no image".
      normalized.includes("via.placeholder.com")
    );
  };
  const normalize = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed || isDefaultAvatar(trimmed)) return "";
    if (trimmed.startsWith("//")) return `https:${trimmed}`;
    if (isAbsolute(trimmed)) return trimmed;
    if (trimmed.match(/\.(png|jpg|jpeg|webp|gif|svg)$|v\d+/i)) {
      return `${CLOUDINARY_BASE}${trimmed.startsWith('/') ? trimmed.slice(1) : trimmed}`;
    }
    return trimmed;
  };

  for (const candidate of candidates) {
    if (!candidate) continue;

    if (typeof candidate === "string" && candidate.trim()) {
      const trimmed = candidate.trim();
      if (trimmed && !isDefaultAvatar(trimmed)) {
        return normalize(trimmed);
      }
      continue;
    }

    if (typeof candidate === "object") {
      const secureUrl = typeof candidate.secure_url === "string" ? candidate.secure_url.trim() : "";
      if (secureUrl) {
        return normalize(secureUrl);
      }

      const url = typeof candidate.url === "string" ? candidate.url.trim() : "";
      if (url) {
        return normalize(url);
      }
    }
  }

  return "";
};

const asStringArray = (value: unknown): string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }

  if (typeof value === "string" && value.trim()) {
    return [value.trim()];
  }

  return [];
};

const countItems = (value: unknown): number => {
  if (Array.isArray(value)) {
    return value.length;
  }

  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  return 0;
};

const toExcerpt = (blog: ApiBlog) => toPlainExcerpt(blog.excerpt || blog.summary || blog.content || "");

const toAuthorUsername = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;

  const raw =
    author?.username ||
    user?.username ||
    author?.name ||
    user?.name ||
    (typeof blog.author === "string" ? blog.author : "") ||
    (typeof blog.user === "string" ? blog.user : "") ||
    blog.username ||
    blog.authorName ||
    "Anonymous";

  return raw.trim();
};

const toAuthorId = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;
  const createdBy = typeof blog.createdBy === "object" && blog.createdBy ? blog.createdBy : null;
  const createdByAlt = typeof blog.created_by === "object" && blog.created_by ? blog.created_by : null;
  const owner = typeof blog.owner === "object" && blog.owner ? blog.owner : null;
  const postedBy = typeof blog.postedBy === "object" && blog.postedBy ? blog.postedBy : null;
  const postedByAlt = typeof blog.posted_by === "object" && blog.posted_by ? blog.posted_by : null;

  const directCandidates = [
    blog.authorId,
    blog.author_id,
    author?._id,
    author?.id,
    author?.userId,
    author?.user_id,
    createdBy?._id,
    createdBy?.id,
    createdByAlt?._id,
    createdByAlt?.id,
    owner?._id,
    owner?.id,
    postedBy?._id,
    postedBy?.id,
    postedByAlt?._id,
    postedByAlt?.id,
  ];

  for (const candidate of directCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  const normalizedAuthorUsername = toAuthorUsername(blog).toLowerCase();
  if (user?.username?.trim().toLowerCase() === normalizedAuthorUsername) {
    return user._id || user.id || user.userId || user.user_id || "";
  }

  const stringObjectCandidates = [blog.createdBy, blog.created_by, blog.owner, blog.postedBy, blog.posted_by];
  for (const candidate of stringObjectCandidates) {
    if (typeof candidate === "string" && candidate.trim()) {
      return candidate.trim();
    }
  }

  return "";
};

const toAuthorFullName = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;

  const raw =
    author?.profileDetail?.fullName ||
    user?.profileDetail?.fullName ||
    author?.fullName ||
    user?.fullName ||
    author?.name ||
    user?.name ||
    "";

  return raw.trim();
};

const toAuthorProfileImage = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;

  return extractImageUrl(
    author?.profileDetail?.profilePic,
    user?.profileDetail?.profilePic
  );
};

const normalizeBlog = (blog: ApiBlog, index: number): Post => {
  const content = blog.content || "";
  const topics = asStringArray(blog.tags);
  const tags = [...topics];
  const currentUser = storage.getUser();
  const currentUserId = currentUser?.id || "";
  const authorUsername = toAuthorUsername(blog);
  const authorFullName = toAuthorFullName(blog);
  const authorProfileImage = toAuthorProfileImage(blog);

  if (tags.length === 0 && blog.category) {
    tags.push(blog.category);
  }

  const isLiked = Array.isArray(blog.likes) 
    ? blog.likes.some(u => (typeof u === 'string' ? u : (u as any)?._id || (u as any)?.id) === currentUserId)
    : false;
  
  const isDisliked = Array.isArray(blog.dislikes)
    ? blog.dislikes.some(u => (typeof u === 'string' ? u : (u as any)?._id || (u as any)?.id) === currentUserId)
    : false;

  if (authorUsername && (authorFullName || authorProfileImage)) {
    const existingProfile = storage.getUserProfile(authorUsername);
    storage.setUserProfile(authorUsername, {
      profileImage: authorProfileImage || existingProfile?.profileImage || "",
      bio: existingProfile?.bio || "",
      fullName: authorFullName || existingProfile?.fullName || authorUsername,
      about: existingProfile?.about || "",
    });
  }

  return {
    id: blog._id || blog.id || `remote-post-${index}`,
    title: blog.title || "Untitled post",
    content,
    excerpt: toExcerpt(blog),
    coverImage: extractImageUrl(
      blog.featuredImage,
      blog.featuredImg,
      blog.image,
      blog.coverImage,
      blog.thumbnail,
      blog.featured_image
    ),
    tags,
    topics,
    summary: typeof blog.summary === "string" ? blog.summary : "",
    category: blog.category || undefined,
    authorUsername,
    authorId: toAuthorId(blog),
    authorFullName,
    authorProfileImage,
    createdAt: blog.createdAt || blog.updatedAt || new Date().toISOString(),
    likesCount: countItems(blog.likes),
    dislikesCount: countItems(blog.dislikes),
    commentsCount:
      typeof blog.commentsCount === "number" ? blog.commentsCount : countItems(blog.comments),
    shareCount: blog.shareCount || 0,
    userLiked: isLiked,
    userDisliked: isDisliked,
    slug: typeof blog.slug === "string" && blog.slug ? blog.slug : undefined,
    views: typeof blog.views === "number" && Number.isFinite(blog.views) ? blog.views : 0,
  };
};

const extractBlogs = (payload: unknown): ApiBlog[] => {
  if (Array.isArray(payload)) {
    return payload as ApiBlog[];
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const data = payload as Record<string, unknown>;
  const candidates = [data.blogs, data.posts, data.results, data.data, data.result, data];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as ApiBlog[];
    }

    if (candidate && typeof candidate === "object") {
      const nested = candidate as Record<string, unknown>;
      if (Array.isArray(nested.blogs)) return nested.blogs as ApiBlog[];
      if (Array.isArray(nested.posts)) return nested.posts as ApiBlog[];
      if (Array.isArray(nested.results)) return nested.results as ApiBlog[];
      if (Array.isArray(nested.data)) return nested.data as ApiBlog[];
    }
  }

  return [];
};

const toCursorValue = (value: unknown): string | null => {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
};

const extractNextCursor = (payload: unknown): string | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  const directCandidates = [
    data.nextCursor,
    data.next_cursor,
    data.nextcursor,
    data.nextPageCursor,
    data.next_page_cursor,
  ];
  const nestedCandidates = [data.pagination, data.pageInfo, data.page_info, data.meta];

  for (const candidate of directCandidates) {
    const cursor = toCursorValue(candidate);
    if (cursor) {
      return cursor;
    }
  }

  for (const candidate of nestedCandidates) {
    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    const nested = candidate as Record<string, unknown>;
    const cursorCandidates = [
      nested.nextCursor,
      nested.next_cursor,
      nested.nextcursor,
      nested.nextPageCursor,
      nested.next_page_cursor,
    ];

    for (const cursorCandidate of cursorCandidates) {
      const cursor = toCursorValue(cursorCandidate);
      if (cursor) {
        return cursor;
      }
    }
  }

  return null;
};

const extractHasMore = (payload: unknown, nextCursor: string | null): boolean => {
  if (!payload || typeof payload !== "object") {
    return Boolean(nextCursor);
  }

  const data = payload as Record<string, unknown>;
  const directCandidates = [
    data.hasMore,
    data.has_more,
    data.hasnextpage,
    data.hasNextPage,
    data.has_next_page,
  ];
  const nestedCandidates = [data.pagination, data.pageInfo, data.page_info, data.meta];

  for (const candidate of directCandidates) {
    if (typeof candidate === "boolean") {
      return candidate;
    }
  }

  for (const candidate of nestedCandidates) {
    if (!candidate || typeof candidate !== "object") {
      continue;
    }

    const nested = candidate as Record<string, unknown>;
    const hasMoreCandidates = [
      nested.hasMore,
      nested.has_more,
      nested.hasnextpage,
      nested.hasNextPage,
      nested.has_next_page,
    ];

    for (const hasMoreCandidate of hasMoreCandidates) {
      if (typeof hasMoreCandidate === "boolean") {
        return hasMoreCandidate;
      }
    }
  }

  return Boolean(nextCursor);
};

const extractComments = (payload: unknown): ApiComment[] => {
  if (Array.isArray(payload)) {
    return payload as ApiComment[];
  }

  if (!payload || typeof payload !== "object") {
    return [];
  }

  const data = payload as Record<string, unknown>;
  const candidates = [data.comments, data.replies, data.children, data.data, data.result, payload];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as ApiComment[];
    }

    if (candidate && typeof candidate === "object") {
      const nested = candidate as Record<string, unknown>;

      if (Array.isArray(nested.comments)) return nested.comments as ApiComment[];
      if (Array.isArray(nested.replies)) return nested.replies as ApiComment[];
      if (Array.isArray(nested.children)) return nested.children as ApiComment[];
      if (Array.isArray(nested.data)) return nested.data as ApiComment[];
    }
  }

  return [];
};

const extractCommentCount = (payload: unknown): number | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  // totalCount includes replies; count is top-level comments only.
  const candidates = [data.totalCount, data.count, data.total, data.commentsCount, data.commentCount];

  for (const candidate of candidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
  }

  return null;
};

const normalizeComment = (comment: ApiComment, index: number): Comment => {
  const authorObject = typeof comment.author === "object" && comment.author ? comment.author : null;
  const userObject = typeof comment.user === "object" && comment.user ? comment.user : null;
  const repliesSource = Array.isArray(comment.replies)
    ? comment.replies
    : Array.isArray(comment.children)
      ? comment.children
      : [];
  const parentObjectCandidates = [
    comment.parentComment,
    comment.parent,
    comment.replyTo,
    comment.replyToComment,
    (comment as any).reply_to,
    (comment as any).parent_comment,
  ];
  const parentFromObject = parentObjectCandidates.find((value) => value && typeof value === "object") as
    | { _id?: string; id?: string }
    | undefined;

  const parentStringCandidates = [
    comment.parentCommentId,
    comment.parentId,
    (comment as any).parent_id,
    (comment as any).parent_comment_id,
    (comment as any).replyToId,
    (comment as any).threadId,
  ];
  const parentFromString = [
     ...parentStringCandidates,
     ...parentObjectCandidates
  ].find((value) => typeof value === "string") as string | undefined;

  return {
    id: comment._id || comment.id || `comment-${index}`,
    author:
      authorObject?.fullName ||
      userObject?.fullName ||
      authorObject?.username ||
      userObject?.username ||
      authorObject?.name ||
      userObject?.name ||
      (typeof comment.author === "string" ? comment.author : "") ||
      (typeof comment.user === "string" ? comment.user : "") ||
      comment.username ||
      comment.authorName ||
      "Anonymous",
    authorUsername:
      authorObject?.username ||
      userObject?.username ||
      (typeof comment.author === "string" ? comment.author : "") ||
      (typeof comment.user === "string" ? comment.user : "") ||
      comment.username ||
      "",
    authorId:
      authorObject?._id ||
      authorObject?.id ||
      userObject?._id ||
      userObject?.id ||
      (typeof comment.author === "string" ? comment.author : undefined) ||
      (typeof comment.user === "string" ? comment.user : undefined),
    text: comment.comment || comment.text || comment.content || "",
    createdAt: comment.createdAt || comment.updatedAt || new Date().toISOString(),
    updatedAt: comment.updatedAt,
    parentId:
      parentFromString ||
      parentFromObject?._id ||
      parentFromObject?.id,
    replies: repliesSource.map((reply, replyIndex) => normalizeComment(reply, replyIndex)),
    replyCount: comment.replyCount || 0,
  };
};

const extractCreatedCommentCandidate = (payload: unknown): ApiComment | null => {
  if (!payload || typeof payload !== "object") {
    return null;
  }

  const data = payload as Record<string, unknown>;
  const directId = data._id || data.id;
  if (typeof directId === "string") {
    return data as ApiComment;
  }

  const candidates = [
    data.comment,
    data.reply,
    data.data,
    data.result,
    data.createdComment,
    data.createdReply,
  ];

  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object") {
      const record = candidate as Record<string, unknown>;
      if (typeof record._id === "string" || typeof record.id === "string") {
        return candidate as ApiComment;
      }
    }
  }

  return null;
};

export const extractCreatedComment = (payload: unknown): Comment | null => {
  const candidate = extractCreatedCommentCandidate(payload);
  return candidate ? normalizeComment(candidate, 0) : null;
};

const countNormalizedComments = (comments: Comment[]): number =>
  comments.reduce((total, comment) => total + 1 + countNormalizedComments(comment.replies ?? []), 0);

const flattenCommentTree = (comments: Comment[], parentId?: string): Comment[] =>
  comments.flatMap((comment) => {
    const nextComment: Comment = {
      ...comment,
      parentId: comment.parentId || parentId,
      replies: [],
    };

    return [nextComment, ...flattenCommentTree(comment.replies ?? [], nextComment.id)];
  });

const buildCommentTree = (comments: Comment[], rootParentId?: string): Comment[] => {
  const map = new Map<string, Comment>();
  const roots: Comment[] = [];
  const flatComments = flattenCommentTree(comments);

  for (const comment of flatComments) {
    map.set(comment.id, {
      ...comment,
      replies: [],
    });
  }

  for (const comment of map.values()) {
    if (comment.parentId) {
      const parent = map.get(comment.parentId);
      if (parent) {
        parent.replies = [...(parent.replies ?? []), comment];
        continue;
      }

      if (rootParentId && comment.parentId !== rootParentId) {
        continue;
      }
    }

    roots.push(comment);
  }

  return roots;
};

const isNotFound = (error: unknown) => error instanceof ApiError && error.status === 404;

export const fetchCommentsByPost = async (postId: string): Promise<Comment[]> => {
  let payload: ApiPayload;
  try {
    payload = await api.get(endpoints.comments.byPost(postId));
  } catch (error) {
    if (isNotFound(error)) return [];
    throw new Error("Failed to load comments.");
  }

  const comments = buildCommentTree(extractComments(payload).map(normalizeComment));
  const backendCount = extractCommentCount(payload);

  interactions.syncCounts(postId, {
    comments,
    commentsCount: backendCount ?? countNormalizedComments(comments),
  });

  return comments;
};

export const fetchRepliesByComment = async (commentId: string): Promise<Comment[]> => {
  let payload: ApiPayload;
  try {
    payload = await api.get(endpoints.comments.replies(commentId));
  } catch (error) {
    if (isNotFound(error)) return [];
    throw new Error("Failed to load replies.");
  }

  return buildCommentTree(extractComments(payload).map(normalizeComment), commentId);
};

const syncPostsWithInteractions = (posts: Post[]) => {
  posts.forEach((post) => {
    interactions.syncCounts(post.id, {
      likes: post.likesCount,
      dislikes: post.dislikesCount,
      commentsCount: post.commentsCount,
      shares: post.shareCount,
      userLiked: post.userLiked,
      userDisliked: post.userDisliked,
    });
  });
};

export const normalizeBlogsPayload = (payload: unknown) => {
  const posts = extractBlogs(payload).map(normalizeBlog);
  syncPostsWithInteractions(posts);
  return posts;
};

/** GET a list of posts; any failure yields an empty list. */
const fetchPostList = async (path: string, options?: RequestOptions): Promise<Post[]> => {
  try {
    return normalizeBlogsPayload(await api.get(path, options));
  } catch {
    return [];
  }
};

export const fetchBlogsPage = async (cursor?: string | null): Promise<BlogsPage> => {
  try {
    const data = await api.get(endpoints.posts.list, { query: { after: cursor } });
    const nextCursor = extractNextCursor(data);

    return {
      posts: normalizeBlogsPayload(data),
      nextCursor,
      hasMore: extractHasMore(data, nextCursor),
    };
  } catch {
    return { posts: [], nextCursor: null, hasMore: false };
  }
};

export const fetchFeedPostsPage = async ({
  limit = 10,
  after,
}: {
  limit?: number;
  after?: string;
} = {}): Promise<FeedPostsPage> => {
  let payload: ApiPayload;
  try {
    payload = await api.get(endpoints.posts.list, { query: { limit, after } });
  } catch {
    throw new Error("Failed to load the blog feed.");
  }

  const posts = normalizeBlogsPayload(payload);

  return {
    posts,
    hasNextPage: extractHasMore(payload, extractNextCursor(payload)),
  };
};

export const checkForNewFeedPosts = async (latestId: string): Promise<number> => {
  let payload: ApiPayload;
  try {
    payload = await api.get(endpoints.posts.checkNew, { query: { latestid: latestId } });
  } catch {
    throw new Error("Failed to check for new posts.");
  }

  const countCandidates = [payload.newPostsCount, payload.count, payload.newCount, payload.total];

  for (const candidate of countCandidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
  }

  return 0;
};

/** Posts published after `latestId` (newest first, at most one page of 50). */
export const fetchNewFeedPosts = async (latestId: string): Promise<Post[]> => {
  let payload: ApiPayload;
  try {
    payload = await api.get(endpoints.posts.list, { query: { limit: 50 } });
  } catch {
    throw new Error("Failed to load new posts.");
  }

  const posts = normalizeBlogsPayload(payload);
  const latestIndex = posts.findIndex((post) => post.id === latestId);
  return latestIndex === -1 ? posts : posts.slice(0, latestIndex);
};

export const fetchBlogs = async (): Promise<Post[]> => fetchPostList(endpoints.posts.list);

export const fetchUserBlogs = async (userId: string): Promise<Post[]> =>
  fetchPostList(endpoints.posts.byAuthor(userId));

export const fetchSearchBlogs = async (query: string): Promise<Post[]> => {
  if (!query.trim()) return [];
  return fetchPostList(endpoints.posts.search, { query: { q: query } });
};

export const fetchDraftBlogs = async (authorId: string): Promise<Post[]> =>
  fetchPostList(endpoints.posts.drafts(authorId));

/** Multipart: title, content, category, status, and optional featuredImage. */
export const createBlogPost = async (formData: FormData) => api.post(endpoints.posts.create, formData);

export const updateBlogPost = async (
  postId: string,
  body: { title?: string; content?: string; category?: string; status?: string; tags?: string[]; summary?: string }
) => api.put(endpoints.posts.update(postId), body);

export const deleteBlogPost = async (postId: string) => api.delete(endpoints.posts.remove(postId));

const updateLocalFollowing = (targetUserId: string, isFollowing: boolean) => {
  const user = storage.getUser();
  if (user) {
    const following = (user.following || []).filter((id) => id !== targetUserId);
    if (isFollowing) following.push(targetUserId);
    storage.setUser({ ...user, following });
  }

  window.dispatchEvent(
    new CustomEvent<FollowUpdatedDetail>(FOLLOW_UPDATED_EVENT, {
      detail: { authorId: targetUserId, isFollowing },
    })
  );
};

export const followUser = async (targetUserId: string) => {
  const result = await api.post(endpoints.users.follow(targetUserId));
  updateLocalFollowing(targetUserId, true);
  return result;
};

export const unfollowUser = async (targetUserId: string) => {
  const result = await api.post(endpoints.users.unfollow(targetUserId));
  updateLocalFollowing(targetUserId, false);
  return result;
};

export const fetchDetailedFollowing = async (): Promise<any[]> => {
  try {
    const data = await api.get(endpoints.users.following);
    return Array.isArray(data.following) ? data.following : [];
  } catch {
    return [];
  }
};

export const fetchFollowingList = async (): Promise<string[]> =>
  (await fetchDetailedFollowing()).map((f: any) => f._id || f.id);

export const fetchDetailedFollowers = async (): Promise<any[]> => {
  try {
    const data = await api.get(endpoints.users.followers);
    return Array.isArray(data.followers) ? data.followers : [];
  } catch {
    return [];
  }
};

/** A profile by username, for /@username pages. Throws ApiError (404 when no such user). */
export const fetchUserProfileByUsername = (username: string, after?: string | null) =>
  api.get<BackendUserProfileResponse>(endpoints.users.byUsername(username), {
    query: { after: after ?? undefined },
  });

export const fetchUserProfile = async (
  userId: string,
  after?: string | null
): Promise<BackendUserProfileResponse | null> => {
  try {
    return await api.get<BackendUserProfileResponse>(endpoints.users.profile(userId), {
      query: { after: after ?? undefined },
    });
  } catch {
    return null;
  }
};

// --- Trending -------------------------------------------------------------

export type TrendingPeriod = "day" | "week" | "month" | "all";

/** Likes and shares inside the selected period only. */
export interface TrendingStats {
  likes: number;
  shares: number;
  score: number;
}

/**
 * A normal post plus `trending`. Keep the two sets of numbers apart:
 * `post.likesCount` / `post.shareCount` are all-time totals (the card's
 * counters); `trending.likes` / `trending.shares` count only this period.
 */
export type TrendingPost = Post & { trending: TrendingStats };

export interface TrendingResult {
  period: TrendingPeriod;
  since: string | null;
  posts: TrendingPost[];
}

const TRENDING_STALE_EVENT = "weg:trending-stale";

/** Likes and shares move the ranking: tell open trending lists to refetch. */
const markTrendingStale = () => {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(TRENDING_STALE_EVENT));
};

const toCount = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : 0);

export const fetchTrending = async (period: TrendingPeriod = "week", limit = 10): Promise<TrendingResult> => {
  const payload = await api.get(endpoints.posts.trending, { query: { period, limit } });
  const raw = extractBlogs(payload) as Array<ApiBlog & { trending?: Partial<TrendingStats> }>;
  const posts = normalizeBlogsPayload(raw).map((post, i) => ({
    ...post,
    trending: {
      likes: toCount(raw[i]?.trending?.likes),
      shares: toCount(raw[i]?.trending?.shares),
      score: toCount(raw[i]?.trending?.score),
    },
  }));
  const body = payload as { period?: TrendingPeriod; since?: string | null };
  return { period: body.period ?? period, since: body.since ?? null, posts };
};

export const useTrending = (period: TrendingPeriod = "week", limit = 10) => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const refresh = () => queryClient.invalidateQueries({ queryKey: ["posts", "trending"] });
    window.addEventListener(TRENDING_STALE_EVENT, refresh);
    return () => window.removeEventListener(TRENDING_STALE_EVENT, refresh);
  }, [queryClient]);

  return useQuery({
    queryKey: ["posts", "trending", period, limit],
    queryFn: () => fetchTrending(period, limit),
    staleTime: 60_000, // a ranking, not live data
  });
};

// --- Trending writers ------------------------------------------------------

export interface TrendingWriter {
  /** "suggested" users fill the slots trending writers leave empty; they have no stats. */
  source: "trending" | "suggested";
  user: {
    _id: string;
    id: string;
    username: string;
    profileDetail: { fullName?: string; bio?: string; profilePic?: string; location?: string };
    followersCount: number;
  };
  topPost: { _id: string; title: string; slug: string } | null;
  /** Received or published inside the period, not all-time. null for suggested users. */
  trending: { posts: number; likes: number; shares: number; score: number } | null;
  /** null when the backend didn't recognize a login (visitor or expired cookie). */
  isFollowing: boolean | null;
  isSelf: boolean;
}

export interface TrendingWritersResult {
  period: TrendingPeriod;
  since: string | null;
  loggedIn: boolean;
  /** Trending writers, best first. */
  trending: TrendingWriter[];
  /** People to follow, filling the rest of `limit`. */
  suggested: TrendingWriter[];
}

export const trendingWritersKey = ["users", "trending"] as const;

export const fetchTrendingWriters = async (period: TrendingPeriod = "week", limit = 10): Promise<TrendingWritersResult> => {
  const payload = await api.get(endpoints.users.trending, { query: { period, limit } });
  const body = payload as { period?: TrendingPeriod; since?: string | null; loggedIn?: boolean; data?: unknown };
  const writers = ((Array.isArray(body.data) ? body.data : []) as TrendingWriter[]).filter(
    (w) => w?.user?._id || w?.user?.id,
  );
  // An item with stats is trending; anything else is a suggestion.
  const isTrending = (w: TrendingWriter) => w.source !== "suggested" && w.trending != null;
  return {
    period: body.period ?? period,
    since: body.since ?? null,
    loggedIn: body.loggedIn === true,
    trending: writers.filter(isTrending),
    suggested: writers.filter((w) => !isTrending(w)),
  };
};

/**
 * Set isFollowing for one user in every cached trending-writers list, adjusting
 * followersCount. Patched in place rather than refetched: the backend drops
 * followed users from suggestions, so a refetch would make the row vanish
 * under the user's cursor.
 */
export const patchTrendingWriterFollow = (
  queryClient: ReturnType<typeof useQueryClient>,
  userId: string,
  isFollowing: boolean,
) => {
  const flip = (w: TrendingWriter): TrendingWriter =>
    (w.user._id || w.user.id) === userId && w.isFollowing !== null && w.isFollowing !== isFollowing
      ? {
          ...w,
          isFollowing,
          user: { ...w.user, followersCount: Math.max(0, w.user.followersCount + (isFollowing ? 1 : -1)) },
        }
      : w;
  queryClient.setQueriesData<TrendingWritersResult>({ queryKey: trendingWritersKey }, (old) =>
    old ? { ...old, trending: old.trending.map(flip), suggested: old.suggested.map(flip) } : old,
  );
};

export const useTrendingWriters = (period: TrendingPeriod = "week", limit = 10) => {
  const queryClient = useQueryClient();
  // The answer depends on who is asking (isFollowing / isSelf).
  const viewer = storage.getIsLoggedIn() ? storage.getUser()?.id || "user" : "guest";

  useEffect(() => {
    // Likes and shares change scores: refetch.
    const refresh = () => queryClient.invalidateQueries({ queryKey: trendingWritersKey });
    // A follow from anywhere (post cards, profiles, this list) only flips the button.
    const onFollow = (event: Event) => {
      const detail = (event as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail?.authorId) patchTrendingWriterFollow(queryClient, detail.authorId, detail.isFollowing);
    };
    window.addEventListener(TRENDING_STALE_EVENT, refresh);
    window.addEventListener(FOLLOW_UPDATED_EVENT, onFollow);
    return () => {
      window.removeEventListener(TRENDING_STALE_EVENT, refresh);
      window.removeEventListener(FOLLOW_UPDATED_EVENT, onFollow);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: [...trendingWritersKey, period, limit, viewer],
    queryFn: () => fetchTrendingWriters(period, limit),
    staleTime: 60_000,
  });
};

// --- Following feed, saved posts, views ------------------------------------

export interface PostPage {
  posts: Post[];
  nextCursor: string | null;
  hasMore: boolean;
}

export const toPage = (payload: ApiPayload, posts: Post[]): PostPage => ({
  posts,
  nextCursor: typeof payload.nextcursor === "string" ? payload.nextcursor : null,
  hasMore: payload.hasnextpage === true,
});

export const followingFeedKey = ["posts", "following"] as const;

/** Published posts from people the user follows, newest first (cursor paged). */
export const fetchFollowingPage = async (after?: string | null): Promise<PostPage> => {
  const payload = await api.get(endpoints.posts.following, { query: { limit: 10, after } });
  return toPage(payload, normalizeBlogsPayload(payload));
};

export const useFollowingFeed = (enabled = true) => {
  const queryClient = useQueryClient();

  // Following or unfollowing anyone changes whose posts belong here.
  useEffect(() => {
    const refresh = () => queryClient.invalidateQueries({ queryKey: followingFeedKey });
    window.addEventListener(FOLLOW_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, refresh);
  }, [queryClient]);

  return useInfiniteQuery({
    queryKey: followingFeedKey,
    queryFn: ({ pageParam }) => fetchFollowingPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasMore && last.nextCursor ? last.nextCursor : undefined),
    enabled: enabled && storage.getIsLoggedIn(),
  });
};

export const savedKeys = {
  all: ["posts", "saved"] as const,
  ids: ["posts", "saved", "ids"] as const,
  list: ["posts", "saved", "list"] as const,
};

export interface SavedPage extends PostPage {
  /** savedAt per post id. */
  savedAt: Record<string, string>;
}

/** Saved posts, most recently saved first. A page can be short even when more follow. */
export const fetchSavedPage = async (after?: string | null): Promise<SavedPage> => {
  const payload = await api.get(endpoints.posts.saved, { query: { limit: 10, after } });
  const items = (Array.isArray(payload.data) ? payload.data : []) as Array<{ savedAt?: string; post?: ApiBlog }>;
  const withPost = items.filter((item) => item?.post);
  const posts = normalizeBlogsPayload(withPost.map((item) => item.post));
  const savedAt: Record<string, string> = {};
  posts.forEach((post, i) => {
    if (withPost[i]?.savedAt) savedAt[post.id] = withPost[i].savedAt as string;
  });
  return { ...toPage(payload, posts), savedAt };
};

export const useSavedPosts = () =>
  useInfiniteQuery({
    queryKey: savedKeys.list,
    queryFn: ({ pageParam }) => fetchSavedPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasMore && last.nextCursor ? last.nextCursor : undefined),
    enabled: storage.getIsLoggedIn(),
  });

/** IDs of the user's saved posts (up to the 1000 newest), for filling bookmark icons. */
export const useSavedIds = () =>
  useQuery({
    queryKey: [...savedKeys.ids, storage.getUser()?.id ?? "guest"],
    queryFn: async () => {
      const payload = await api.get(endpoints.posts.savedIds);
      return new Set((Array.isArray(payload.ids) ? payload.ids : []).map(String));
    },
    enabled: storage.getIsLoggedIn(),
    staleTime: 5 * 60_000,
  });

/** Save or unsave, flipping the icon first and undoing it if the request fails. */
export const useToggleSave = () => {
  const queryClient = useQueryClient();

  return async (postId: string, save: boolean) => {
    const setSaved = (saved: boolean) =>
      queryClient.setQueriesData<Set<string>>({ queryKey: savedKeys.ids }, (old) => {
        const next = new Set(old ?? []);
        if (saved) next.add(postId);
        else next.delete(postId);
        return next;
      });

    setSaved(save);
    try {
      // Both are safe to repeat: saving twice or unsaving an unsaved post is still 200.
      if (save) await api.post(endpoints.posts.save(postId));
      else await api.delete(endpoints.posts.save(postId));
      queryClient.invalidateQueries({ queryKey: savedKeys.list });
    } catch (error) {
      setSaved(!save);
      throw error;
    }
  };
};

/**
 * Opening a post counts one view: GET getPostBySlug adds 1 and returns the new
 * total. Cached for 5 minutes and never refetched on focus, so tab switches and
 * reopening the same post don't count again. React Query also shares one request
 * between StrictMode's double mount.
 */
/**
 * One published post by its backend slug, for /post/:slug. Opening it counts a
 * view, so the view count is put in usePostViews' cache instead of asking again.
 * Resolves to null when there's no such post.
 */
export const usePostBySlug = (slug?: string) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["post", "bySlug", slug],
    queryFn: async (): Promise<Post | null> => {
      try {
        const payload = await api.get(endpoints.posts.bySlug(slug as string));
        const raw = (payload.post ?? payload.data) as (ApiBlog & { views?: unknown }) | undefined;
        if (!raw || typeof raw !== "object") return null;
        if (typeof raw.views === "number") queryClient.setQueryData(["post", "view", slug], raw.views);
        return normalizeBlog(raw, 0);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) return null;
        throw error;
      }
    },
    enabled: Boolean(slug),
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
    // 404 resolves to null above, so this only retries a failed request (e.g. the server waking up).
    retry: 1,
  });
};

export const usePostViews = (slug?: string, enabled = true) =>
  useQuery({
    queryKey: ["post", "view", slug],
    queryFn: async () => {
      const payload = await api.get(endpoints.posts.bySlug(slug as string));
      const post = (payload.post ?? payload.data ?? payload) as { views?: unknown };
      return typeof post.views === "number" ? post.views : null;
    },
    enabled: enabled && Boolean(slug),
    staleTime: 5 * 60_000,
    gcTime: 10 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: false,
  });

export const toggleBlogLike = async (postId: string) => {
  const payload = await api.post(endpoints.posts.toggleLike(postId));
  markTrendingStale();
  return payload;
};

export const toggleBlogDislike = async (postId: string) => {
  const payload = await api.post(endpoints.posts.toggleDislike(postId));
  markTrendingStale();

  return typeof payload.dislikesCount === "number" && Number.isFinite(payload.dislikesCount)
    ? payload.dislikesCount
    : null;
};

export const incrementBlogShare = async (postId: string) => {
  const payload = await api.post(endpoints.posts.share(postId));
  // `counted: false` means this user had already shared it: the total is unchanged.
  if (payload.counted !== false) markTrendingStale();

  return typeof payload.shares === "number" && Number.isFinite(payload.shares)
    ? payload.shares
    : null;
};

export const createBlogComment = async (postId: string, comment: string) =>
  api.post(endpoints.comments.create(postId), { content: comment });

// postId is unused by the backend (it reads the post from the parent comment),
// but kept so callers don't change.
export const createBlogCommentReply = async (_postId: string, parentCommentId: string, comment: string) =>
  api.post(endpoints.comments.reply(parentCommentId), { content: comment });

export const updateBlogComment = async (commentId: string, comment: string) =>
  api.put(endpoints.comments.update(commentId), { content: comment });

export const deleteBlogComment = async (commentId: string) =>
  api.delete(endpoints.comments.remove(commentId));

export const useBlogs = () =>
  useQuery({
    queryKey: ["blogs"],
    queryFn: fetchBlogs,
  });

export const useInfiniteBlogs = () =>
  useInfiniteQuery({
    queryKey: ["blogs", "infinite"],
    queryFn: ({ pageParam }) => fetchBlogsPage(pageParam),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
  });

export const useUserBlogs = (userId?: string) =>
  useQuery({
    queryKey: ["blogs", "user", userId],
    queryFn: () => fetchUserBlogs(userId as string),
    enabled: Boolean(userId),
  });

export const useSearchBlogs = (query: string) =>
  useQuery({
    queryKey: ["blogs", "search", query],
    queryFn: () => fetchSearchBlogs(query),
    enabled: query.trim().length > 0,
  });

export const useDraftBlogs = (authorId: string) =>
  useQuery({
    queryKey: ["blogs", "drafts", authorId],
    queryFn: () => fetchDraftBlogs(authorId),
    enabled: !!authorId,
  });
