import { useRef, useState, useEffect, useMemo, type ChangeEvent, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { CreatePostModal } from "@/components/CreatePostModal";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { ThemeToggle } from "@/components/ThemeToggle";
import { cn, transitions } from "@/lib/utils";
import { storage, type Post, type BackendUser, type BackendUserProfileStats } from "@/lib/storage";
import { useBlogs, toggleBlogLike, followUser, unfollowUser, fetchUserProfile, fetchDetailedFollowers, fetchDetailedFollowing } from "@/lib/posts-api";
import { interactions, INTERACTIONS_UPDATED_EVENT } from "@/lib/interactions";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Bell,
  Calendar,
  CircleHelp,
  Home,
  LineChart,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Search,
  Shield,
  Sparkles,
  SquarePen,
  ThumbsUp,
  Upload,
  User,
} from "lucide-react";
import { toast } from "sonner";

const AUTHOR_SUGGESTIONS = [
  { name: "Elena Vance", specialty: "Science Writer", username: "elena_vance" },
  { name: "Marcus Thorne", specialty: "Tech Ethics", username: "marcus_t" },
];

const asFollowArray = (value: unknown): any[] => (Array.isArray(value) ? value : []);

const matchesAuthorUsername = (authorUsername: string | undefined, targetUsername: string | undefined) =>
  Boolean(
    authorUsername?.trim() &&
    targetUsername?.trim() &&
    authorUsername.trim().toLowerCase() === targetUsername.trim().toLowerCase()
  );

const getFollowUserId = (value: any) => (typeof value === "string" ? value : value?._id || value?.id || value?.username || "");
const getProfileImageValue = (value?: string | { secure_url?: string; url?: string } | null) =>
  typeof value === "string" ? value : value?.secure_url || value?.url || "";
const isFiniteCount = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);
const isDefaultAvatar = (value: string) => value.trim().toLowerCase() === "default-avatar.png";

