import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { Post, storage, type BackendUserProfileResponse } from "@/lib/storage";
import { Comment, interactions, FOLLOW_UPDATED_EVENT } from "@/lib/interactions";
import type { FollowUpdatedDetail } from "@/lib/interactions";

const BLOGS_API_URL = "https://weg-blog.onrender.com/api/posts/getAllBlogs";
const USER_BLOGS_API_URL = "https://weg-blog.onrender.com/api/posts/user";
const POSTS_API_URL = "https://weg-blog.onrender.com/api/posts";
const COMMENTS_API_URL = "https://weg-blog.onrender.com/api/comments";
const USERS_API_URL = "https://weg-blog.onrender.com/api/users";
const COMMENT_PREFETCH_CONCURRENCY = 2;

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
  shareCount?: number;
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
    return normalized === "default-avatar.png" || normalized.endsWith("/default-avatar.png");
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

const toExcerpt = (blog: ApiBlog) => {
  const source = blog.excerpt || blog.summary || blog.content || "";
  return source.length > 120 ? `${source.slice(0, 120)}...` : source;
};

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
  const tags = asStringArray(blog.tags);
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
    authorUsername,
    authorId: toAuthorId(blog),
    authorFullName,
    authorProfileImage,
    createdAt: blog.createdAt || blog.updatedAt || new Date().toISOString(),
    likesCount: countItems(blog.likes),
    dislikesCount: countItems(blog.dislikes),
    commentsCount: countItems(blog.comments),
    shareCount: blog.shareCount || 0,
    userLiked: isLiked,
    userDisliked: isDisliked,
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
  const candidates = [data.count, data.total, data.commentsCount, data.commentCount];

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

const prefetchedCommentPostIds = new Set<string>();
const prefetchingCommentPostIds = new Set<string>();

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

const parseJsonSafe = async (response: Response) => {
  const rawText = await response.text();

  if (!rawText) {
    return {};
  }

  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    return { message: rawText };
  }
};

const runPostMutation = async (
  candidates: Array<{ url: string; method: "POST" | "PUT" | "PATCH" | "DELETE"; body?: Record<string, unknown> }>
) => {
  let lastMessage = "Request failed.";

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate.url, {
        method: candidate.method,
        credentials: "include",
        headers: candidate.body ? { "Content-Type": "application/json" } : undefined,
        body: candidate.body ? JSON.stringify(candidate.body) : undefined,
      });

      const payload = await parseJsonSafe(response);

      if (response.ok) {
        return payload;
      }

      if (![404, 405].includes(response.status)) {
        throw new Error((payload.message as string) || "Request failed.");
      }

      lastMessage = (payload.message as string) || lastMessage;
    } catch (error) {
      if (error instanceof TypeError) {
        lastMessage = error.message || lastMessage;
        continue;
      }

      throw error;
    }
  }

  throw new Error(lastMessage);
};

const runJsonMutation = async (
  candidates: Array<{ url: string; method: "POST" | "PUT" | "PATCH"; body: Record<string, unknown> }>
) => {
  let lastMessage = "Request failed.";

  for (const candidate of candidates) {
    try {
      const response = await fetch(candidate.url, {
        method: candidate.method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(candidate.body),
      });

      const payload = await parseJsonSafe(response);

      if (response.ok) {
        return payload;
      }

      if (![400, 404, 405, 422].includes(response.status)) {
        throw new Error((payload.message as string) || "Request failed.");
      }

      lastMessage = (payload.message as string) || lastMessage;
    } catch (error) {
      if (error instanceof TypeError) {
        lastMessage = error.message || lastMessage;
        continue;
      }

      throw error;
    }
  }

  throw new Error(lastMessage);
};

export const fetchCommentsByPost = async (postId: string): Promise<Comment[]> => {
  const response = await fetch(`${COMMENTS_API_URL}/getCommentsByPost/${postId}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 404) {
      return [];
    }

    throw new Error("Failed to load comments.");
  }

  const payload = await parseJsonSafe(response);
  const comments = buildCommentTree(extractComments(payload).map(normalizeComment));
  const backendCount = extractCommentCount(payload);

  interactions.syncCounts(postId, {
    comments,
    commentsCount: backendCount ?? countNormalizedComments(comments),
  });

  return comments;
};

export const fetchRepliesByComment = async (commentId: string): Promise<Comment[]> => {
  const response = await fetch(`${COMMENTS_API_URL}/getRepliesByComment/${commentId}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    if (response.status === 404) {
      return [];
    }
    throw new Error("Failed to load replies.");
  }

  const payload = await parseJsonSafe(response);
  return buildCommentTree(extractComments(payload).map(normalizeComment), commentId);
};

