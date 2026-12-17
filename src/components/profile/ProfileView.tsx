import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { Bookmark, CalendarDays, Mail, MapPin, Pencil, Plus, Rss, Settings, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { PostTile } from "@/components/PostTile";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { EditPostModal } from "@/components/EditPostModal";
import { CreatePostModal } from "@/components/CreatePostModal";
import { EditProfileDialog, toDateInput, type EditableProfile } from "@/components/profile/EditProfileDialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  storage,
  type BackendPagination,
  type BackendUser,
  type BackendUserProfileStats,
  type Post,
} from "@/lib/storage";
import {
  deleteBlogPost,
  fetchUserProfile,
  fetchUserProfileByUsername,
  followUser,
  unfollowUser,
  useUserBlogs,
} from "@/lib/posts-api";
import { ApiError } from "@/lib/api/client";
import { profilePath } from "@/lib/utils";

const imageUrl = (value: unknown) => {
  const url =
    typeof value === "string"
      ? value.trim()
      : value && typeof value === "object"
        ? (value as { secure_url?: string; url?: string }).secure_url || (value as { url?: string }).url || ""
        : "";
  return url && url.toLowerCase() !== "default-avatar.png" ? url : "";
};

type RelatedUser = { id: string; username: string; fullName: string; profileImage: string };

const normalizeRelatedUsers = (value: unknown): RelatedUser[] =>
  Array.isArray(value)
    ? value
        .map((item): RelatedUser | null => {
          if (typeof item === "string") return { id: item, username: item, fullName: item, profileImage: "" };
          if (!item || typeof item !== "object") return null;
          const record = item as {
            _id?: string;
            id?: string;
            username?: string;
            profileDetail?: { fullName?: string; profilePic?: unknown } | null;
          };
          return {
            id: record._id || record.id || record.username || "unknown",
            username: record.username || "unknown",
            fullName: record.profileDetail?.fullName || record.username || "Unknown user",
            profileImage: imageUrl(record.profileDetail?.profilePic),
          };
        })
        .filter((item): item is RelatedUser => Boolean(item))
    : [];

const initialsOf = (name: string) => (name.trim() || "?").slice(0, 2).toUpperCase();
const formatJoined = (iso?: string) =>
  iso ? new Date(iso).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "";
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type ListKind = "followers" | "following";

interface ProfileViewProps {
  /** The backend ID of the person whose profile this is (needs login)... */
  userId?: string;
  /** ...or their username, for public /@username pages. */
  username?: string;
  /** Called with the loaded user, e.g. to fix the URL's capitalisation. */
  onLoaded?: (user: BackendUser) => void;
}

/**
 * A person's profile: details, counts, followers/following and published posts.
 * On your own profile it adds your email, Edit profile, Write a post, and Edit/Delete on your posts.
 */
