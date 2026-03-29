import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  storage,
  type BackendUser,
  type BackendUserProfileStats,
} from "@/lib/storage";
import { fetchUserProfile, followUser, unfollowUser, useBlogs } from "@/lib/posts-api";
import { cn } from "@/lib/utils";
import { ArrowLeft, Bell, CalendarDays, Cake, Mail, MapPin, Shield, User, Users } from "lucide-react";
import { toast } from "sonner";

const getProfileImage = (profile: BackendUser | null) => {
  if (!profile) return "";

  const profilePic = profile.profileDetail?.profilePic;
  if (typeof profilePic === "string" && profilePic.trim() && profilePic.trim().toLowerCase() !== "default-avatar.png") {
    return profilePic.trim();
  }

  if (profilePic && typeof profilePic === "object") {
    return profilePic.secure_url || profilePic.url || profile.profilePicture || "";
  }

  return profile.profilePicture || "";
};

type RelatedUser = {
  id: string;
  username: string;
  fullName: string;
  profileImage: string;
};

const normalizeRelatedUsers = (value: unknown): RelatedUser[] =>
  Array.isArray(value)
    ? value
        .map((item) => {
          if (typeof item === "string") {
            return {
              id: item,
              username: item,
              fullName: item,
              profileImage: "",
            };
          }

          if (!item || typeof item !== "object") {
            return null;
          }

          const record = item as {
            _id?: string;
            id?: string;
            username?: string;
            fullName?: string;
            profilePicture?: string;
            profileDetail?: {
              fullName?: string;
              profilePic?: string | { secure_url?: string; url?: string } | null;
            } | null;
          };

          const rawProfilePic = record.profileDetail?.profilePic;
          const profileImage =
            typeof rawProfilePic === "string"
              ? rawProfilePic.toLowerCase() === "default-avatar.png"
                ? record.profilePicture || ""
                : rawProfilePic
              : rawProfilePic?.secure_url || rawProfilePic?.url || record.profilePicture || "";

          return {
            id: record._id || record.id || record.username || "unknown",
            username: record.username || "unknown",
            fullName: record.profileDetail?.fullName || record.fullName || record.username || "Unknown user",
            profileImage,
          };
        })
        .filter((item): item is RelatedUser => Boolean(item))
    : [];