const prefetchCommentsForPosts = (posts: Post[]) => {
  const queue = posts.filter(
    (post) => !prefetchedCommentPostIds.has(post.id) && !prefetchingCommentPostIds.has(post.id)
  );

  if (queue.length === 0) {
    return;
  }

  queue.forEach((post) => prefetchingCommentPostIds.add(post.id));

  const worker = async () => {
    while (queue.length > 0) {
      const post = queue.shift();

      if (!post) {
        return;
      }

      try {
        const comments = await fetchCommentsByPost(post.id);
        const latestInteraction = interactions.get(post.id);
        interactions.syncCounts(post.id, {
          likes: post.likesCount,
          dislikes: post.dislikesCount,
          shares: post.shareCount,
          userLiked: post.userLiked,
          userDisliked: post.userDisliked,
          commentsCount: latestInteraction.commentsCount,
          comments,
        });
        prefetchedCommentPostIds.add(post.id);
      } catch {
        interactions.syncCounts(post.id, {
          likes: post.likesCount,
          dislikes: post.dislikesCount,
          shares: post.shareCount,
          userLiked: post.userLiked,
          userDisliked: post.userDisliked,
          commentsCount: post.commentsCount,
        });
      } finally {
        prefetchingCommentPostIds.delete(post.id);
      }
    }
  };

  Array.from({ length: Math.min(COMMENT_PREFETCH_CONCURRENCY, queue.length) }, () => {
    void worker();
  });
};

const fetchAndNormalizeBlogs = async (url: string): Promise<Post[]> => {
  try {
    const response = await fetch(url, { credentials: "include" });

    if (!response.ok) {
      return [];
    }

    const data = await response.json();
    const posts = extractBlogs(data).map(normalizeBlog);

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

    prefetchCommentsForPosts(posts);
    return posts;
  } catch {
    return [];
  }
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

  prefetchCommentsForPosts(posts);
};

const normalizeBlogsPayload = (payload: unknown) => {
  const posts = extractBlogs(payload).map(normalizeBlog);
  syncPostsWithInteractions(posts);
  return posts;
};

const extractExplicitHasMore = (payload: unknown): boolean | undefined => {
  if (!payload || typeof payload !== "object") {
    return undefined;
  }

  const data = payload as Record<string, unknown>;
  const directCandidates = [data.hasMore, data.has_more, data.hasNextPage, data.has_next_page];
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
      nested.hasNextPage,
      nested.has_next_page,
    ];

    for (const hasMoreCandidate of hasMoreCandidates) {
      if (typeof hasMoreCandidate === "boolean") {
        return hasMoreCandidate;
      }
    }
  }

  return undefined;
};

const buildBlogsPageUrl = (cursor?: string | null) => {
  const url = new URL(BLOGS_API_URL);

  if (cursor) {
    url.searchParams.set("cursor", cursor);
  }

  return url.toString();
};

export const fetchBlogsPage = async (cursor?: string | null): Promise<BlogsPage> => {
  try {
    const response = await fetch(buildBlogsPageUrl(cursor), { credentials: "include" });

    if (!response.ok) {
      return {
        posts: [],
        nextCursor: null,
        hasMore: false,
      };
    }

    const data = await parseJsonSafe(response);
    const posts = normalizeBlogsPayload(data);
    const nextCursor = extractNextCursor(data);
    const hasMore = extractHasMore(data, nextCursor);

    return {
      posts,
      nextCursor,
      hasMore,
    };
  } catch {
    return {
      posts: [],
      nextCursor: null,
      hasMore: false,
    };
  }
};

export const fetchFeedPostsPage = async ({
  limit = 10,
  after,
}: {
  limit?: number;
  after?: string;
} = {}): Promise<FeedPostsPage> => {
  const url = new URL(POSTS_API_URL);
  url.searchParams.set("limit", String(limit));

  if (after) {
    url.searchParams.set("after", after);
  }

  const response = await fetch(url.toString(), { credentials: "include" });

  if (!response.ok) {
    throw new Error("Failed to load the blog feed.");
  }

  const payload = await parseJsonSafe(response);
  const posts = normalizeBlogsPayload(payload);
  const explicitHasMore = extractExplicitHasMore(payload);

  return {
    posts,
    hasNextPage: explicitHasMore ?? posts.length === limit,
  };
};

export const checkForNewFeedPosts = async (latestId: string): Promise<number> => {
  const url = new URL(`${POSTS_API_URL}/checkNewPosts`);
  url.searchParams.set("latestId", latestId);

  const response = await fetch(url.toString(), { credentials: "include" });

  if (!response.ok) {
    throw new Error("Failed to check for new posts.");
  }

  const payload = (await parseJsonSafe(response)) as Record<string, unknown>;
  const countCandidates = [
    payload.newPostsCount,
    payload.count,
    payload.newCount,
    payload.total,
  ];

  for (const candidate of countCandidates) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }
  }

  return 0;
};

