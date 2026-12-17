import { authApi } from "@/lib/api/auth";
import { interactions } from "@/lib/interactions";

export interface User {
  id?: string;
  username: string;
  email: string;
  role: string;
  following?: string[];
  /** Topics (tags) the user follows, from GET /api/users/me. */
  followedTags?: string[];
}

export interface Profile {
  fullName: string;
  username: string;
  birthDate: string;
  location: string;
  about: string;
}

export interface UserProfile {
  profileImage: string;
  bio: string;
  fullName: string;
  about: string;
}

export interface BackendProfileDetail {
  profilePic?: string | { secure_url?: string; url?: string } | null;
  bio?: string | null;
  fullName?: string | null;
  aboutMe?: string | null;
  location?: string | null;
  birthDate?: string | null;
}

export interface BackendUser {
  _id?: string;
  id?: string;
  username?: string;
  fullName?: string;
  email?: string;
  role?: string;
  profilePicture?: string;
  followersCount?: number;
  followingCount?: number;
  createdAt?: string;
  updatedAt?: string;
  profileDetail?: BackendProfileDetail | null;
  followers?: unknown[];
  following?: unknown[];
  followedTags?: string[];
}

export interface BackendUserProfileStats {
  followersCount?: number;
  followingCount?: number;
  postsCount?: number;
}

export interface BackendPagination {
  limit?: number;
  nextcursor?: string | null;
  hasnextpage?: boolean;
}

export interface BackendUserProfileResponse {
  user: BackendUser;
  stats?: BackendUserProfileStats;
  isFollowing?: boolean;
  /** Followers and following come 10 at a time; pass `nextcursor` as `after` for more. */
  followersPagination?: BackendPagination;
  followingPagination?: BackendPagination;
}

export interface Post {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  coverImage: string;
  /** Real tags if the post has any, otherwise [category]. Use for display. */
  tags: string[];
  /** The writer's own summary for link previews and RSS ("" when not set). */
  summary?: string;
  /** Only the post's real tags (each has a /tag/:tag page). */
  topics?: string[];
  category?: string;
  authorUsername: string;
  authorId?: string;
  authorFullName?: string;
  authorProfileImage?: string;
  createdAt: string;
  likesCount?: number;
  dislikesCount?: number;
  commentsCount?: number;
  shareCount?: number;
  userLiked?: boolean;
  userDisliked?: boolean;
  /** The backend's slug, used to open the post (and count a view). */
  slug?: string;
  /** All-time views. */
  views?: number;
}

const KEYS = {
  isLoggedIn: "isLoggedIn",
  onboardingCompleted: "onboardingCompleted",
  user: "user",
  profileImage: "profileImage",
  bio: "bio",
  profile: "profile",
  posts: "posts",
  profiles: "profiles",
} as const;

const isAbsoluteUrl = (value: string) =>
  value.startsWith("http://") || value.startsWith("https://") || value.startsWith("//");

const CLOUDINARY_BASE = "https://res.cloudinary.com/dqehxoxxh/image/upload/";

const normalizeUrl = (url: string) => {
  const trimmed = url.trim();
  if (!trimmed || trimmed.toLowerCase() === "default-avatar.png" || trimmed.toLowerCase().endsWith("/default-avatar.png")) {
    return "";
  }
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (isAbsoluteUrl(trimmed)) return trimmed;
  // If it's a relative path starting with / or just an ID, prefix it.
  if (trimmed.match(/\.(png|jpg|jpeg|webp|gif|svg)$|v\d+/i)) {
    return `${CLOUDINARY_BASE}${trimmed.startsWith('/') ? trimmed.slice(1) : trimmed}`;
  }
  return trimmed;
};

const extractImageUrl = (
  value?: string | { secure_url?: string; url?: string } | null
): string => {
  if (!value) return "";
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? normalizeUrl(trimmed) : "";
  }
  const url = (value.secure_url || value.url || "").trim();
  return url ? normalizeUrl(url) : "";
};

const trimValue = (value?: string | null) => value?.trim() || "";

/** The backend may send following as ids or as populated user objects; keep only ids. */
const toIdList = (value: unknown): string[] =>
  Array.isArray(value)
    ? value
        .map((item) =>
          typeof item === "string"
            ? item
            : item && typeof item === "object"
              ? String((item as { _id?: unknown; id?: unknown })._id ?? (item as { id?: unknown }).id ?? "")
              : ""
        )
        .filter(Boolean)
    : [];

