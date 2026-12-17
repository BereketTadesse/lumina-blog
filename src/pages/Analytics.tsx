import { useMemo, useState } from "react";
import { FileText, Heart, MessageCircle, Share2, Eye } from "lucide-react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { Skeleton } from "@/components/ui/skeleton";
import { useUserBlogs } from "@/lib/posts-api";
import { storage, type Post } from "@/lib/storage";
import { formatPostDate } from "@/components/PostTile";

/** Totals for your own published posts, from the counts the backend already returns. */
const Analytics = () => {
  const userId = storage.getUser()?.id;
  const { data: posts = [], isLoading, isError, refetch } = useUserBlogs(userId);
  const [selected, setSelected] = useState<Post | null>(null);

  const totals = useMemo(
    () => ({
      posts: posts.length,
      views: posts.reduce((sum, p) => sum + (p.views ?? 0), 0),
      likes: posts.reduce((sum, p) => sum + (p.likesCount ?? 0), 0),
      comments: posts.reduce((sum, p) => sum + (p.commentsCount ?? 0), 0),
      shares: posts.reduce((sum, p) => sum + (p.shareCount ?? 0), 0),
    }),
    [posts],
  );

  const ranked = useMemo(
    () =>
      [...posts].sort(
        (a, b) =>
          (b.likesCount ?? 0) + (b.commentsCount ?? 0) + (b.shareCount ?? 0) -
          ((a.likesCount ?? 0) + (a.commentsCount ?? 0) + (a.shareCount ?? 0)),
      ),
    [posts],
  );

  const cards = [
    { label: "Published posts", value: totals.posts, icon: FileText },
    { label: "Views", value: totals.views, icon: Eye },
    { label: "Likes", value: totals.likes, icon: Heart },
    { label: "Comments", value: totals.comments, icon: MessageCircle },
    { label: "Shares", value: totals.shares, icon: Share2 },
  ];

  return (
    <AppLayout>
      <h1 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">Analytics</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">How readers respond to your published posts.</p>

      {isError ? (
        <div className="mt-8 rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium">Your numbers didn't load.</p>
          <button type="button" onClick={() => void refetch()} className="mt-2 text-sm font-semibold text-primary hover:underline">
            Try again
          </button>
        </div>
      ) : (
        <>
          <dl className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {cards.map((card) => (
              <div key={card.label} className="rounded-xl border border-border bg-card p-5">
                <dt className="flex items-center gap-2 text-sm text-muted-foreground">
                  <card.icon className="h-4 w-4" aria-hidden="true" />
                  {card.label}
                </dt>
                <dd className="mt-2 font-heading text-3xl font-bold tabular-nums">
                  {isLoading ? <Skeleton className="h-8 w-16" /> : card.value.toLocaleString()}
                </dd>
              </div>
            ))}
          </dl>

          <section className="mt-10" aria-labelledby="by-post">
            <h2 id="by-post" className="font-heading text-xl font-bold">By post</h2>
            {isLoading ? (
              <div className="mt-4 space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-14 w-full rounded-lg" />
                ))}
              </div>
            ) : ranked.length === 0 ? (
              <p className="mt-4 rounded-xl border border-dashed border-border p-10 text-center text-muted-foreground">
                Publish a post and its views, likes, comments and shares will show up here.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full min-w-[34rem] text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-muted-foreground">
                      <th scope="col" className="px-4 py-3 font-medium">Post</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Views</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Likes</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Comments</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Shares</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ranked.map((post) => (
                      <tr key={post.id} className="border-b border-border/60 last:border-0">
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => setSelected(post)}
                            className="text-left font-semibold hover:text-primary hover:underline"
                          >
                            {post.title}
                          </button>
                          <span className="block text-xs text-muted-foreground">{formatPostDate(post.createdAt)}</span>
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">{(post.views ?? 0).toLocaleString()}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{post.likesCount ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{post.commentsCount ?? 0}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{post.shareCount ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <p className="mt-3 text-xs text-muted-foreground">A view is counted each time someone opens a post. Where readers come from isn't tracked.</p>
          </section>
        </>
      )}

      <ReadMoreModal post={selected} open={!!selected} onOpenChange={(open) => !open && setSelected(null)} />
    </AppLayout>
  );
};

export default Analytics;