export const fetchNewFeedPosts = async (latestId: string): Promise<Post[]> => {
  const url = new URL(POSTS_API_URL);
  url.searchParams.set("latestId", latestId);

  const response = await fetch(url.toString(), { credentials: "include" });

  if (!response.ok) {
    throw new Error("Failed to load new posts.");
  }

  const payload = await parseJsonSafe(response);
  return normalizeBlogsPayload(payload);
};

export const fetchBlogs = async (): Promise<Post[]> => {
  return fetchAndNormalizeBlogs(BLOGS_API_URL);
};

export const fetchUserBlogs = async (userId: string): Promise<Post[]> => {
  return fetchAndNormalizeBlogs(`${USER_BLOGS_API_URL}/${userId}`);
};

export const fetchSearchBlogs = async (query: string): Promise<Post[]> => {
  if (!query.trim()) return [];
  return fetchAndNormalizeBlogs(`${POSTS_API_URL}/search?q=${encodeURIComponent(query)}`);
};

export const fetchDraftBlogs = async (authorId: string): Promise<Post[]> => {
  return fetchAndNormalizeBlogs(`${POSTS_API_URL}/getdraftBlogs/${authorId}`);
};

export const updateBlogPost = async (
  postId: string,
  body: { title?: string; content?: string; category?: string; status?: string }
) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/updateBlog/${postId}`, method: "PUT", body },
    { url: `${POSTS_API_URL}/${postId}`, method: "PUT", body },
    { url: `${POSTS_API_URL}/${postId}`, method: "PATCH", body },
    { url: `${POSTS_API_URL}/updateBlog/${postId}`, method: "PATCH", body },
  ]);
};

export const deleteBlogPost = async (postId: string) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/${postId}`, method: "DELETE" },
    { url: `${POSTS_API_URL}/deleteBlog/${postId}`, method: "DELETE" },
  ]);
};

export const followUser = async (targetUserId: string) => {
  const result = await runPostMutation([
    { url: `${USERS_API_URL}/follow/${targetUserId}`, method: "POST" },
  ]);

  const user = storage.getUser();
  if (user) {
    const following = [...(user.following || [])];
    if (!following.includes(targetUserId)) {
      following.push(targetUserId);
      storage.setUser({ ...user, following });
    }
  }

  window.dispatchEvent(
    new CustomEvent(FOLLOW_UPDATED_EVENT, {
      detail: { authorId: targetUserId, isFollowing: true },
    })
  );

  return result;
};

export const unfollowUser = async (targetUserId: string) => {
  const result = await runPostMutation([
    { url: `${USERS_API_URL}/unfollow/${targetUserId}`, method: "POST" },
  ]);

  const user = storage.getUser();
  if (user) {
    const following = (user.following || []).filter((id) => id !== targetUserId);
    storage.setUser({ ...user, following });
  }

  window.dispatchEvent(
    new CustomEvent(FOLLOW_UPDATED_EVENT, {
      detail: { authorId: targetUserId, isFollowing: false },
    })
  );

  return result;
};

export const fetchFollowingList = async (): Promise<string[]> => {
  try {
    const response = await fetch(`${USERS_API_URL}/following`, { credentials: "include" });
    if (!response.ok) return [];
    const data = await response.json();
    const following = data.following || [];
    return following.map((f: any) => f._id || f.id);
  } catch {
    return [];
  }
};

export const fetchDetailedFollowing = async (): Promise<any[]> => {
  try {
    const response = await fetch(`${USERS_API_URL}/following`, { credentials: "include" });
    if (!response.ok) return [];
    const data = await response.json();
    return data.following || [];
  } catch {
    return [];
  }
};

export const fetchDetailedFollowers = async (): Promise<any[]> => {
  try {
    const response = await fetch(`${USERS_API_URL}/followers`, { credentials: "include" });
    if (!response.ok) return [];
    const data = await response.json();
    return data.followers || [];
  } catch {
    return [];
  }
};

export const fetchUserProfile = async (userId: string): Promise<BackendUserProfileResponse | null> => {
  try {
    const response = await fetch(`${USERS_API_URL}/profile/${userId}`, { credentials: "include" });
    if (!response.ok) return null;
    return (await response.json()) as BackendUserProfileResponse;
  } catch {
    return null;
  }
};

export const toggleBlogLike = async (postId: string) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "POST" },
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "PUT" },
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "PATCH" },
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "PATCH" },
  ]);
};

