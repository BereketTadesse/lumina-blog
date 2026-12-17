import { toPlainExcerpt } from "@/lib/markdown";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { EditPostModal } from "@/components/EditPostModal";
import { AppLayout } from "@/components/layout/AppLayout";
import { TrendingAside } from "@/components/layout/TrendingAside";
import { SaveButton } from "@/components/SaveButton";
import { CommentItem } from "@/components/CommentItem";
import { BlogImage } from "@/components/BlogImage";
import { Post, storage } from "@/lib/storage";
import { deleteBlogPost, fetchCommentsByPost, incrementBlogShare, toggleBlogDislike, updateBlogPost, useBlogs, useDraftBlogs, useSearchBlogs, useUserBlogs, useFollowingFeed, toggleBlogLike, createBlogComment, createBlogCommentReply, deleteBlogComment, extractCreatedComment, updateBlogComment, followUser, unfollowUser } from "@/lib/posts-api";
import { INTERACTIONS_UPDATED_EVENT, interactions, type PostInteractions, FOLLOW_UPDATED_EVENT, type FollowUpdatedDetail } from "@/lib/interactions";
import { useQueryClient } from "@tanstack/react-query";
import { useDebounce } from "@/hooks/use-debounce";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn, createPostShareUrl, profilePath } from "@/lib/utils";
import { Ellipsis, Heart, MessageCircle, Send, Share2, ThumbsDown, ThumbsUp, Trash2, Eye } from "lucide-react";
import { toast } from "sonner";
import { authApi } from "@/lib/api/auth";

