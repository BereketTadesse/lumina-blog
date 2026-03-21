export interface User {
  id?: string;
  username: string;
  email: string;
  role: string;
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

export interface Post {
  id: string;
  title: string;
  content: string;
  excerpt: string;
  coverImage: string;
  tags: string[];
  authorUsername: string;
  authorFullName?: string;
  authorProfileImage?: string;
  createdAt: string;
  likesCount?: number;
  dislikesCount?: number;
  commentsCount?: number;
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

export const storage = {
  getIsLoggedIn: (): boolean => localStorage.getItem(KEYS.isLoggedIn) === "true",
  setIsLoggedIn: (v: boolean) => localStorage.setItem(KEYS.isLoggedIn, String(v)),

  getOnboardingCompleted: (): boolean => localStorage.getItem(KEYS.onboardingCompleted) === "true",
  setOnboardingCompleted: (v: boolean) => localStorage.setItem(KEYS.onboardingCompleted, String(v)),

  getUser: (): User | null => {
    const raw = localStorage.getItem(KEYS.user);
    return raw ? JSON.parse(raw) : null;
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
    return all[username] || null;
  },
  setUserProfile: (username: string, profile: UserProfile) => {
    const all = storage.getProfiles();
    all[username] = profile;
    storage.setProfiles(all);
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

  logout: () => {
    localStorage.removeItem(KEYS.isLoggedIn);
  },
};