export const toggleBlogDislike = async (postId: string) => {
  const payload = (await runPostMutation([
    { url: `${POSTS_API_URL}/toggleDislike/${postId}`, method: "POST" },
    { url: `${POSTS_API_URL}/toggleDislike/${postId}`, method: "PUT" },
    { url: `${POSTS_API_URL}/toggleDislike/${postId}`, method: "PATCH" },
  ])) as Record<string, unknown>;

  return typeof payload.dislikesCount === "number" && Number.isFinite(payload.dislikesCount)
    ? payload.dislikesCount
    : null;
};

export const incrementBlogShare = async (postId: string) => {
  const payload = (await runPostMutation([
    { url: `${POSTS_API_URL}/incrementShare/${postId}`, method: "POST" },
  ])) as Record<string, unknown>;

  return typeof payload.shares === "number" && Number.isFinite(payload.shares)
    ? payload.shares
    : null;
};

export const createBlogComment = async (postId: string, comment: string) => {
  return runJsonMutation([
    { url: `${COMMENTS_API_URL}/createComment/${postId}`, method: "POST", body: { comment } },
    { url: `${COMMENTS_API_URL}/createComment/${postId}`, method: "POST", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/createComment/${postId}`, method: "POST", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/createComment/${postId}`, method: "POST", body: { comment, postId } },
    { url: `${COMMENTS_API_URL}/createComment/${postId}`, method: "POST", body: { content: comment, postId } },
    { url: `${COMMENTS_API_URL}/${postId}`, method: "POST", body: { comment } },
    { url: `${COMMENTS_API_URL}/${postId}`, method: "POST", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/${postId}`, method: "POST", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/create/${postId}`, method: "POST", body: { comment } },
    { url: `${COMMENTS_API_URL}/create/${postId}`, method: "POST", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/create/${postId}`, method: "POST", body: { content: comment } },
  ]);
};

export const createBlogCommentReply = async (postId: string, parentCommentId: string, comment: string) => {
  return runJsonMutation([
    {
      url: `${COMMENTS_API_URL}/replyToComment/${parentCommentId}`,
      method: "POST",
      body: { content: comment },
    },
    {
      url: `${COMMENTS_API_URL}/createReply/${parentCommentId}`,
      method: "POST",
      body: { comment },
    },
    {
      url: `${COMMENTS_API_URL}/createReply/${parentCommentId}`,
      method: "POST",
      body: { text: comment },
    },
    {
      url: `${COMMENTS_API_URL}/createReply/${parentCommentId}`,
      method: "POST",
      body: { content: comment },
    },
    {
      url: `${COMMENTS_API_URL}/replyComment/${parentCommentId}`,
      method: "POST",
      body: { comment },
    },
    {
      url: `${COMMENTS_API_URL}/replyComment/${parentCommentId}`,
      method: "POST",
      body: { text: comment },
    },
    {
      url: `${COMMENTS_API_URL}/replyComment/${parentCommentId}`,
      method: "POST",
      body: { content: comment },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { comment, parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { comment, parentComment: parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { text: comment, parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { text: comment, parentComment: parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { content: comment, parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { content: comment, parentComment: parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { comment, parentId: parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { comment, parent: parentCommentId },
    },
    {
      url: `${COMMENTS_API_URL}/createComment/${postId}`,
      method: "POST",
      body: { comment, replyTo: parentCommentId },
    },
  ]);
};

export const updateBlogComment = async (commentId: string, comment: string) => {
  return runJsonMutation([
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PUT", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PATCH", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PUT", body: { comment } },
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PATCH", body: { comment } },
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PUT", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/editReply/${commentId}`, method: "PATCH", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PUT", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PATCH", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PUT", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PATCH", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PUT", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PATCH", body: { content: comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PUT", body: { comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PATCH", body: { comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PUT", body: { comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PATCH", body: { comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PUT", body: { comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PATCH", body: { comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PUT", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "PATCH", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PUT", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/updateComment/${commentId}`, method: "PATCH", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PUT", body: { text: comment } },
    { url: `${COMMENTS_API_URL}/editComment/${commentId}`, method: "PATCH", body: { text: comment } },
  ]);
};

export const deleteBlogComment = async (commentId: string) => {
  return runPostMutation([
    { url: `${COMMENTS_API_URL}/deleteReply/${commentId}`, method: "DELETE" },
    { url: `${COMMENTS_API_URL}/deleteReply/${commentId}`, method: "POST" },
    { url: `${COMMENTS_API_URL}/${commentId}`, method: "DELETE" },
    { url: `${COMMENTS_API_URL}/deleteComment/${commentId}`, method: "DELETE" },
    { url: `${COMMENTS_API_URL}/deleteComment/${commentId}`, method: "POST" },
    { url: `${COMMENTS_API_URL}/removeComment/${commentId}`, method: "DELETE" },
    { url: `${COMMENTS_API_URL}/removeComment/${commentId}`, method: "POST" },
  ]);
};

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