const Dashboard = () => {
  const queryClient = useQueryClient();
  const storedUser = storage.getUser();
  // The view lives in the URL (?view=mine, ?view=following) so menus and tabs can link to it.
  const [searchParams] = useSearchParams();
  const viewParam = searchParams.get("view");
  const view: "all" | "mine" | "following" =
    viewParam === "mine" ? "mine" : viewParam === "following" ? "following" : "all";
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [editingPost, setEditingPost] = useState<Post | null>(null);
  const [postToDelete, setPostToDelete] = useState<Post | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [allSearch, setAllSearch] = useState("");
  const [mineSearch, setMineSearch] = useState("");
  const [mineTab, setMineTab] = useState<"published" | "drafts">("published");
  const [userId, setUserId] = useState(storedUser?.id);
  const [, setInteractionVersion] = useState(0);
  const allBlogsQuery = useBlogs();
  const myBlogsQuery = useUserBlogs(userId);
  const myDraftsQuery = useDraftBlogs(userId || "");

  const debouncedAllSearch = useDebounce(allSearch, 500);
  const searchQuery = useSearchBlogs(debouncedAllSearch);

  useEffect(() => {
    if (storedUser?.id) {
      setUserId(storedUser.id);
      return;
    }

    if (!storage.getIsLoggedIn()) {
      return;
    }

    let cancelled = false;

    const syncUserId = async () => {
      try {
        const data = await authApi.me();
        const backendUser = data?.user;
        const resolvedId = backendUser?._id || backendUser?.id;

        if (!resolvedId || cancelled) return;

        storage.hydrateUserFromBackend(
          {
            ...backendUser,
            _id: resolvedId,
            username: backendUser.username || storedUser?.username || "",
            email: backendUser.email || storedUser?.email || "",
            role: backendUser.role || storedUser?.role || "user",
          },
          storedUser?.email || ""
        );
        setUserId(resolvedId);
      } catch {
        // Keep the dashboard usable even if /me fails.
      }
    };

    void syncUserId();

    return () => {
      cancelled = true;
    };
  }, [storedUser?.email, storedUser?.id, storedUser?.role, storedUser?.username]);

  useEffect(() => {
    const handleInteractionsUpdated = () => {
      setInteractionVersion((current) => current + 1);
    };

    window.addEventListener(INTERACTIONS_UPDATED_EVENT, handleInteractionsUpdated as EventListener);

    return () => {
      window.removeEventListener(INTERACTIONS_UPDATED_EVENT, handleInteractionsUpdated as EventListener);
    };
  }, []);

  const activeQuery =
    view === "mine"
      ? mineTab === "published"
        ? myBlogsQuery
        : myDraftsQuery
      : debouncedAllSearch
        ? searchQuery
        : allBlogsQuery;
  const posts = activeQuery.data ?? [];
  const isLoading = activeQuery.isLoading || (view === "mine" && !userId);
  const isError = activeQuery.isError;

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["blogs"] });
  }, [queryClient]);

  const handleDeletePost = useCallback(async (post: Post) => {
    setPostToDelete(post);
  }, []);

  const confirmDeletePost = async () => {
    if (!postToDelete || !userId) return;

    try {
      setDeletingId(postToDelete.id);
      await deleteBlogPost(postToDelete.id);
      toast.success("Story removed successfully.");
      setPostToDelete(null);
      refresh();
    } catch (err) {
      toast.error("Failed to delete post.");
    } finally {
      setDeletingId(null);
    }
  };

  const handlePublishPost = async (post: Post) => {
    try {
      setPublishingId(post.id);
      await updateBlogPost(post.id, {
        status: "published",
      });
      toast.success("Post published!");
      refresh();
    } catch (err) {
      console.error("Failed to publish post:", err);
      toast.error("Failed to publish post.");
    } finally {
      setPublishingId(null);
    }
  };


  const visibleAllPosts = useMemo(() => {
    if (view !== "all") return [];

    if (!debouncedAllSearch) return posts;

    return posts; // Results already filtered by the backend in searchQuery
  }, [debouncedAllSearch, posts, view]);
  const visibleMinePosts = useMemo(() => {
    if (view !== "mine") {
      return [];
    }

    const query = mineSearch.trim().toLowerCase();
    if (!query) {
      return posts;
    }

    return posts.filter((post) => {
      const haystacks = [post.title, post.content, post.excerpt, ...(post.tags ?? [])];
      return haystacks.some((value) => value.toLowerCase().includes(query));
    });
  }, [mineSearch, mineTab, posts, view]);

  return (
    <AppLayout
      search={
        view === "following"
          ? undefined
          : {
              value: view === "all" ? allSearch : mineSearch,
              onChange: (value) => (view === "all" ? setAllSearch(value) : setMineSearch(value)),
              placeholder: view === "all" ? "Search posts" : "Search your posts",
            }
      }
      aside={<TrendingAside />}
    >
              <div>
                {view === "following" ? (
                  <>
                    <FeedHeader view="following" />
                    <FollowingFeed onOpen={setSelectedPost} />
                  </>
                ) : view === "all" ? (
                  <>
                    <FeedHeader view="all" />

                    <div className="space-y-16">
                      {isLoading ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          Loading posts...
                        </div>
                      ) : isError ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          We could not load posts right now.
                        </div>
                      ) : visibleAllPosts.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-zinc-200 bg-white p-12 text-center text-zinc-500 dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          No posts match your search.
                        </div>
                      ) : (
                        <>
                          {visibleAllPosts[0] && <FeedFeatureCard post={visibleAllPosts[0]} onOpen={setSelectedPost} />}
                          {visibleAllPosts[1] && <FeedStandardCard post={visibleAllPosts[1]} onOpen={setSelectedPost} />}
                          {visibleAllPosts[2] && <FeedVisualCard post={visibleAllPosts[2]} onOpen={setSelectedPost} />}
                          {visibleAllPosts.slice(3).map((post) => (
                            <FeedStandardCard key={post.id} post={post} onOpen={setSelectedPost} compact />
                          ))}
                        </>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <header className="mb-10">
                      <h1 className="font-heading text-4xl font-bold text-slate-900 dark:text-[#eceef5]">My Posts</h1>
                      <p className="mt-3 max-w-xl text-zinc-500 dark:text-[#c5cadb]">
                        Manage your published stories from the same workspace shell. Search, edit, and review performance without leaving the feed.
                      </p>
                    </header>

                    <nav className="mb-8 flex w-fit gap-2 rounded-full bg-slate-200 p-1 dark:bg-[#171b38]">
                      <button
                        type="button"
                        onClick={() => setMineTab("published")}
                        className={cn(
                          "rounded-full px-6 py-2 text-sm font-bold tracking-wide transition-all",
                          mineTab === "published" ? "bg-[#5cc79f] text-[#06382a]" : "text-slate-600 hover:bg-white dark:text-[#c5cadb] dark:hover:bg-[#1c2142]"
                        )}
                      >
                        Published
                      </button>
                      <button
                        type="button"
                        onClick={() => setMineTab("drafts")}
                        className={cn(
                          "rounded-full px-6 py-2 text-sm font-bold tracking-wide transition-all",
                          mineTab === "drafts" ? "bg-[#5cc79f] text-[#06382a]" : "text-slate-600 hover:bg-white dark:text-[#c5cadb] dark:hover:bg-[#1c2142]"
                        )}
                      >
                        Drafts
                      </button>
                    </nav>

                    <section className="space-y-6">
                      {isLoading ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          Loading posts...
                        </div>
                      ) : isError ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          We could not load your posts right now.
                        </div>
                      ) : visibleMinePosts.length === 0 ? (
                        <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-600 shadow-sm dark:border-white/10 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                          {posts.length === 0 
                            ? (mineTab === "drafts" ? "You have no drafts yet." : "You have not published any posts yet.")
                            : (mineTab === "drafts" ? "No drafts match your search." : "No posts match your search.")
                          }
                        </div>
                      ) : (
                        visibleMinePosts.map((post) => (
                          <MyPostCard
                            key={post.id}
                            post={post}
                            deleting={deletingId === post.id}
                            isDraft={mineTab === "drafts"}
                            onPublish={() => handlePublishPost(post)}
                            onOpen={setSelectedPost}
                            onEdit={setEditingPost}
                            onDelete={handleDeletePost}
                          />
                        ))
                      )}
                    </section>
                  </>
                )}
              </div>


      <ReadMoreModal
        post={selectedPost}
        open={!!selectedPost}
        onOpenChange={(open) => !open && setSelectedPost(null)}
      />

      <EditPostModal
        post={editingPost}
        open={!!editingPost}
        onOpenChange={(open) => !open && setEditingPost(null)}
        onSaved={refresh}
      />

      <AlertDialog open={!!postToDelete} onOpenChange={(open) => !open && setPostToDelete(null)}>
        <AlertDialogContent className="border-white/10 bg-[#171b38] text-[#eceef5] sm:max-w-lg">
          <AlertDialogHeader className="space-y-4 text-left">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-500/10 text-red-300">
              <Trash2 className="h-6 w-6" />
            </div>
            <div>
              <AlertDialogTitle className="font-heading text-3xl leading-tight text-[#eceef5]">
                Remove this story?
              </AlertDialogTitle>
              <AlertDialogDescription className="mt-2 text-sm leading-7 text-[#c5cadb]">
                This post will disappear from your dashboard and readers will no longer be able to open it.
              </AlertDialogDescription>
            </div>
          </AlertDialogHeader>

          {postToDelete && (
            <div className="rounded-[20px] border border-white/8 bg-[#121630] p-5">
              <p className="text-xs tracking-[0.24em] text-[#a0a6bd]">Selected Post</p>
              <h3 className="mt-3 font-heading text-xl leading-snug text-[#eceef5]">{postToDelete.title}</h3>
              <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#c5cadb]">{toPlainExcerpt(postToDelete.content, 200)}</p>
            </div>
          )}

          <AlertDialogFooter className="sm:justify-end">
            <AlertDialogCancel className="rounded-2xl border-white/10 bg-transparent text-[#eceef5] hover:bg-white/5 hover:text-white">
              Keep It
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDeletePost}
              className="rounded-2xl bg-red-600 text-white hover:bg-red-500"
            >
              {postToDelete && deletingId === postToDelete.id ? "Removing..." : "Yes, Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

export default Dashboard;

/** Heading plus the All posts / Following switch for the home feed. */
function FeedHeader({ view }: { view: "all" | "following" }) {
  const tabs = [
    { key: "all", label: "All posts", to: "/dashboard" },
    { key: "following", label: "Following", to: "/dashboard?view=following" },
  ] as const;

  return (
    <header className="mb-12">
      <h1 className="mb-4 font-heading text-5xl font-bold text-foreground">
        {view === "following" ? "Following" : "Curated Insights"}
      </h1>
      <p className="max-w-xl text-muted-foreground">
        {view === "following"
          ? "New posts from the writers you follow, newest first."
          : "A selection of the most thought-provoking narratives from the Weg community, curated for clarity and depth."}
      </p>
      <nav aria-label="Feed" className="mt-6 flex w-fit gap-1 rounded-lg bg-secondary p-1">
        {tabs.map((tab) => (
          <Link
            key={tab.key}
            to={tab.to}
            aria-current={view === tab.key ? "page" : undefined}
            className={cn(
              "rounded-md px-4 py-1.5 text-sm font-semibold transition-colors",
              view === tab.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

/** Posts from followed writers, newest first, loaded 10 at a time. */
function FollowingFeed({ onOpen }: { onOpen: (post: Post) => void }) {
  const { data, isLoading, isError, refetch, fetchNextPage, hasNextPage, isFetchingNextPage } = useFollowingFeed();
  const posts = data?.pages.flatMap((page) => page.posts) ?? [];
  const box = "rounded-2xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground";

  if (isLoading) return <div className={box}>Loading posts...</div>;

  if (isError) {
    return (
      <div className={box}>
        <p>Posts from people and topics you follow didn't load.</p>
        <Button variant="outline" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (posts.length === 0) {
    return (
      <div className={box}>
        <p className="font-medium text-foreground">Nothing from people or topics you follow yet.</p>
        <p className="mt-1 text-sm">Follow writers or topics to see their posts here.</p>
        <Button asChild className="mt-5">
          <Link to="/explore">Find writers and topics on Explore</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-16">
      {posts.map((post) => (
        <FeedStandardCard key={post.id} post={post} onOpen={onOpen} compact />
      ))}
      {hasNextPage && (
        <div className="text-center">
          <Button variant="outline" onClick={() => fetchNextPage()} disabled={isFetchingNextPage}>
            {isFetchingNextPage ? "Loading..." : "Load more"}
          </Button>
        </div>
      )}
    </div>
  );
}

const formatCompactNumber = (value: number) => {
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}K`;
  }

  return `${value}`;
};

const getDisplayCommentCount = (post: Post) =>
  Math.max(post.commentsCount ?? 0, interactions.get(post.id).commentsCount ?? 0);

const getAuthorMeta = (post: Post) => {
  const authorUsername = (post.authorUsername || "").trim();
  const profile = storage.getUserProfile(authorUsername);
  const authorName = (post.authorFullName || profile?.fullName || authorUsername).trim();
  const authorImage = post.authorProfileImage || profile?.profileImage || undefined;
  const authorId = post.authorId || "";
  const initials = authorName.slice(0, 2).toUpperCase();

  return { authorName, authorImage, initials, authorId };
};

function InlineComments({ postId, comments, loading, onUpdate }: { postId: string; comments: PostInteractions["comments"]; loading: boolean; onUpdate: (data: PostInteractions) => void }) {
  const currentUser = storage.getUser();
  const currentUsername = currentUser?.username;
  const currentUserId = currentUser?.id;
  const currentUserProfile = currentUsername ? storage.getUserProfile(currentUsername) : null;
  const currentDisplayName = currentUserProfile?.fullName || currentUsername || "Anonymous";
  const currentAvatar = currentUserProfile?.profileImage || undefined;
  const currentInitials = currentDisplayName.slice(0, 2).toUpperCase();

  const [commentText, setCommentText] = useState("");
  const [commentPending, setCommentPending] = useState(false);
  const [commentActionId, setCommentActionId] = useState<string | null>(null);

  const handleComment = async () => {
    if (!commentText.trim()) return;
    if (commentPending) return;

    const nextComment = commentText.trim();
    try {
      setCommentPending(true);
      const response = await createBlogComment(postId, nextComment);
      const createdComment = extractCreatedComment(response);
      const nextData = interactions.addComment(
        postId,
        currentDisplayName,
        nextComment,
        currentUsername,
        undefined,
        currentUserId,
        createdComment?.id
      );
      onUpdate(nextData);
      setCommentText("");
      toast.success("Comment posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post comment.");
    } finally {
      setCommentPending(false);
    }
  };

  const handleCommentReply = async (parentCommentId: string, text: string) => {
    if (!text.trim()) return;
    if (commentPending) return;

    const nextReply = text.trim();
    try {
      setCommentPending(true);
      setCommentActionId(parentCommentId);
      const response = await createBlogCommentReply(postId, parentCommentId, nextReply);
      const createdReply = extractCreatedComment(response);
      const nextData = interactions.addComment(
        postId,
        currentDisplayName,
        nextReply,
        currentUsername,
        parentCommentId,
        currentUserId,
        createdReply?.id
      );
      onUpdate(nextData);
      toast.success("Reply posted.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to post reply.");
    } finally {
      setCommentPending(false);
      setCommentActionId(null);
    }
  };

  const handleCommentSave = async (commentId: string, text: string) => {
    const previous = interactions.get(postId);
    try {
      setCommentActionId(commentId);
      const nextData = interactions.updateComment(postId, commentId, text);
      onUpdate(nextData);
      await updateBlogComment(commentId, text);
      toast.success("Comment updated.");
    } catch (error) {
      onUpdate(previous);
      const message = error instanceof Error ? error.message : "Failed to update comment.";
      console.error("Failed to update comment", { commentId, postId, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  const handleCommentDelete = async (commentId: string) => {
    const previous = interactions.get(postId);
    try {
      setCommentActionId(commentId);
      const nextData = interactions.deleteComment(postId, commentId);
      onUpdate(nextData);
      await deleteBlogComment(commentId);
      toast.success("Comment deleted.");
    } catch (error) {
      onUpdate(previous);
      const message = error instanceof Error ? error.message : "Failed to delete comment.";
      console.error("Failed to delete comment", { commentId, postId, message, error });
      toast.error(message);
      throw error instanceof Error ? error : new Error(message);
    } finally {
      setCommentActionId(null);
    }
  };

  return (
    <div className="space-y-4 border-t border-slate-200 bg-slate-50/80 p-5 dark:border-white/5 dark:bg-[#171b38]">
      {loading && (
        <p className="text-sm text-slate-500 dark:text-[#a0a6bd]">Loading comments...</p>
      )}

      {comments.length > 0 ? (
        <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
          {comments.map((comment) => (
            <CommentItem
              key={comment.id}
              comment={comment}
              currentUsername={currentUsername}
              currentUserId={currentUserId}
              activeCommentId={commentActionId}
              replyPending={commentPending}
              onReply={handleCommentReply}
              onSave={handleCommentSave}
              onDelete={handleCommentDelete}
            />
          ))}
        </div>
      ) : (
        !loading && (
          <p className="text-sm text-slate-500 dark:text-[#a0a6bd]">No comments yet.</p>
        )
      )}

      <div className="rounded-[24px] border border-slate-200 bg-white p-2 shadow-sm dark:border-white/10 dark:bg-[#1c2142]">
        <div className="flex items-center gap-2">
          <Avatar className="h-9 w-9 border border-slate-200 dark:border-white/10">
            <AvatarImage src={currentAvatar} alt={currentDisplayName} />
            <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700 dark:bg-[#262c50] dark:text-[#eceef5]">
              {currentInitials}
            </AvatarFallback>
          </Avatar>
          <Input
            value={commentText}
            onChange={(e) => setCommentText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleComment()}
            placeholder="Write a comment..."
            disabled={commentPending}
            className="h-10 rounded-full border-none bg-slate-100/50 text-sm shadow-none focus-visible:ring-1 dark:bg-[#171b38]/50"
          />
          <button
            onClick={handleComment}
            disabled={!commentText.trim() || commentPending}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 transition-colors hover:bg-emerald-100 disabled:opacity-50 dark:bg-emerald-500/10 dark:text-emerald-500 dark:hover:bg-emerald-500/20"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}


function FeedFeatureCard({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const navigate = useNavigate();
  const { authorName, authorImage, initials, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.includes(authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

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
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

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

  useEffect(() => {
    if (!showComments || commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            commentsCount: interactions.get(post.id).commentsCount,
            comments,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.id, showComments]);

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
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(27,33,64,0.08)] dark:border-white/5 dark:bg-[#1c2142] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <button type="button" onClick={() => onOpen(post)} className="relative block aspect-[21/9] w-full overflow-hidden bg-slate-100 dark:bg-[#171b38]">
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          priority
        />
        <div className="absolute bottom-5 left-5">
          <span className="rounded-full bg-[#1f8a66] px-4 py-1.5 text-xs font-bold text-white shadow-sm">
            {post.tags[0] || "Feature"}
          </span>
        </div>
      </button>

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-9 w-9 border border-zinc-200 dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#262c50] dark:text-[#eceef5]">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-xs tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} min read
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-xs font-bold",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className="font-heading text-[2.25rem] font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#eceef5]">
            {post.title}
          </h2>
        </button>
        <p className="mt-4 text-lg leading-8 text-slate-600 dark:text-[#c5cadb]">{post.excerpt}</p>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>

          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>

          <span className="flex items-center gap-1" title="Views">
            <Eye size={18} aria-hidden="true" />
            <span>{(post.views ?? 0).toLocaleString()} {post.views === 1 ? "view" : "views"}</span>
          </span>

          <SaveButton postId={post.id} className="ml-auto" />
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}

function FeedStandardCard({ post, onOpen, compact = false }: { post: Post; onOpen: (post: Post) => void; compact?: boolean }) {
  const navigate = useNavigate();
  const { authorName, authorImage, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.includes(authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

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
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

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

  useEffect(() => {
    if (!showComments || commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            commentsCount: interactions.get(post.id).commentsCount,
            comments,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.id, showComments]);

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
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(27,33,64,0.08)] dark:border-white/5 dark:bg-[#1c2142] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <button
        type="button"
        onClick={() => onOpen(post)}
        className={cn(
          "relative block w-full overflow-hidden bg-slate-100 dark:bg-[#171b38]",
          compact ? "aspect-[18/9]" : "aspect-[21/9]"
        )}
      >
        <BlogImage
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute bottom-5 left-5">
          <span className="rounded-full bg-[#1f8a66] px-4 py-1.5 text-xs font-bold text-white shadow-sm">
            {post.tags[0] || "Editorial"}
          </span>
        </div>
      </button>

      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-8 w-8 border border-white dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#262c50] dark:text-[#eceef5]">
                {authorName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-xs tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} min read
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-xs font-bold",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>

        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className={cn("font-heading font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#eceef5]", compact ? "text-[2rem]" : "text-[2.2rem]")}>
            {post.title}
          </h2>
        </button>
        <p className="mt-4 text-base leading-8 text-slate-600 dark:text-[#c5cadb]">{post.excerpt}</p>

        <div className="mt-7 flex flex-wrap items-center gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>
          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>

          <span className="flex items-center gap-1" title="Views">
            <Eye size={18} aria-hidden="true" />
            <span>{(post.views ?? 0).toLocaleString()} {post.views === 1 ? "view" : "views"}</span>
          </span>

          <SaveButton postId={post.id} className="ml-auto" />
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}

function FeedVisualCard({ post, onOpen }: { post: Post; onOpen: (post: Post) => void }) {
  const navigate = useNavigate();
  const { authorName, authorImage, authorId } = getAuthorMeta(post);
  const user = storage.getUser();
  const isOwnPost = user?.username === post.authorUsername;
  const [isFollowing, setIsFollowing] = useState(() => {
    if (!user?.following || !authorId) return false;
    return user.following.includes(authorId);
  });
  const [followPending, setFollowPending] = useState(false);

  useEffect(() => {
    const handleFollowUpdate = (e: Event) => {
      const detail = (e as CustomEvent<FollowUpdatedDetail>).detail;
      if (detail.authorId === authorId) {
        setIsFollowing(detail.isFollowing);
      }
    };

    window.addEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
    return () => window.removeEventListener(FOLLOW_UPDATED_EVENT, handleFollowUpdate);
  }, [authorId]);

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
  const [showComments, setShowComments] = useState(false);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const likesDisplay = interaction.likes;
  const commentCount = interaction.commentsCount;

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

  useEffect(() => {
    if (!showComments || commentsLoaded) {
      return;
    }

    let cancelled = false;

    const loadComments = async () => {
      try {
        setCommentsLoading(true);
        const comments = await fetchCommentsByPost(post.id);
        if (cancelled) return;

        setInteraction(
          interactions.syncCounts(post.id, {
            commentsCount: interactions.get(post.id).commentsCount,
            comments,
          })
        );
        setCommentsLoaded(true);
      } catch {
        if (!cancelled) {
          setCommentsLoaded(true);
        }
      } finally {
        if (!cancelled) {
          setCommentsLoading(false);
        }
      }
    };

    void loadComments();

    return () => {
      cancelled = true;
    };
  }, [commentsLoaded, post.id, showComments]);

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
      toast.error(error instanceof Error ? error.message : "Failed to update like.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleDislike = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (reactionPending) return;

    const previous = interactions.get(post.id);
    const optimistic = interactions.toggleDislike(post.id);
    setInteraction(optimistic);
    setReactionPending(true);

    try {
      if (previous.userDisliked !== optimistic.userDisliked) {
        const dislikes = await toggleBlogDislike(post.id);
        if (typeof dislikes === "number") {
          setInteraction(
            interactions.syncCounts(post.id, {
              dislikes,
              userLiked: optimistic.userLiked,
              userDisliked: optimistic.userDisliked,
            })
          );
        }
      }
    } catch (error) {
      interactions.set(post.id, previous);
      setInteraction(previous);
      toast.error(error instanceof Error ? error.message : "Failed to update reaction.");
    } finally {
      setReactionPending(false);
    }
  };

  const handleShare = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(createPostShareUrl(post));
      toast.success("Link copied to clipboard!");
      const optimistic = interactions.incrementShares(post.id);
      setInteraction(optimistic);
      if (post.id && !post.id.startsWith("remote-post-")) {
        const shares = await incrementBlogShare(post.id);
        if (typeof shares === "number") {
          setInteraction(interactions.syncCounts(post.id, { shares }));
        }
      }
    } catch {
      toast.error("Could not copy link");
    }
  };

  const handleFollow = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (followPending || !authorId) return;
    
    setFollowPending(true);
    try {
      if (isFollowing) {
        await unfollowUser(authorId);
        setIsFollowing(false);
        toast.success(`Unfollowed ${authorName}`);
      } else {
        await followUser(authorId);
        setIsFollowing(true);
        toast.success(`Following ${authorName}`);
      }
    } catch {
      toast.error("Failed to update follow status.");
    } finally {
      setFollowPending(false);
    }
  };

  return (
    <article className="group overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_24px_70px_rgba(27,33,64,0.08)] dark:border-white/5 dark:bg-[#1c2142] dark:shadow-[0_24px_70px_rgba(0,0,0,0.24)]">
      <div className="relative aspect-[21/9] w-full overflow-hidden bg-slate-100 dark:bg-[#171b38]">
        <BlogImage src={post.coverImage} alt={post.title} className="h-full w-full object-cover grayscale transition-all duration-1000 group-hover:grayscale-0" loading="lazy" />
        <div className="absolute inset-0 flex items-end bg-gradient-to-t from-black/40 to-transparent p-6">
          <span className="rounded-full bg-[#1f8a66] px-4 py-1.5 text-xs font-bold text-white">{post.tags[0] || "Feature"}</span>
        </div>
      </div>
      <div className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              if (!post.authorId?.trim()) return;
              navigate(profilePath({ id: post.authorId, username: post.authorUsername }), {
                state: {
                  author: {
                    id: post.authorId,
                    username: post.authorUsername,
                    fullName: authorName,
                    profileImage: authorImage,
                  },
                },
              });
            }}
            className="flex items-center gap-3 text-left transition-opacity hover:opacity-80"
          >
            <Avatar className="h-8 w-8 border border-white dark:border-white/10">
              <AvatarImage src={authorImage} alt={authorName} />
              <AvatarFallback className="bg-slate-200 text-[10px] font-semibold text-slate-700 dark:bg-[#262c50] dark:text-[#eceef5]">
                {authorName.slice(0, 2).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div>
              <p className="text-sm font-bold">{authorName}</p>
              <p className="text-xs tracking-[0.24em] text-zinc-400">
                {Math.max(3, Math.ceil(post.content.split(/\s+/).length / 180))} min read
              </p>
            </div>
          </button>
          {!isOwnPost && (
            <Button
              type="button"
              size="sm"
              variant={isFollowing ? "outline" : "default"}
              onClick={handleFollow}
              disabled={followPending}
              className={cn(
                "h-8 rounded-full px-4 text-xs font-bold",
                !isFollowing && "bg-emerald-600 text-white hover:bg-emerald-700"
              )}
            >
              {isFollowing ? "Following" : "Follow"}
            </Button>
          )}
        </div>
        <button type="button" onClick={() => onOpen(post)} className="text-left">
          <h2 className="font-heading text-[2.2rem] font-bold leading-tight text-slate-900 transition-colors group-hover:text-primary dark:text-[#eceef5]">{post.title}</h2>
        </button>
        <p className="mt-4 text-base leading-8 text-slate-600 dark:text-[#c5cadb]">{post.excerpt}</p>
        <div className="mt-7 flex flex-wrap items-center gap-6 text-sm font-medium text-gray-600 dark:text-gray-300">
          <button
            type="button"
            onClick={handleLike}
            className={cn("flex items-center gap-1 hover:text-green-600", interaction.userLiked && "text-green-600")}
          >
            <ThumbsUp size={18} className={likesDisplay > 0 ? "text-green-600" : ""} />
            <span>{likesDisplay > 0 ? `${likesDisplay} ${likesDisplay === 1 ? "Like" : "Likes"}` : "Like"}</span>
          </button>
          <button
            type="button"
            onClick={handleDislike}
            className={cn("flex items-center gap-1 hover:text-red-600", interaction.userDisliked && "text-red-600")}
          >
            <ThumbsDown size={18} className={interaction.dislikes > 0 ? "text-red-600" : ""} />
            <span>{interaction.dislikes > 0 ? interaction.dislikes : 0} Dislikes</span>
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments((value) => !value);
            }}
            className="flex items-center gap-1 hover:text-blue-600"
          >
            <MessageCircle size={18} className={commentCount > 0 ? "text-blue-600" : ""} />
            <span>{commentCount > 0 ? commentCount : 0} Comments</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="flex items-center gap-1 hover:text-purple-600"
          >
            <Share2 size={18} className={interaction.shares > 0 ? "text-purple-600" : ""} />
            <span>{interaction.shares > 0 ? interaction.shares : 0} Shares</span>
          </button>

          <span className="flex items-center gap-1" title="Views">
            <Eye size={18} aria-hidden="true" />
            <span>{(post.views ?? 0).toLocaleString()} {post.views === 1 ? "view" : "views"}</span>
          </span>

          <SaveButton postId={post.id} className="ml-auto" />
        </div>
      </div>
      {showComments && <InlineComments postId={post.id} comments={interaction.comments} loading={commentsLoading} onUpdate={setInteraction} />}
    </article>
  );
}



interface MyPostCardProps {
  post: Post;
  deleting: boolean;
  onOpen: (post: Post) => void;
  onEdit: (post: Post) => void;
  onDelete: (post: Post) => void;
  isDraft?: boolean;
  onPublish?: () => void;
}

const MyPostCard = ({ 
  post, 
  deleting, 
  onOpen, 
  onEdit, 
  onDelete,
  isDraft,
  onPublish
}: MyPostCardProps) => {
  const tag = post.tags[0] || "Post";
  const dateLabel = new Date(post.createdAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const likes = `${interactions.get(post.id).likes}`;
  const comments = `${getDisplayCommentCount(post)}`;

  return (
    <article className="group flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 transition-colors hover:bg-slate-50 dark:border-transparent dark:bg-[#1c2142] dark:hover:bg-[#262c50] sm:flex-row">
      <button type="button" onClick={() => onOpen(post)} className="h-32 w-full flex-shrink-0 overflow-hidden rounded-lg sm:w-32">
        <img
          src={post.coverImage}
          alt={post.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
      </button>

      <div className="flex flex-grow flex-col justify-between py-1">
        <div>
          <div className="mb-1 flex items-start justify-between gap-3">
            <span className="text-xs font-bold tracking-[0.28em] text-[#5cc79f]">{tag}</span>
            <span className="text-[10px] font-medium text-slate-500 dark:text-[#c5cadb]">{dateLabel}</span>
          </div>
          <button type="button" onClick={() => onOpen(post)} className="text-left">
            <h2 className="font-heading text-xl font-bold leading-tight text-slate-900 transition-colors group-hover:text-[#5cc79f] dark:text-[#eceef5]">
              {post.title}
            </h2>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-6">
          <div className="flex items-center gap-1.5">
            <Heart className="h-4 w-4 fill-current text-slate-500 dark:text-[#a0a6bd]" />
            <span className="text-xs font-medium text-slate-600 dark:text-[#c5cadb]">{likes}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <MessageCircle className="h-4 w-4 text-slate-500 dark:text-[#a0a6bd]" />
            <span className="text-xs font-medium text-slate-600 dark:text-[#c5cadb]">{comments}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            {isDraft && onPublish && (
              <button
                type="button"
                onClick={onPublish}
                className="flex items-center gap-2 rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-bold text-emerald-500 transition-all hover:bg-emerald-500 hover:text-white dark:bg-emerald-500/20 dark:hover:bg-emerald-500 dark:hover:text-emerald-950"
              >
                <Send className="h-3.5 w-3.5" />
                Publish
              </button>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button type="button" className="rounded-full p-1 text-slate-500 transition-colors hover:text-slate-900 dark:text-[#a0a6bd] dark:hover:text-[#eceef5]">
                  <Ellipsis className="h-5 w-5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40 rounded-xl border-slate-200 bg-white text-slate-900 dark:border-white/10 dark:bg-[#171b38] dark:text-[#eceef5]">
                <DropdownMenuItem onClick={() => onOpen(post)} className="rounded-lg text-xs focus:bg-slate-100 dark:focus:bg-white/10">
                  Open
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onEdit(post)} className="rounded-lg text-xs focus:bg-slate-100 dark:focus:bg-white/10">
                  Edit
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => onDelete(post)}
                  className="rounded-lg text-xs text-red-300 focus:bg-red-500/10 focus:text-red-200"
                  disabled={deleting}
                >
                  {deleting ? "Deleting..." : "Delete"}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>
    </article>
  );
};