export const storage = {
  getIsLoggedIn: (): boolean => localStorage.getItem(KEYS.isLoggedIn) === "true",
  setIsLoggedIn: (v: boolean) => localStorage.setItem(KEYS.isLoggedIn, String(v)),

  getOnboardingCompleted: (): boolean => localStorage.getItem(KEYS.onboardingCompleted) === "true",
  setOnboardingCompleted: (v: boolean) => localStorage.setItem(KEYS.onboardingCompleted, String(v)),

  getUser: (): User | null => {
    const raw = localStorage.getItem(KEYS.user);
    if (!raw) return null;
    const user = JSON.parse(raw) as User;
    return { ...user, following: toIdList(user.following) };
  },
  setUser: (u: User) => localStorage.setItem(KEYS.user, JSON.stringify(u)),

  getProfileImage: (): string | null => localStorage.getItem(KEYS.profileImage),
  setProfileImage: (v: string) => localStorage.setItem(KEYS.profileImage, v),

  getBio: (): string => localStorage.getItem(KEYS.bio) || "",
  setBio: (v: string) => localStorage.setItem(KEYS.bio, v),

  getProfile: (): Profile | null => {
    const raw = localStorage.getItem(KEYS.profile);
    return raw ? JSON.parse(raw) : null;
  },
  setProfile: (p: Profile) => localStorage.setItem(KEYS.profile, JSON.stringify(p)),

  // Profiles map (keyed by username)
  getProfiles: (): Record<string, UserProfile> => {
    const raw = localStorage.getItem(KEYS.profiles);
    return raw ? JSON.parse(raw) : {};
  },
  setProfiles: (p: Record<string, UserProfile>) => localStorage.setItem(KEYS.profiles, JSON.stringify(p)),
  getUserProfile: (username: string): UserProfile | null => {
    const all = storage.getProfiles();
    return all[username.trim()] || null;
  },
  setUserProfile: (username: string, profile: UserProfile) => {
    const all = storage.getProfiles();
    const key = username.trim();
    const existing = all[key];
    if (
      existing &&
      existing.profileImage === profile.profileImage &&
      existing.bio === profile.bio &&
      existing.fullName === profile.fullName &&
      existing.about === profile.about
    ) {
      return;
    }
    all[key] = profile;
    storage.setProfiles(all);
  },

  hydrateUserFromBackend: (backendUser: BackendUser, fallbackEmail = "") => {
    const username = (backendUser.username || "").trim();
    const fullName = (backendUser.profileDetail?.fullName || "").trim();
    const bio = trimValue(backendUser.profileDetail?.bio);
    const about = trimValue(backendUser.profileDetail?.aboutMe);
    const profileImage = extractImageUrl(backendUser.profileDetail?.profilePic);
    const location = trimValue(backendUser.profileDetail?.location);
    const birthDate = trimValue(backendUser.profileDetail?.birthDate);

    storage.setUser({
      id: backendUser._id || backendUser.id,
      username,
      email: trimValue(backendUser.email) || fallbackEmail,
      role: trimValue(backendUser.role) || "user",
      following: Array.isArray(backendUser.following)
        ? toIdList(backendUser.following)
        : storage.getUser()?.following || [],
      followedTags: Array.isArray(backendUser.followedTags)
        ? backendUser.followedTags.filter((t): t is string => typeof t === "string")
        : storage.getUser()?.followedTags || [],
    });

    if (bio) {
      storage.setBio(bio);
    }

    if (profileImage) {
      storage.setProfileImage(profileImage);
    }

    if (fullName || location || birthDate || about) {
      storage.setProfile({
        fullName,
        username,
        birthDate,
        location,
        about,
      });
    }

    if (username && (fullName || bio || about || profileImage)) {
      storage.setUserProfile(username, {
        profileImage,
        bio,
        fullName,
        about,
      });
    }
  },

  getPosts: (): Post[] => {
    const raw = localStorage.getItem(KEYS.posts);
    return raw ? JSON.parse(raw) : [];
  },
  setPosts: (posts: Post[]) => localStorage.setItem(KEYS.posts, JSON.stringify(posts)),
  addPost: (post: Post) => {
    const posts = storage.getPosts();
    posts.unshift(post);
    storage.setPosts(posts);
  },

  logoutFromBackend: async () => {
    try {
      await authApi.logout();
    } catch {
      // Clear local state even if the network request fails.
    } finally {
      storage.logout();
    }
  },

  logout: () => {
    localStorage.removeItem(KEYS.isLoggedIn);
    localStorage.removeItem(KEYS.onboardingCompleted);
    localStorage.removeItem(KEYS.user);
    localStorage.removeItem(KEYS.profileImage);
    localStorage.removeItem(KEYS.bio);
    localStorage.removeItem(KEYS.profile);
    localStorage.removeItem(KEYS.profiles);
    localStorage.removeItem(KEYS.posts);
    interactions.clear();
  },
};
