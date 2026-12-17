import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type ApiPayload } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { followingFeedKey, normalizeBlogsPayload, toPage, type PostPage, type TrendingPeriod } from "@/lib/posts-api";
import { storage } from "@/lib/storage";

// Tags ("topics"): topic pages, popular tags, following a topic, and image
// uploads for post bodies. See doc/backend-requests-writing-quality.md.

export const MAX_TAGS_PER_POST = 5;
export const MAX_TAG_LENGTH = 30;

/**
 * Same rules as the backend, so chips show what will actually be saved:
 * lowercase, spaces/underscores -> "-", only a-z 0-9 -, no repeated or edge "-".
 */
export const normalizeTag = (raw: string): string =>
  raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

export const tagPath = (tag: string) => `/tag/${encodeURIComponent(tag)}`;

// ---------- Image upload ----------

export interface UploadedImage {
  url: string;
  width: number | null;
  height: number | null;
}

export const uploadPostImage = async (file: File): Promise<UploadedImage> => {
  const form = new FormData();
  form.append("image", file);
  const data = await api.post(endpoints.posts.uploadImage, form);
  const url = typeof data.url === "string" ? data.url : "";
  if (!url) throw new Error("The upload finished but no image URL came back.");
  return {
    url,
    width: typeof data.width === "number" ? data.width : null,
    height: typeof data.height === "number" ? data.height : null,
  };
};

// ---------- Tag info / popular / posts ----------

export interface TagInfo {
  tag: string;
  postCount: number;
  followerCount: number;
  isFollowing: boolean;
}

export interface PopularTag {
  tag: string;
  postCount: number;
}

export const tagKeys = {
  info: (tag: string) => ["tags", "info", tag] as const,
  posts: (tag: string) => ["tags", "posts", tag] as const,
  popular: (period: TrendingPeriod, limit: number, q: string) => ["tags", "popular", period, limit, q] as const,
  following: ["tags", "following"] as const,
};

const toTagInfo = (data: ApiPayload, fallbackTag: string): TagInfo => {
  const d = (data.data ?? {}) as Partial<TagInfo>;
  return {
    tag: typeof d.tag === "string" && d.tag ? d.tag : fallbackTag,
    postCount: Number(d.postCount) || 0,
    followerCount: Number(d.followerCount) || 0,
    isFollowing: d.isFollowing === true,
  };
};

export const useTagInfo = (tag: string) =>
  useQuery({
    queryKey: tagKeys.info(tag),
    queryFn: async () => toTagInfo(await api.get(endpoints.tags.info(tag)), tag),
    enabled: Boolean(tag),
  });

/** Published posts with this tag, newest first (cursor paged). */
export const useTagPosts = (tag: string) =>
  useInfiniteQuery({
    queryKey: tagKeys.posts(tag),
    queryFn: async ({ pageParam }): Promise<PostPage> => {
      const payload = await api.get(endpoints.posts.list, { query: { tag, limit: 12, after: pageParam } });
      return toPage(payload, normalizeBlogsPayload(payload));
    },
    initialPageParam: null as string | null,
    getNextPageParam: (last) => (last.hasMore && last.nextCursor ? last.nextCursor : undefined),
    enabled: Boolean(tag),
  });

export const fetchPopularTags = async (
  { period = "all", limit = 20, q = "" }: { period?: TrendingPeriod; limit?: number; q?: string } = {},
): Promise<PopularTag[]> => {
  const data = await api.get(endpoints.tags.popular, { query: { period, limit, q: q || undefined } });
  return Array.isArray(data.data)
    ? (data.data as PopularTag[])
        .filter((t) => typeof t?.tag === "string")
        .map((t) => ({ tag: t.tag, postCount: Number(t.postCount) || 0 }))
    : [];
};

export const usePopularTags = (period: TrendingPeriod = "week", limit = 12, q = "") =>
  useQuery({
    queryKey: tagKeys.popular(period, limit, q),
    queryFn: () => fetchPopularTags({ period, limit, q }),
    staleTime: q ? 60_000 : 5 * 60_000,
    placeholderData: (previous) => previous,
  });

// ---------- Following topics ----------

export const useFollowedTags = () =>
  useQuery({
    queryKey: tagKeys.following,
    queryFn: async () => {
      const data = await api.get(endpoints.tags.following);
      return Array.isArray(data.data) ? (data.data as unknown[]).filter((t): t is string => typeof t === "string") : [];
    },
    enabled: storage.getIsLoggedIn(),
    // /me already gave us the list; show it while the request runs.
    placeholderData: () => storage.getUser()?.followedTags,
  });

const setLocalFollowedTags = (update: (tags: string[]) => string[]) => {
  const user = storage.getUser();
  if (user) storage.setUser({ ...user, followedTags: update(user.followedTags ?? []) });
};

/** Follow or unfollow a topic, updating the tag page and topic list at once. */
export const useToggleTagFollow = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ tag, follow }: { tag: string; follow: boolean }) => {
      const data = follow ? await api.post(endpoints.tags.follow(tag)) : await api.delete(endpoints.tags.follow(tag));
      return {
        tag: typeof data.tag === "string" ? data.tag : tag,
        isFollowing: data.isFollowing === true,
        followerCount: Number(data.followerCount) || 0,
      };
    },
    onMutate: async ({ tag, follow }) => {
      await queryClient.cancelQueries({ queryKey: tagKeys.info(tag) });
      const previousInfo = queryClient.getQueryData<TagInfo>(tagKeys.info(tag));
      const previousList = queryClient.getQueryData<string[]>(tagKeys.following);

      if (previousInfo && previousInfo.isFollowing !== follow) {
        queryClient.setQueryData<TagInfo>(tagKeys.info(tag), {
          ...previousInfo,
          isFollowing: follow,
          followerCount: Math.max(0, previousInfo.followerCount + (follow ? 1 : -1)),
        });
      }
      const toggle = (list: string[]) => (follow ? [...new Set([...list, tag])] : list.filter((t) => t !== tag));
      queryClient.setQueryData<string[]>(tagKeys.following, (list) => toggle(list ?? storage.getUser()?.followedTags ?? []));
      setLocalFollowedTags(toggle);

      return { previousInfo, previousList };
    },
    onError: (_error, { tag }, context) => {
      if (context?.previousInfo) queryClient.setQueryData(tagKeys.info(tag), context.previousInfo);
      if (context?.previousList) {
        queryClient.setQueryData(tagKeys.following, context.previousList);
        setLocalFollowedTags(() => context.previousList!);
      }
    },
    onSuccess: (result, { tag }) => {
      queryClient.setQueryData<TagInfo>(tagKeys.info(tag), (info) =>
        info ? { ...info, isFollowing: result.isFollowing, followerCount: result.followerCount } : info,
      );
      // The Following feed also includes posts from followed topics.
      void queryClient.invalidateQueries({ queryKey: followingFeedKey });
    },
  });
};