export const ProfileView = ({ userId = "", username: usernameParam, onLoaded }: ProfileViewProps) => {
  const queryClient = useQueryClient();
  const { pathname: currentPath } = useLocation();
  const currentUser = storage.getUser();

  const [targetUser, setTargetUser] = useState<BackendUser | null>(null);
  const [stats, setStats] = useState<BackendUserProfileStats>({});
  const [isFollowing, setIsFollowing] = useState(false);
  const [followPending, setFollowPending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [resolvedId, setResolvedId] = useState(userId);
  const loggedIn = storage.getIsLoggedIn();
  const [lists, setLists] = useState<Record<ListKind, RelatedUser[]>>({ followers: [], following: [] });
  const [cursors, setCursors] = useState<Record<ListKind, BackendPagination>>({ followers: {}, following: {} });
  const [openList, setOpenList] = useState<ListKind | null>(null);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  const postsQuery = useUserBlogs(resolvedId || undefined);
  const posts = postsQuery.data ?? [];

  const fetchProfile = useCallback(
    async (after?: string | null) => {
      if (!usernameParam) return fetchUserProfile(userId, after);
      try {
        return await fetchUserProfileByUsername(usernameParam, after);
      } catch (error) {
        if (error instanceof ApiError && error.status === 404) setNotFound(true);
        return null;
      }
    },
    [userId, usernameParam]
  );

  const loadUser = useCallback(async () => {
    if (!userId.trim() && !usernameParam?.trim()) {
      setLoading(false);
      setLoadFailed(true);
      return;
    }
    setLoading(true);
    setLoadFailed(false);
    setNotFound(false);
    const response = await fetchProfile();
    if (!response?.user) {
      setTargetUser(null);
      setLoadFailed(true);
    } else {
      setTargetUser(response.user);
      setResolvedId(response.user._id || response.user.id || userId);
      onLoaded?.(response.user);
      setStats(response.stats ?? {});
      setIsFollowing(Boolean(response.isFollowing));
      setLists({
        followers: normalizeRelatedUsers(response.user.followers),
        following: normalizeRelatedUsers(response.user.following),
      });
      setCursors({
        followers: response.followersPagination ?? {},
        following: response.followingPagination ?? {},
      });
    }
    setLoading(false);
    // onLoaded is a notification only; don't refetch when its identity changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchProfile, userId, usernameParam]);

  useEffect(() => {
    void loadUser();
  }, [loadUser]);

  // The backend pages followers and following together; keep only the list that was asked for.
  const loadMore = async (kind: ListKind) => {
    const after = cursors[kind].nextcursor;
    if (!after) return;
    const response = await fetchProfile(after);
    if (!response?.user) {
      toast.error("More people didn't load. Try again.");
      return;
    }
    const more = normalizeRelatedUsers(response.user[kind]);
    setLists((current) => {
      const seen = new Set(current[kind].map((u) => u.id));
      return { ...current, [kind]: [...current[kind], ...more.filter((u) => !seen.has(u.id))] };
    });
    setCursors((current) => ({
      ...current,
      [kind]: (kind === "followers" ? response.followersPagination : response.followingPagination) ?? {},
    }));
  };

  const detail = targetUser?.profileDetail;
  const displayName = detail?.fullName?.trim() || targetUser?.username || "This writer";
  const username = targetUser?.username?.trim() || "";
  const bio = detail?.bio?.trim() || "";
  const about = detail?.aboutMe?.trim() || "";
  const location = detail?.location?.trim() || "";
  const joined = formatJoined(targetUser?.createdAt);
  const profileImage = imageUrl(detail?.profilePic);
  const targetUserId = targetUser?._id || targetUser?.id || userId;
  const isOwn = Boolean(currentUser?.id && currentUser.id === targetUserId);
  const email = isOwn ? currentUser?.email || "" : "";

  const postsCount = typeof stats.postsCount === "number" ? stats.postsCount : posts.length;
  const followersCount = typeof stats.followersCount === "number" ? stats.followersCount : lists.followers.length;
  const followingCount = typeof stats.followingCount === "number" ? stats.followingCount : lists.following.length;

  // Memoized so the edit dialog doesn't reset while the user types.
  const editable = useMemo<EditableProfile>(
    () => ({
      fullName: detail?.fullName || "",
      bio: detail?.bio || "",
      location: detail?.location || "",
      about: detail?.aboutMe || "",
      birthDate: toDateInput(detail?.birthDate),
      photo: imageUrl(detail?.profilePic),
    }),
    [detail]
  );

  const refreshPosts = () => void queryClient.invalidateQueries({ queryKey: ["blogs"] });

  const handleProfileSaved = (saved: BackendUser | null) => {
    if (saved?.profileDetail) {
      setTargetUser((current) => (current ? { ...current, profileDetail: saved.profileDetail } : current));
    } else {
      void loadUser();
    }
    refreshPosts(); // post cards show your name and photo
  };

  const handleFollowToggle = async () => {
    if (!targetUserId || followPending) return;
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(targetUserId);
        setIsFollowing(false);
        setStats((s) => ({ ...s, followersCount: Math.max(0, followersCount - 1) }));
        toast.success(`Unfollowed ${displayName}`);
      } else {
        await followUser(targetUserId);
        setIsFollowing(true);
        setStats((s) => ({ ...s, followersCount: followersCount + 1 }));
        toast.success(`Following ${displayName}`);
      }
    } catch {
      toast.error(isFollowing ? `Couldn't unfollow ${displayName}. Try again.` : `Couldn't follow ${displayName}. Try again.`);
    } finally {
      setFollowPending(false);
    }
  };

  const confirmDelete = async () => {
    if (!postToDelete || deleting) return;
    setDeleting(true);
    try {
      await deleteBlogPost(postToDelete.id);
      toast.success("Post deleted.");
      setStats((s) => ({ ...s, postsCount: Math.max(0, postsCount - 1) }));
      setPostToDelete(null);
      refreshPosts();
    } catch {
      toast.error("The post wasn't deleted. Try again.");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) return <ProfileSkeleton />;

  if (notFound) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
        <p className="font-medium">No one goes by @{usernameParam} here.</p>
        <p className="mt-1 text-sm text-muted-foreground">Check the spelling, or find writers on Explore.</p>
        <Button asChild variant="outline" className="mt-5">
          <Link to="/explore">Go to Explore</Link>
        </Button>
      </div>
    );
  }

  if (loadFailed || !targetUser) {
    return (
      <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
        <p className="font-medium">This profile didn't load.</p>
        <p className="mt-1 text-sm text-muted-foreground">Check your connection and try again.</p>
        <Button variant="outline" className="mt-5" onClick={() => void loadUser()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <>
      {/* Profile */}
      <section className="mt-6 rounded-2xl border border-border bg-card p-6 shadow-card sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
          <Avatar className="h-24 w-24 shrink-0 border-4 border-background shadow-md sm:h-28 sm:w-28">
            <AvatarImage src={profileImage || undefined} alt="" className="object-cover" />
            <AvatarFallback className="bg-accent font-heading text-2xl font-bold text-accent-foreground">
              {detail?.fullName || username ? initialsOf(displayName) : <User className="h-10 w-10" aria-hidden="true" />}
            </AvatarFallback>
          </Avatar>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-heading text-3xl font-extrabold leading-tight tracking-tight text-balance sm:text-4xl">
                  {displayName}
                </h1>
                {username && (
                  <p className="mt-1 flex items-center gap-3 text-muted-foreground">
                    @{username}
                    <a
                      href={`/rss/user/${encodeURIComponent(username)}`}
                      title={`RSS feed of ${displayName}'s posts`}
                      className="inline-flex items-center gap-1 text-xs font-medium hover:text-primary"
                    >
                      <Rss className="h-3.5 w-3.5" aria-hidden="true" /> RSS
                    </a>
                  </p>
                )}
              </div>

              {isOwn ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" onClick={() => setEditingProfile(true)}>
                    <Pencil className="h-4 w-4" />
                    Edit profile
                  </Button>
                  {/* The phone bottom bar has no room for these; the side menu has them too. */}
                  <Button variant="ghost" asChild className="lg:hidden">
                    <Link to="/saved">
                      <Bookmark className="h-4 w-4" />
                      Saved
                    </Link>
                  </Button>
                  <Button variant="ghost" asChild className="lg:hidden">
                    <Link to="/settings">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </Button>
                </div>
              ) : !loggedIn ? (
                <Button asChild className="min-w-28">
                  <Link
                    to="/signin"
                    state={{ reason: "auth-required", action: "follow this writer", from: currentPath }}
                  >
                    Sign in to follow
                  </Link>
                </Button>
              ) : (
                <Button
                  onClick={handleFollowToggle}
                  disabled={followPending}
                  variant={isFollowing ? "outline" : "default"}
                  aria-pressed={isFollowing}
                  className="min-w-28"
                >
                  {isFollowing ? "Following" : "Follow"}
                </Button>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.95rem]">
              <span>
                <strong className="font-bold">{postsCount}</strong>{" "}
                <span className="text-muted-foreground">{postsCount === 1 ? "post" : "posts"}</span>
              </span>
              <button type="button" onClick={() => setOpenList("followers")} className="rounded hover:underline">
                <strong className="font-bold">{followersCount}</strong>{" "}
                <span className="text-muted-foreground">{followersCount === 1 ? "follower" : "followers"}</span>
              </button>
              <button type="button" onClick={() => setOpenList("following")} className="rounded hover:underline">
                <strong className="font-bold">{followingCount}</strong> <span className="text-muted-foreground">following</span>
              </button>
            </div>

            {(location || joined || email) && (
              <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
                {location && (
                  <li className="flex items-center gap-1.5">
                    <MapPin className="h-4 w-4" aria-hidden="true" />
                    {location}
                  </li>
                )}
                {joined && (
                  <li className="flex items-center gap-1.5">
                    <CalendarDays className="h-4 w-4" aria-hidden="true" />
                    Joined {joined}
                  </li>
                )}
                {email && (
                  <li className="flex items-center gap-1.5" title="Only you can see your email">
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    {email} <span className="text-xs">(only you)</span>
                  </li>
                )}
              </ul>
            )}

            {bio ? (
              <p className="mt-5 max-w-2xl font-serif text-[1.0625rem] leading-relaxed text-foreground/90">{bio}</p>
            ) : (
              isOwn && (
                <button type="button" onClick={() => setEditingProfile(true)} className="mt-5 text-sm font-semibold text-primary hover:underline">
                  Add a bio so readers know who you are
                </button>
              )
            )}
          </div>
        </div>

        {about && (
          <div className="mt-6 border-t border-border pt-6 sm:pl-[8.5rem]">
            <h2 className="font-heading text-lg font-bold">About</h2>
            <p className="prose-weg mt-2 whitespace-pre-wrap text-foreground/90">{about}</p>
          </div>
        )}
      </section>

      {/* Posts */}
      <section className="mt-10" aria-labelledby="posts-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="posts-heading" className="font-heading text-2xl font-bold tracking-tight">
            {isOwn ? "Your posts" : `Posts by ${displayName}`}
          </h2>
          {isOwn && (
            <CreatePostModal
              onCreated={() => {
                refreshPosts();
                void loadUser();
              }}
              trigger={
                <Button>
                  <Plus className="h-4 w-4" />
                  Write a post
                </Button>
              }
            />
          )}
        </div>

        {postsQuery.isLoading ? (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="overflow-hidden rounded-xl border border-border bg-card">
                <Skeleton className="aspect-[16/9] w-full rounded-none" />
                <div className="space-y-3 p-5">
                  <Skeleton className="h-5 w-4/5" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : postsQuery.isError ? (
          <div className="mt-5 rounded-xl border border-dashed border-border p-10 text-center">
            <p className="font-medium">Posts didn't load.</p>
            <button type="button" onClick={() => void postsQuery.refetch()} className="mt-2 text-sm font-semibold text-primary hover:underline">
              Try again
            </button>
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-5 rounded-xl border border-dashed border-border p-10 text-center">
            <p className="font-medium">
              {isOwn ? "You haven't published anything yet." : `${displayName} hasn't published anything yet.`}
            </p>
            {isOwn && <p className="mt-1 text-sm text-muted-foreground">Use “Write a post” to share your first one.</p>}
          </div>
        ) : (
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            {posts.map((post) => (
              <PostTile
                key={post.id}
                post={post}
                onOpen={setSelectedPost}
                actions={
                  isOwn ? (
                    <>
                      <Button type="button" size="sm" variant="outline" onClick={() => setEditingPost(post)}>
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPostToDelete(post)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </>
                  ) : undefined
                }
              />
            ))}
          </div>
        )}
      </section>

      <FollowListDialog
        open={openList !== null}
        onClose={() => setOpenList(null)}
        title={
          openList === "following"
            ? isOwn ? "People you follow" : `${displayName} follows`
            : isOwn ? "Your followers" : `${displayName}'s followers`
        }
        emptyText={openList === "following" ? "Not following anyone yet." : "No followers yet."}
        users={openList ? lists[openList] : []}
        total={openList === "following" ? followingCount : followersCount}
        hasMore={Boolean(openList && cursors[openList].hasnextpage)}
        onLoadMore={() => (openList ? loadMore(openList) : Promise.resolve())}
      />

      <ReadMoreModal post={selectedPost} open={!!selectedPost} onOpenChange={(open) => !open && setSelectedPost(null)} />

      {isOwn && (
        <>
          <EditProfileDialog
            open={editingProfile}
            onOpenChange={setEditingProfile}
            initial={editable}
            username={username}
            onSaved={handleProfileSaved}
          />

          <EditPostModal
            post={editingPost}
            open={!!editingPost}
            onOpenChange={(open) => !open && setEditingPost(null)}
            onSaved={refreshPosts}
          />

          <AlertDialog open={!!postToDelete} onOpenChange={(open) => !open && !deleting && setPostToDelete(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="font-heading text-xl">Delete this post?</AlertDialogTitle>
                <AlertDialogDescription>
                  “{postToDelete?.title}” will be removed for good, with its likes and comments. This can't be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>Keep post</AlertDialogCancel>
                <AlertDialogAction
                  onClick={(event) => {
                    event.preventDefault(); // close only after the delete finishes
                    void confirmDelete();
                  }}
                  disabled={deleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleting ? "Deleting…" : "Delete post"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </>
  );
};

function ProfileSkeleton() {
  return (
    <div className="mt-6 rounded-2xl border border-border bg-card p-6 sm:p-8" aria-label="Loading profile">
      <div className="flex flex-col gap-6 sm:flex-row">
        <Skeleton className="h-24 w-24 rounded-full sm:h-28 sm:w-28" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-9 w-1/2" />
          <Skeleton className="h-4 w-1/4" />
          <Skeleton className="h-4 w-2/5" />
          <Skeleton className="h-16 w-full max-w-xl" />
        </div>
      </div>
    </div>
  );
}

function FollowListDialog({
  open,
  onClose,
  title,
  emptyText,
  users,
  total,
  hasMore,
  onLoadMore,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  emptyText: string;
  users: RelatedUser[];
  total: number;
  hasMore: boolean;
  onLoadMore: () => Promise<void>;
}) {
  const navigate = useNavigate();
  const [loadingMore, setLoadingMore] = useState(false);

  const handleLoadMore = async () => {
    setLoadingMore(true);
    try {
      await onLoadMore();
    } finally {
      setLoadingMore(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-md gap-0 overflow-hidden p-0">
        <DialogHeader className="border-b border-border px-6 py-5">
          <DialogTitle className="font-heading text-xl font-bold">{title}</DialogTitle>
          <p className="text-sm text-muted-foreground">{plural(total, "person", "people")}</p>
        </DialogHeader>
        <div className="max-h-[420px] overflow-y-auto p-2">
          {users.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              <User className="mx-auto mb-3 h-10 w-10 opacity-30" aria-hidden="true" />
              <p>{emptyText}</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {users.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      navigate(profilePath(user));
                    }}
                    className="flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover:bg-secondary"
                  >
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={user.profileImage || undefined} alt="" />
                      <AvatarFallback className="bg-secondary text-xs font-bold text-foreground">{initialsOf(user.fullName)}</AvatarFallback>
                    </Avatar>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{user.fullName}</span>
                      <span className="block truncate text-xs text-muted-foreground">@{user.username}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {hasMore && (
            <div className="p-2">
              <Button variant="outline" className="w-full" onClick={() => void handleLoadMore()} disabled={loadingMore}>
                {loadingMore ? "Loading…" : "Load more"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
