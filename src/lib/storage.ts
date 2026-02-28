export interface User {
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

export interface Post {
  id: string;
  title: string;
  content: string;
  authorUsername: string;
  createdAt: string;
}

const KEYS = {
  isLoggedIn: "isLoggedIn",
  onboardingCompleted: "onboardingCompleted",
  user: "user",
  profileImage: "profileImage",
  bio: "bio",
  profile: "profile",
  posts: "posts",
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
