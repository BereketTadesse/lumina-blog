import { useQuery } from "@tanstack/react-query";
import { Post } from "@/lib/storage";

const BLOGS_API_URL = "https://weg-blog.onrender.com/api/posts/getAllBlogs";
const USER_BLOGS_API_URL = "https://weg-blog.onrender.com/api/posts/user";
const POSTS_API_URL = "https://weg-blog.onrender.com/api/posts";

type ApiAuthor = {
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
  for (const candidate of candidates) {
    if (!candidate) continue;

    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }

    if (typeof candidate === "object") {
      if (typeof candidate.secure_url === "string" && candidate.secure_url.trim()) {
        return candidate.secure_url;
      }

      if (typeof candidate.url === "string" && candidate.url.trim()) {
        return candidate.url;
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

const toExcerpt = (blog: ApiBlog) => {
  const source = blog.excerpt || blog.summary || blog.content || "";
  return source.length > 120 ? `${source.slice(0, 120)}...` : source;
};

const toAuthorUsername = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;

  return (
    author?.username ||
    user?.username ||
    author?.name ||
    user?.name ||
    (typeof blog.author === "string" ? blog.author : "") ||
    (typeof blog.user === "string" ? blog.user : "") ||
    blog.username ||
    blog.authorName ||
    "Anonymous"
  );
};

const toAuthorFullName = (blog: ApiBlog) => {
  const author = typeof blog.author === "object" && blog.author ? blog.author : null;
  const user = typeof blog.user === "object" && blog.user ? blog.user : null;

  return (
    author?.profileDetail?.fullName ||
    user?.profileDetail?.fullName ||
    author?.fullName ||
    user?.fullName ||
    author?.name ||
    user?.name ||
    ""
  );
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

  if (tags.length === 0 && blog.category) {
    tags.push(blog.category);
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
    authorUsername: toAuthorUsername(blog),
    authorFullName: toAuthorFullName(blog),
    authorProfileImage: toAuthorProfileImage(blog),
    createdAt: blog.createdAt || blog.updatedAt || new Date().toISOString(),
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
  const candidates = [data.blogs, data.posts, data.data, data.result, data];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) {
      return candidate as ApiBlog[];
    }

    if (candidate && typeof candidate === "object") {
      const nested = candidate as Record<string, unknown>;

      if (Array.isArray(nested.blogs)) return nested.blogs as ApiBlog[];
      if (Array.isArray(nested.posts)) return nested.posts as ApiBlog[];
      if (Array.isArray(nested.data)) return nested.data as ApiBlog[];
    }
  }

  return [];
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

      if (response.status !== 404) {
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

const fetchAndNormalizeBlogs = async (url: string): Promise<Post[]> => {
  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new Error("Failed to load blogs.");
  }

  const payload = (await response.json()) as unknown;
  return extractBlogs(payload).map(normalizeBlog);
};

export const fetchBlogs = async (): Promise<Post[]> => {
  return fetchAndNormalizeBlogs(BLOGS_API_URL);
};

export const fetchUserBlogs = async (userId: string): Promise<Post[]> => {
  return fetchAndNormalizeBlogs(`${USER_BLOGS_API_URL}/${userId}`);
};

export const updateBlogPost = async (
  postId: string,
  body: { title: string; content: string; category: string }
) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/${postId}`, method: "PUT", body },
    { url: `${POSTS_API_URL}/${postId}`, method: "PATCH", body },
    { url: `${POSTS_API_URL}/updateBlog/${postId}`, method: "PUT", body },
    { url: `${POSTS_API_URL}/updateBlog/${postId}`, method: "PATCH", body },
  ]);
};

export const deleteBlogPost = async (postId: string) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/${postId}`, method: "DELETE" },
    { url: `${POSTS_API_URL}/deleteBlog/${postId}`, method: "DELETE" },
  ]);
};

export const toggleBlogLike = async (postId: string) => {
  return runPostMutation([
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "POST" },
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "PUT" },
    { url: `${POSTS_API_URL}/toggleLike/${postId}`, method: "PATCH" },
  ]);
};

export const useBlogs = () =>
  useQuery({
    queryKey: ["blogs"],
    queryFn: fetchBlogs,
  });

export const useUserBlogs = (userId?: string) =>
  useQuery({
    queryKey: ["blogs", "user", userId],
    queryFn: () => fetchUserBlogs(userId as string),
    enabled: Boolean(userId),
  });