const Profile = () => {
  const navigate = useNavigate();
  const { username: profileParam } = useParams();
  const user = storage.getUser();
  const profile = storage.getProfile();
  const isOwnProfile = !profileParam;
  const [isFollowing, setIsFollowing] = useState(false);
  const [followPending, setFollowPending] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [, setInteractionVersion] = useState(0);
  const [editing, setEditing] = useState(false);
  const [followers, setFollowers] = useState<any[]>([]);
  const [following, setFollowing] = useState<any[]>([]);
  const [profileStats, setProfileStats] = useState<BackendUserProfileStats>({});
  const [showFollowersList, setShowFollowersList] = useState(false);
  const [showFollowingList, setShowFollowingList] = useState(false);
  const [loadingFollows, setLoadingFollows] = useState(false);

  useEffect(() => {
    const handleUpdate = () => setInteractionVersion((v) => v + 1);
    window.addEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
    return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, handleUpdate);
  }, []);

  const [profileImage, setProfileImage] = useState(() => (isOwnProfile ? storage.getProfileImage() : ""));
  const [bio, setBio] = useState(() => (isOwnProfile ? storage.getBio() : ""));
  const [form, setForm] = useState({
    fullName: isOwnProfile ? profile?.fullName || "" : "",
    location: isOwnProfile ? profile?.location || "" : "",
    about: isOwnProfile ? profile?.about || "" : "",
  });
  const [targetUser, setTargetUser] = useState<BackendUser | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const { data: posts = [] } = useBlogs();
  const viewedPost = useMemo(
    () =>
      !isOwnProfile
        ? posts.find((post) => post.authorId === profileParam || matchesAuthorUsername(post.authorUsername, profileParam))
        : undefined,
    [isOwnProfile, posts, profileParam]
  );
  const profileUsername = isOwnProfile ? user?.username : targetUser?.username || viewedPost?.authorUsername || "";
  const resolvedProfileId = isOwnProfile ? user?.id : profileParam || "";

  useEffect(() => {
    if (!isOwnProfile && profileParam) {
      const loadProfile = async () => {
        const matchedPost = posts.find((post) => post.authorId === profileParam || matchesAuthorUsername(post.authorUsername, profileParam));
        const cachedUsername = matchedPost?.authorUsername || targetUser?.username || "";
        const cachedProfile = cachedUsername ? storage.getUserProfile(cachedUsername) : null;

        setProfileImage(cachedProfile?.profileImage || matchedPost?.authorProfileImage || "");
        setBio(cachedProfile?.bio || "");
        setForm({
          fullName: cachedProfile?.fullName || matchedPost?.authorFullName || "",
          location: "",
          about: cachedProfile?.about || "",
        });

        const profileResponse = await fetchUserProfile(profileParam);
        if (profileResponse?.user) {
          const profileData = profileResponse.user;
          const nextFollowers = asFollowArray(profileData.followers);
          const nextFollowing = asFollowArray(profileData.following);
          const nextFollowersCount =
            profileResponse.stats?.followersCount ??
            profileData.followersCount ??
            nextFollowers.length;
          const nextFollowingCount =
            profileResponse.stats?.followingCount ??
            profileData.followingCount ??
            nextFollowing.length;
          const nextPostsCount =
            profileResponse.stats?.postsCount ?? (matchedPost ? 1 : storyCount);
          const backendFollowingState =
            typeof profileResponse.isFollowing === "boolean"
              ? profileResponse.isFollowing
              : Boolean(
                  user?.following?.some(
                    (entry) => getFollowUserId(entry) === (profileData._id || profileData.id)
                  )
                );

          setTargetUser(profileData);
          setProfileImage(
            (!isDefaultAvatar(getProfileImageValue(profileData.profileDetail?.profilePic))
              ? getProfileImageValue(profileData.profileDetail?.profilePic)
              : "") ||
              profileData.profilePicture ||
              cachedProfile?.profileImage ||
              matchedPost?.authorProfileImage ||
              ""
          );
          setBio(profileData.profileDetail?.bio || cachedProfile?.bio || "");
          setForm({
            fullName:
              profileData.profileDetail?.fullName ||
              profileData.fullName ||
              cachedProfile?.fullName ||
              matchedPost?.authorFullName ||
              profileData.username ||
              "",
            location: profileData.profileDetail?.location || "",
            about: profileData.profileDetail?.aboutMe || cachedProfile?.about || "",
          });
          setFollowers(nextFollowers);
          setFollowing(nextFollowing);
          setProfileStats({
            followersCount: isFiniteCount(nextFollowersCount) ? nextFollowersCount : 0,
            followingCount: isFiniteCount(nextFollowingCount) ? nextFollowingCount : 0,
            postsCount: isFiniteCount(nextPostsCount) ? nextPostsCount : storyCount,
          });
          setIsFollowing(backendFollowingState);

          const persistedUsername = (profileData.username || cachedUsername || "").trim();
          if (persistedUsername) {
            storage.setUserProfile(persistedUsername, {
              profileImage:
                (!isDefaultAvatar(getProfileImageValue(profileData.profileDetail?.profilePic))
                  ? getProfileImageValue(profileData.profileDetail?.profilePic)
                  : "") ||
                profileData.profilePicture ||
                cachedProfile?.profileImage ||
                matchedPost?.authorProfileImage ||
                "",
              bio: profileData.profileDetail?.bio || cachedProfile?.bio || "",
              fullName:
                profileData.profileDetail?.fullName ||
                profileData.fullName ||
                matchedPost?.authorFullName ||
                persistedUsername,
              about: profileData.profileDetail?.aboutMe || cachedProfile?.about || "",
            });
          }
        } else {
          setTargetUser(null);
          setFollowers([]);
          setFollowing([]);
          setProfileStats({});
          setIsFollowing(false);
        }
      };
      void loadProfile();
    } else {
        // Reset to self
        setProfileImage(storage.getProfileImage());
        setBio(storage.getBio());
        setForm({
            fullName: profile?.fullName || "",
            location: profile?.location || "",
            about: profile?.about || "",
        });
        setTargetUser(null);
        setIsFollowing(false);
        setProfileStats({});

        // Load followers and following for own profile
        const loadFollowData = async () => {
          setLoadingFollows(true);
          try {
            const [followersList, followingList] = await Promise.all([
              fetchDetailedFollowers(),
              fetchDetailedFollowing()
            ]);
            setFollowers(followersList);
            setFollowing(followingList);
          } catch (err) {
            console.error("Failed to load follow data:", err);
          } finally {
            setLoadingFollows(false);
          }
        };
        void loadFollowData();
    }
  }, [isOwnProfile, profileParam, posts, targetUser?.username, user?.id, user?.username]);

  const currentDisplayName = isOwnProfile 
    ? (profile?.fullName || user?.username || "Profile")
    : (form.fullName || targetUser?.username || profileUsername || "Profile");
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();

  const visiblePosts = posts.filter((post) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;

    const haystacks = [post.title, post.content, post.excerpt, post.authorUsername, ...(post.tags ?? [])];
    return haystacks.some((value) => value.toLowerCase().includes(query));
  });
  const storyCount = posts.filter((post) =>
    isOwnProfile
      ? matchesAuthorUsername(post.authorUsername, user?.username)
      : post.authorId === resolvedProfileId
  ).length;
  const displayedStoriesCount = isOwnProfile ? storyCount : profileStats.postsCount ?? storyCount ?? 0;
  const displayedFollowersCount = isOwnProfile ? followers.length : profileStats.followersCount ?? targetUser?.followersCount ?? followers.length;
  const displayedFollowingCount = isOwnProfile ? following.length : profileStats.followingCount ?? targetUser?.followingCount ?? following.length;
  const displayedEmail = isOwnProfile ? user?.email || "No email" : targetUser?.email || "No email";

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const url = reader.result as string;
      setProfileImage(url);
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (profileImage) storage.setProfileImage(profileImage);
    storage.setBio(bio);
    storage.setProfile({
      fullName: form.fullName,
      username: user?.username || "",
      birthDate: profile?.birthDate || "",
      location: form.location,
      about: form.about,
    });

    if (user?.username) {
      storage.setUserProfile(user.username, {
        profileImage: profileImage || "",
        bio,
        fullName: form.fullName,
        about: form.about,
      });
    }

    setEditing(false);
    toast.success("Profile updated.");
  };
  
  const handleFollowToggle = async () => {
    if (!user || followPending) return;

    const targetUserId = targetUser?._id || targetUser?.id || resolvedProfileId;
    
    if (!targetUserId) {
        toast.error("Could not find user details to follow.");
        return;
    }
    
    setFollowPending(true);
    try {
        if (isFollowing) {
            await unfollowUser(targetUserId);
            setIsFollowing(false);
            setFollowers((current) =>
              current.filter((entry) => getFollowUserId(entry) !== (user.id || user.username))
            );
            setProfileStats((current) => ({
              ...current,
              followersCount: Math.max(0, (current.followersCount ?? followers.length) - 1),
            }));
            toast.success(`Unfollowed ${profileUsername || "user"}`);
        } else {
            await followUser(targetUserId);
            setIsFollowing(true);
            setFollowers((current) => {
              const nextId = user.id || user.username;
              if (!nextId || current.some((entry) => getFollowUserId(entry) === nextId)) {
                return current;
              }

              return [...current, { _id: nextId, username: user.username }];
            });
            setProfileStats((current) => ({
              ...current,
              followersCount: (current.followersCount ?? followers.length) + 1,
            }));
            toast.success(`Following ${profileUsername || "user"}`);
        }
    } catch (error) {
        toast.error("Failed to update follow status.");
    } finally {
        setFollowPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900 dark:bg-[#10131a] dark:text-[#e1e2eb]">
      <header className="fixed top-0 z-50 flex h-16 w-full items-center justify-between bg-white/80 px-4 shadow-sm shadow-emerald-900/5 backdrop-blur-xl dark:bg-[#10131a]/70 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6 lg:gap-12">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(15,23,42,0.08)] dark:border-white/10 dark:bg-[#161b23]">
              <img src="/logo-white.jpg" alt="Weg Blog logo" className="h-8 w-8 rounded-full object-cover dark:hidden" />
              <img src="/logo-dark.jpg" alt="Weg Blog logo" className="hidden h-8 w-8 rounded-full object-cover dark:block" />
            </div>
            <div className="min-w-0">
              <p className="font-heading text-[1.75rem] italic leading-none tracking-tight text-slate-900 dark:text-[#f3f5f7]">Weg Blog</p>
              <p className="mt-1 truncate text-[11px] uppercase tracking-[0.32em] text-emerald-700/80 dark:text-[#8e9196]">{currentDisplayName}</p>
            </div>
          </div>

          <div className="relative hidden md:block">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search insights..."
              className="w-64 rounded-full border-none bg-zinc-100/70 py-1.5 pl-10 pr-4 text-sm focus-visible:ring-1 focus-visible:ring-emerald-500/30 focus-visible:bg-white dark:bg-white/5 dark:focus-visible:bg-[#1d2026]"
            />
          </div>
        </div>

        <div className="flex items-center gap-3 sm:gap-4">
          <div className="relative">
            <button
              type="button"
              onClick={() => toast.message("Notifications are not wired yet.")}
              className="rounded-full p-2 text-slate-600 transition-colors hover:bg-emerald-50 dark:text-[#c4c6cc] dark:hover:bg-white/10"
              aria-label="Notifications"
            >
              <Bell className="h-5 w-5" />
            </button>
            <span className="absolute right-2 top-2 h-2 w-2 rounded-full border-2 border-white bg-emerald-600 dark:border-[#10131a]" />
          </div>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="rounded-full transition-transform hover:scale-105"
            aria-label="Open profile"
          >
            <Avatar className="h-8 w-8 border border-slate-300 dark:border-white/10">
              <AvatarImage src={profileImage || undefined} alt={currentDisplayName} />
              <AvatarFallback className="bg-slate-200 text-[9px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {currentInitials}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </header>

      <main className="pb-10 pt-16">
        <div className="flex min-h-[calc(100vh-64px)]">
          <aside className="fixed left-0 top-16 hidden h-[calc(100vh-64px)] w-64 border-r border-zinc-100 bg-zinc-50 lg:flex lg:flex-col dark:border-white/5 dark:bg-[#11141b]">
            <div className="p-6">
              <div className="mb-8">
                <h2 className="font-heading text-xl text-zinc-900 dark:text-[#e1e2eb]">The Archive</h2>
                <p className="text-xs font-medium uppercase tracking-[0.24em] text-zinc-500 dark:text-[#8e9196]">
                  Weg Workspace
                </p>
              </div>
              <CreatePostModal
                onCreated={() => {}}
                trigger={
                  <button
                    type="button"
                    className="mb-8 flex w-full items-center justify-center gap-2 rounded-md bg-gradient-to-b from-[#006d37] to-[#49e183] py-3 font-bold text-white transition-transform active:scale-95"
                  >
                    <Plus className="h-5 w-5" />
                    New Story
                  </button>
                }
              />
              <nav className="space-y-1">
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                >
                  <Home className="h-5 w-5" />
                  Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/dashboard")}
                  className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                >
                  <SquarePen className="h-5 w-5" />
                  Posts
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/analytics")}
                  className="flex w-full items-center gap-3 px-4 py-2.5 font-medium text-zinc-600 transition-all hover:bg-emerald-50 hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-[#4ae183]"
                >
                  <LineChart className="h-5 w-5" />
                  Analytics
                </button>
              </nav>
            </div>
            <div className="mt-auto border-t border-zinc-100 p-6 dark:border-white/5">
              <button
                type="button"
                className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-600 transition-colors hover:text-emerald-700 dark:text-[#c4c6cc] dark:hover:text-[#4ae183]"
              >
                <CircleHelp className="h-4 w-4" />
                Help Center
              </button>
              <button
                type="button"
                onClick={async () => {
                  await storage.logoutFromBackend();
                  navigate("/");
                }}
                className="flex items-center gap-3 px-4 py-2 text-sm text-zinc-600 transition-colors hover:text-red-600 dark:text-[#c4c6cc] dark:hover:text-red-400"
              >
                <LogOut className="h-4 w-4" />
                Log Out
              </button>
            </div>
          </aside>

          <section className="min-w-0 flex-1 px-4 py-12 lg:ml-64 xl:mr-80 xl:px-12">
            <div className="mx-auto max-w-5xl space-y-8">
              <header className="mb-2">
                <h1 className="font-heading text-5xl font-bold tracking-tight text-slate-900 dark:text-[#e1e2eb] md:text-6xl">
                  Profile
                </h1>
                <p className="mt-3 max-w-xl text-zinc-500 dark:text-[#c4c6cc]">
                  Keep your public identity polished, update your details, and manage how readers see you across Weg Blog.
                </p>
              </header>

              <section className="rounded-[28px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                  <div className="relative mx-auto lg:mx-0">
                    <div className="h-28 w-28 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-[#191c22]">
                      {profileImage ? (
                        <img src={profileImage} alt="Profile" className="h-full w-full object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center">
                          <User className="h-10 w-10 text-slate-400 dark:text-[#8e9196]" />
                        </div>
                      )}
                    </div>
                    {editing && (
                      <>
                        <button
                          type="button"
                          onClick={() => fileRef.current?.click()}
                          className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full bg-[#30cf69] text-[#052b12] shadow-[0_0_18px_rgba(48,207,105,0.25)] transition-transform hover:scale-105"
                          aria-label="Upload photo"
                        >
                          <Upload className="h-4 w-4" />
                        </button>
                        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                      </>
                    )}
                  </div>

                  <div className="flex-1 text-center lg:text-left">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                      <div>
                        <h2 className="font-heading text-4xl font-bold text-slate-900 dark:text-[#e1e2eb]">
                          {currentDisplayName}
                        </h2>
                        <p className="mt-1 text-sm text-slate-600 dark:text-[#c4c6cc]">@{profileUsername || (isOwnProfile ? user?.username : "")}</p>
                      </div>

                      {!editing ? (
                        isOwnProfile ? (
                          <Button
                            variant="outline"
                            onClick={() => setEditing(true)}
                            className="rounded-xl border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100 hover:text-slate-900 dark:border-white/10 dark:text-[#e1e2eb] dark:hover:bg-white/5 dark:hover:text-white"
                          >
                            Edit Profile
                          </Button>
                        ) : (
                          <Button
                            onClick={handleFollowToggle}
                            disabled={followPending}
                            className={cn(
                              "rounded-xl px-8 transition-all active:scale-95",
                              isFollowing 
                                ? "border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100 dark:border-white/10 dark:text-white" 
                                : "bg-[#30cf69] text-[#052b12] hover:bg-[#4ae183]"
                            )}
                          >
                            {isFollowing ? "Following" : "Follow"}
                          </Button>
                        )
                      ) : null}
                    </div>

                    <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs text-slate-600 dark:text-[#c4c6cc] lg:justify-start">
                      <InfoPill icon={<Shield className="h-3 w-3" />} label={(isOwnProfile ? user?.role : targetUser?.role) || "user"} />
                      <InfoPill icon={<Mail className="h-3 w-3" />} label={displayedEmail} />
                      {form.location ? <InfoPill icon={<MapPin className="h-3 w-3" />} label={form.location} /> : null}
                    </div>

                    <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 dark:text-[#c4c6cc]">
                      {bio || "Add a short bio so readers and collaborators can get to know you."}
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-[28px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
                {!editing ? (
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <ProfileStatCard 
                      label="Stories" 
                      value={`${displayedStoriesCount}`} 
                    />
                    <ProfileStatCard 
                      label="Followers" 
                      value={`${displayedFollowersCount}`} 
                      onClick={() => setShowFollowersList(true)}
                    />
                    <ProfileStatCard 
                      label="Following" 
                      value={`${displayedFollowingCount}`} 
                      onClick={() => setShowFollowingList(true)}
                    />
                    <ProfileStatCard label="Status" value="Active" />
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Username">
                        <Input value={isOwnProfile ? user?.username || "" : targetUser?.username || ""} disabled className="border-slate-300 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-[#10131a] dark:text-[#c4c6cc]" />
                      </Field>
                      <Field label="Email">
                        <Input value={displayedEmail} disabled className="border-slate-300 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-[#10131a] dark:text-[#c4c6cc]" />
                      </Field>
                    </div>

                    <Field label="Role">
                      <Input value={isOwnProfile ? user?.role || "" : targetUser?.role || ""} disabled className="border-slate-300 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-[#10131a] dark:text-[#c4c6cc]" />
                    </Field>

                    <Field label="Full Name">
                      <Input
                        value={form.fullName}
                        onChange={(event) => setForm({ ...form, fullName: event.target.value })}
                        className="border-slate-300 bg-white text-slate-900 dark:border-white/10 dark:bg-[#10131a] dark:text-[#e1e2eb]"
                      />
                    </Field>

                    <Field label="Bio">
                      <Textarea
                        value={bio}
                        onChange={(event) => setBio(event.target.value.slice(0, 160))}
                        maxLength={160}
                        rows={3}
                        className="border-slate-300 bg-white text-slate-900 dark:border-white/10 dark:bg-[#10131a] dark:text-[#e1e2eb]"
                      />
                      <p className="text-right text-xs text-slate-500 dark:text-[#8e9196]">{bio.length}/160</p>
                    </Field>

                    <Field label="Location">
                      <Input
                        value={form.location}
                        onChange={(event) => setForm({ ...form, location: event.target.value })}
                        className="border-slate-300 bg-white text-slate-900 dark:border-white/10 dark:bg-[#10131a] dark:text-[#e1e2eb]"
                      />
                    </Field>

                    <Field label="About Me">
                      <Textarea
                        value={form.about}
                        onChange={(event) => setForm({ ...form, about: event.target.value })}
                        rows={5}
                        className="border-slate-300 bg-white text-slate-900 dark:border-white/10 dark:bg-[#10131a] dark:text-[#e1e2eb]"
                      />
                    </Field>

                    <div className="flex flex-wrap gap-3">
                      <Button onClick={handleSave} className="rounded-xl bg-[#30cf69] text-[#052b12] hover:bg-[#4ae183]">
                        Save Changes
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setEditing(false)}
                        className="rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#c4c6cc] dark:hover:bg-white/5 dark:hover:text-white"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                )}
              </section>
            </div>
          </section>

          <aside className="fixed right-0 top-16 hidden h-[calc(100vh-64px)] w-80 overflow-y-auto border-l border-zinc-100 bg-white p-8 xl:block dark:border-white/5 dark:bg-[#0f1319]">
            <h3 className="mb-8 font-heading text-2xl font-bold">Trending Today</h3>
            <div className="space-y-10">
              {visiblePosts.slice(0, 3).map((post) => (
                <TrendingPostItem key={`trend-${post.id}`} post={post} onOpen={setSelectedPost} />
              ))}
              {visiblePosts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-zinc-200 bg-slate-50 p-4 text-sm text-zinc-500 dark:border-white/10 dark:bg-[#151922] dark:text-[#c4c6cc]">
                  No trending stories match your search.
                </div>
              ) : null}
            </div>

            <div className="relative mt-16 overflow-hidden rounded-xl bg-emerald-900 p-6">
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_120%,#4ae183,transparent)] opacity-20" />
              <h5 className="relative z-10 mb-2 text-xs font-bold uppercase tracking-[0.24em] text-emerald-300">
                Premium Member
              </h5>
              <p className="relative z-10 mb-6 font-heading text-lg italic text-white">
                Get the full Archive experience with ad-free browsing and exclusive deep-dives.
              </p>
              <button
                type="button"
                className="relative z-10 w-full rounded-lg bg-white py-2 text-sm font-bold text-emerald-900 transition-transform active:scale-95"
              >
                Upgrade Now
              </button>
            </div>

            <div className="mt-12 space-y-4">
              <h3 className="font-heading text-2xl font-bold">Authors to Follow</h3>
              <div className="space-y-4">
                {AUTHOR_SUGGESTIONS.map((author) => (
                  <AuthorSuggestion 
                    key={author.name} 
                    name={author.name} 
                    specialty={author.specialty} 
                    username={author.username}
                  />
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <nav className="fixed bottom-0 left-0 z-50 flex w-full items-center justify-around border-t border-slate-200/70 bg-white/90 px-4 py-3 shadow-[0_-10px_30px_rgba(15,23,42,0.08)] backdrop-blur-xl dark:border-[#2b3150] dark:bg-[#11141b]/95 dark:shadow-[0_-10px_30px_rgba(0,0,0,0.45)] lg:hidden">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <Home className="mb-1.5 h-[18px] w-[18px]" />
          Dashboard
        </button>

        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <SquarePen className="mb-1.5 h-[18px] w-[18px]" />
          Posts
        </button>

        <div className="relative -top-7">
          <CreatePostModal
            onCreated={() => {}}
            trigger={
              <button
                type="button"
                className="flex h-14 w-14 items-center justify-center rounded-full bg-[#30cf69] text-[#052b12] shadow-[0_0_28px_rgba(48,207,105,0.35)] transition-transform hover:scale-105 active:scale-95"
                aria-label="Create a post"
              >
                <Plus className="h-6 w-6" />
              </button>
            }
          />
        </div>

        <button
          type="button"
          onClick={() => navigate("/analytics")}
          className="flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em] text-slate-500 transition-all hover:text-emerald-500 dark:text-[#c4c6cc] dark:hover:text-[#9feeba]"
        >
          <LineChart className="mb-1.5 h-[18px] w-[18px]" />
          Analytics
        </button>

        <button
          type="button"
          onClick={() => navigate("/profile")}
          className={cn(
            "flex min-w-[72px] flex-col items-center justify-center py-2 text-[10px] font-medium uppercase tracking-[0.24em]",
            "text-[#4ae183]"
          )}
        >
          <Avatar className="mb-1.5 h-[22px] w-[22px] border border-white/10">
            <AvatarImage src={profileImage || undefined} alt={currentDisplayName} />
            <AvatarFallback className="bg-[#272a31] text-[9px] font-semibold text-[#e1e2eb]">
              {currentInitials}
            </AvatarFallback>
          </Avatar>
          Profile
        </button>
      </nav>

      {selectedPost && (
        <ReadMoreModal
          post={selectedPost}
          open={!!selectedPost}
          onOpenChange={(open) => !open && setSelectedPost(null)}
        />
      )}

      <FollowListDialog 
        open={showFollowersList} 
        onClose={() => setShowFollowersList(false)} 
        title="Followers" 
        users={followers} 
      />

      <FollowListDialog 
        open={showFollowingList} 
        onClose={() => setShowFollowingList(false)} 
        title="Following" 
        users={following} 
      />
    </div>
  );
};

function InfoPill({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <span className="flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1.5 dark:bg-[#191c22]">
      {icon}
      {label}
    </span>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-slate-600 dark:text-[#c4c6cc]">{label}</p>
      {children}
    </div>
  );
}

function ProfileStatCard({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-white/10 dark:bg-[#10131a]",
        onClick && "cursor-pointer transition-colors hover:bg-slate-100 dark:hover:bg-white/5"
      )}
    >
      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-[#8e9196]">{label}</p>
      <p className="mt-3 font-heading text-3xl font-bold text-slate-900 dark:text-[#e1e2eb]">{value}</p>
    </div>
  );
}

function FollowListDialog({ 
  open, 
  onClose, 
  title, 
  users 
}: { 
  open: boolean; 
  onClose: () => void; 
  title: string; 
  users: any[] 
}) {
  const navigate = useNavigate();
  
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md gap-0 p-0 overflow-hidden dark:bg-[#1d2026] dark:border-white/10">
        <DialogHeader className="p-6 border-b border-slate-100 dark:border-white/5">
          <DialogTitle className="text-xl font-heading font-bold">{title}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[400px] overflow-y-auto p-2">
          {users.length === 0 ? (
            <div className="py-12 text-center text-zinc-500">
              <User className="h-12 w-12 mx-auto mb-3 opacity-20" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="space-y-1">
              {users.map((u) => {
                const displayName = u.username || u.name || "User";
                const profilePic = u.profileDetail?.profilePic || u.profileImage || "";
                const targetUserId = u._id || u.id;
                
                return (
                  <div 
                    key={targetUserId || u.username}
                    onClick={() => {
                      if (!targetUserId) return;
                      onClose();
                      navigate(`/user-detail/${targetUserId}`);
                    }}
                    className={cn(
                      "flex items-center justify-between rounded-xl p-3 transition-colors dark:hover:bg-white/5",
                      targetUserId ? "cursor-pointer hover:bg-slate-50" : "cursor-not-allowed opacity-60"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={profilePic} />
                        <AvatarFallback className="bg-slate-200 dark:bg-[#272a31] text-xs font-bold text-slate-600 dark:text-[#e1e2eb]">
                          {displayName.slice(0, 2).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="text-sm font-bold">{displayName}</p>
                        <p className="text-xs text-zinc-500 dark:text-[#8e9196]">@{u.username}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="sm" className="h-8 text-xs" disabled={!targetUserId}>
                      View
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const formatCompactNumber = (value: number) => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`;
  }

  return `${value}`;
};

function TrendingPostItem({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const [interaction, setInteraction] = useState(() => ({
    likes: post.likesCount ?? 0,
    dislikes: post.dislikesCount ?? 0,
    commentsCount: post.commentsCount ?? 0,
    shares: post.shareCount ?? 0,
    userLiked: post.userLiked ?? false,
    userDisliked: post.userDisliked ?? false,
    comments: [],
  }));
  const [reactionPending, setReactionPending] = useState(false);
  const likesDisplay = interaction.likes;

  useEffect(() => {
    setInteraction(
      interactions.syncCounts(post.id, {
        likes: post.likesCount,
        dislikes: post.dislikesCount,
        commentsCount: post.commentsCount,
        shares: post.shareCount,
        userLiked: post.userLiked,
        userDisliked: post.userDisliked,
      })
    );
  }, [post.commentsCount, post.dislikesCount, post.id, post.likesCount, post.shareCount, post.userDisliked, post.userLiked]);

  const handleLike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleLike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      await toggleBlogLike(post.id);
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      console.error("Failed to toggle like:", error);
    } finally {
      setReactionPending(false);
    }
  };

  return (
    <div onClick={() => onOpen(post)} className="group flex cursor-pointer gap-4 transition-all hover:scale-[1.02]">
      <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-2xl border border-zinc-100 dark:border-white/5">
        <img
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform group-hover:scale-110"
          loading="lazy"
        />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <h4 className="line-clamp-2 text-[14px] font-bold leading-tight transition-colors group-hover:text-primary dark:text-[#e1e2eb]">
          {post.title}
        </h4>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleLike}
            className="flex items-center gap-1 text-[10px] font-bold text-zinc-500 transition-colors hover:text-primary dark:text-[#8e9196] dark:hover:text-primary"
          >
            <ThumbsUp className={`h-3 w-3 ${interaction.userLiked ? 'fill-primary text-primary' : ''}`} />
            {formatCompactNumber(likesDisplay)}
          </button>
          <span className="flex items-center gap-1.5 rounded-full bg-primary/10 px-2 py-0.5 text-[9px] font-bold tracking-widest text-primary">
            <Sparkles className="h-2.5 w-2.5" />
            <span>TRENDING</span>
          </span>
        </div>
      </div>
    </div>
  );
}

function AuthorSuggestion({ name, specialty, username }: { name: string; specialty: string; username?: string }) {
  const navigate = useNavigate();
  const [isFollowing, setIsFollowing] = useState(false);
  const [pending, setPending] = useState(false);

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (pending || !username) return;
    
    setPending(true);
    try {
      if (isFollowing) {
        toast.error("Unfollow requires user ID");
      } else {
        toast.info("Following...");
        setIsFollowing(true);
      }
    } catch {
      toast.error("Action failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <div 
      onClick={() => username && navigate(`/profile/${username}`)}
      className="flex cursor-pointer items-center justify-between transition-transform hover:scale-[1.01]"
    >
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-200 text-xs font-bold text-zinc-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
          {name.slice(0, 2).toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-bold">{name}</p>
          <p className="text-[10px] font-bold uppercase tracking-tighter text-zinc-400">{specialty}</p>
        </div>
      </div>
      <button 
        type="button" 
        onClick={handleFollow}
        disabled={pending}
        className={cn(
          "text-xs font-bold hover:underline",
          isFollowing ? "text-zinc-400" : "text-primary"
        )}
      >
        {isFollowing ? "Following" : "Follow"}
      </button>
    </div>
  );
}

export default Profile;