const UserDetail = () => {
  const navigate = useNavigate();
  const routeLocation = useLocation();
  const { userId = "" } = useParams();
  const currentUser = storage.getUser();
  const currentProfile = storage.getProfile();
  const { data: posts = [] } = useBlogs();
  const routeAuthor = ((routeLocation.state as { author?: {
    id?: string;
    username?: string;
    fullName?: string;
    profileImage?: string;
    email?: string;
    role?: string;
    bio?: string;
    location?: string;
    followersCount?: number;
    followingCount?: number;
    postsCount?: number;
    isFollowing?: boolean;
  } } | null)?.author) || null;

  const [targetUser, setTargetUser] = useState<BackendUser | null>(null);
  const [profileStats, setProfileStats] = useState<BackendUserProfileStats>({});
  const [isFollowing, setIsFollowing] = useState(false);
  const [followPending, setFollowPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showFollowersList, setShowFollowersList] = useState(false);
  const [showFollowingList, setShowFollowingList] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadUser = async () => {
      if (!userId.trim()) {
        setTargetUser(null);
        setProfileStats({});
        setIsFollowing(false);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const response = await fetchUserProfile(userId);
        if (cancelled) return;

        setTargetUser(response?.user || null);
        setProfileStats(response?.stats || {});
        setIsFollowing(Boolean(response?.isFollowing));
      } catch {
        if (!cancelled) {
          setTargetUser(null);
          setProfileStats({});
          setIsFollowing(false);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadUser();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  const fallbackProfileImage =
    routeAuthor?.profileImage && routeAuthor.profileImage.trim().toLowerCase() !== "default-avatar.png"
      ? routeAuthor.profileImage
      : "";
  const displayName =
    targetUser?.profileDetail?.fullName ||
    targetUser?.fullName ||
    routeAuthor?.fullName ||
    targetUser?.username ||
    routeAuthor?.username ||
    "Author";
  const username = (targetUser?.username || routeAuthor?.username || "").trim();
  const email = targetUser?.email || routeAuthor?.email || "No email";
  const role = targetUser?.role || routeAuthor?.role || "user";
  const bio = targetUser?.profileDetail?.bio || routeAuthor?.bio || "No bio available.";
  const about = targetUser?.profileDetail?.aboutMe || "No about section available.";
  const location = targetUser?.profileDetail?.location || routeAuthor?.location || "";
  const birthDate = targetUser?.profileDetail?.birthDate
    ? new Date(targetUser.profileDetail.birthDate).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";
  const profileImage = getProfileImage(targetUser) || fallbackProfileImage;
  const followers = normalizeRelatedUsers(targetUser?.followers);
  const following = normalizeRelatedUsers(targetUser?.following);
  const targetUserId = targetUser?._id || targetUser?.id || routeAuthor?.id || userId;
  const isOwnProfile = Boolean(currentUser?.id && currentUser.id === targetUserId);
  const joinedDate = targetUser?.createdAt
    ? new Date(targetUser.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "";

  const postsCount = useMemo(() => {
    if (typeof profileStats.postsCount === "number") {
      return profileStats.postsCount;
    }

    if (typeof routeAuthor?.postsCount === "number") {
      return routeAuthor.postsCount;
    }

    return posts.filter((post) => post.authorId === userId).length;
  }, [posts, profileStats.postsCount, routeAuthor?.postsCount, userId]);

  const followersCount =
    typeof profileStats.followersCount === "number"
      ? profileStats.followersCount
      : typeof targetUser?.followersCount === "number"
        ? targetUser.followersCount
        : typeof routeAuthor?.followersCount === "number"
          ? routeAuthor.followersCount
        : followers.length;

  const followingCount =
    typeof profileStats.followingCount === "number"
      ? profileStats.followingCount
      : typeof targetUser?.followingCount === "number"
        ? targetUser.followingCount
        : typeof routeAuthor?.followingCount === "number"
          ? routeAuthor.followingCount
        : following.length;

  const handleFollowToggle = async () => {
    const targetId = targetUser?._id || targetUser?.id || userId;
    if (!targetId || followPending) return;

    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(targetId);
        setIsFollowing(false);
        setProfileStats((current) => ({
          ...current,
          followersCount: Math.max(0, (current.followersCount ?? followersCount) - 1),
        }));
        toast.success(`Unfollowed ${displayName}`);
      } else {
        await followUser(targetId);
        setIsFollowing(true);
        setProfileStats((current) => ({
          ...current,
          followersCount: (current.followersCount ?? followersCount) + 1,
        }));
        toast.success(`Following ${displayName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f7fb] text-slate-900 dark:bg-[#10131a] dark:text-[#e1e2eb]">
      <header className="fixed top-0 z-50 flex h-16 w-full items-center justify-between bg-white/80 px-4 shadow-sm shadow-emerald-900/5 backdrop-blur-xl dark:bg-[#10131a]/70 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="min-w-0">
            <p className="font-heading text-[1.75rem] italic leading-none tracking-tight text-slate-900 dark:text-[#f3f5f7]">Weg Blog</p>
            <p className="mt-1 truncate text-[11px] uppercase tracking-[0.32em] text-emerald-700/80 dark:text-[#8e9196]">
              User Detail
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => toast.message("Notifications are not wired yet.")}
            className="rounded-full p-2 text-slate-600 transition-colors hover:bg-emerald-50 dark:text-[#c4c6cc] dark:hover:bg-white/10"
            aria-label="Notifications"
          >
            <Bell className="h-5 w-5" />
          </button>
          <ThemeToggle />
          <button
            type="button"
            onClick={() => navigate("/profile")}
            className="rounded-full transition-transform hover:scale-105"
            aria-label="Open own profile"
          >
            <Avatar className="h-8 w-8 border border-slate-300 dark:border-white/10">
              <AvatarImage src={storage.getProfileImage() || undefined} alt={currentProfile?.fullName || currentUser?.username || "Profile"} />
              <AvatarFallback className="bg-slate-200 text-[9px] font-semibold text-slate-700 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                {(currentProfile?.fullName || currentUser?.username || "PR").slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
          </button>
        </div>
      </header>

      <main className="px-4 pb-10 pt-28 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-5xl space-y-8">
          <header>
            <h1 className="font-heading text-5xl font-bold tracking-tight md:text-6xl">User Detail</h1>
            <p className="mt-3 max-w-xl text-zinc-500 dark:text-[#c4c6cc]">
              Author profile fetched from the backend using the clicked author id.
            </p>
          </header>

          <section className="rounded-[28px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.22)]">
            {loading ? (
              <div className="py-12 text-center text-sm text-zinc-500 dark:text-[#c4c6cc]">Loading user detail...</div>
            ) : !targetUser && !routeAuthor ? (
              <div className="py-12 text-center text-sm text-zinc-500 dark:text-[#c4c6cc]">Could not load this user.</div>
            ) : (
              <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
                <div className="mx-auto h-28 w-28 overflow-hidden rounded-full border border-slate-200 bg-slate-100 dark:border-white/10 dark:bg-[#191c22] lg:mx-0">
                  {profileImage ? (
                    <img src={profileImage} alt={displayName} className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <User className="h-10 w-10 text-slate-400 dark:text-[#8e9196]" />
                    </div>
                  )}
                </div>

                <div className="flex-1 text-center lg:text-left">
                  {!targetUser ? (
                    <p className="mb-3 text-xs text-amber-600 dark:text-amber-400">
                      Backend user detail is unavailable right now, showing blog author data fallback.
                    </p>
                  ) : null}
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <h2 className="font-heading text-4xl font-bold text-slate-900 dark:text-[#e1e2eb]">{displayName}</h2>
                      <p className="mt-1 text-sm text-slate-600 dark:text-[#c4c6cc]">@{username}</p>
                    </div>

                    {!isOwnProfile && (
                      <Button
                        onClick={handleFollowToggle}
                        disabled={followPending}
                        className={cn(
                          "rounded-xl px-8 transition-all active:scale-95",
                          isFollowing
                            ? "border-slate-300 bg-transparent text-slate-900 hover:bg-slate-100 dark:border-white/10 dark:text-white"
                            : "bg-[#30cf69] text-[#052b12] hover:bg-[#4ae183]"
                        )}
                        variant={isFollowing ? "outline" : "default"}
                      >
                        {isFollowing ? "Following" : "Follow"}
                      </Button>
                    )}
                  </div>

                  <div className="mt-4 flex flex-wrap justify-center gap-3 text-xs text-slate-600 dark:text-[#c4c6cc] lg:justify-start">
                    <InfoPill icon={<Shield className="h-3 w-3" />} label={role} />
                    <InfoPill icon={<Mail className="h-3 w-3" />} label={email} />
                    {location ? <InfoPill icon={<MapPin className="h-3 w-3" />} label={location} /> : null}
                    {birthDate ? <InfoPill icon={<Cake className="h-3 w-3" />} label={birthDate} /> : null}
                    {joinedDate ? <InfoPill icon={<CalendarDays className="h-3 w-3" />} label={`Joined ${joinedDate}`} /> : null}
                  </div>

                  <p className="mt-5 max-w-2xl text-sm leading-7 text-slate-600 dark:text-[#c4c6cc]">
                    {bio}
                  </p>

                  <div className="mt-6 space-y-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-[#8e9196]">About</p>
                      <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-700 dark:text-[#d7d9e0]">
                        {about}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                      <InlineDetail label="Birth Date" value={birthDate || "No birth date"} />
                      <InlineDetail label="Joined" value={joinedDate || "Unknown"} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="rounded-[28px] bg-white p-6 shadow-[0_24px_70px_rgba(15,23,42,0.08)] dark:bg-[#1d2026] dark:shadow-[0_24px_70px_rgba(0,0,0,0.18)]">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Stories" value={`${postsCount}`} />
              <StatCard
                label="Followers"
                value={`${followersCount}`}
                onClick={() => setShowFollowersList(true)}
              />
              <StatCard
                label="Following"
                value={`${followingCount}`}
                onClick={() => setShowFollowingList(true)}
              />
              <StatCard label="Status" value="Active" />
            </div>
          </section>

        </div>
      </main>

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

function StatCard({
  label,
  value,
  onClick,
}: {
  label: string;
  value: string;
  onClick?: () => void;
}) {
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

function InlineDetail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[11px] uppercase tracking-[0.24em] text-slate-500 dark:text-[#8e9196]">{label}</p>
      <p className="mt-2 text-sm text-slate-800 dark:text-[#e1e2eb]">{value}</p>
    </div>
  );
}

function FollowListDialog({
  open,
  onClose,
  title,
  users,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  users: RelatedUser[];
}) {
  const navigate = useNavigate();

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0 dark:border-white/10 dark:bg-[#1d2026]">
        <DialogHeader className="border-b border-slate-100 p-6 dark:border-white/5">
          <DialogTitle className="text-xl font-heading font-bold">{title}</DialogTitle>
        </DialogHeader>
        <div className="max-h-[400px] overflow-y-auto p-2">
          {users.length === 0 ? (
            <div className="py-12 text-center text-zinc-500">
              <User className="mx-auto mb-3 h-12 w-12 opacity-20" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="space-y-1">
              {users.map((user) => (
                <div
                  key={user.id}
                  onClick={() => {
                    onClose();
                    navigate(`/user-detail/${user.id}`);
                  }}
                  className="flex cursor-pointer items-center justify-between rounded-xl p-3 transition-colors hover:bg-slate-50 dark:hover:bg-white/5"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.profileImage || undefined} alt={user.fullName} />
                      <AvatarFallback className="bg-slate-200 text-xs font-bold text-slate-600 dark:bg-[#272a31] dark:text-[#e1e2eb]">
                        {user.fullName.slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="text-sm font-bold">{user.fullName}</p>
                      <p className="text-xs text-zinc-500 dark:text-[#8e9196]">@{user.username}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="h-8 text-xs">
                    View
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default UserDetail;
