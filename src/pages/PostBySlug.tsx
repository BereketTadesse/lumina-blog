import { useEffect, useMemo } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { useBlogs, usePostBySlug } from "@/lib/posts-api";
import { createPostSlug, postPath } from "@/lib/utils";
import { storage } from "@/lib/storage";
import { toPlainExcerpt } from "@/lib/markdown";

/**
 * A shared post link.
 * - /post/<slug>: the backend slug, loaded directly (the address previews and the sitemap use).
 * - /posts/<title>-<id>: the older app-made form, looked up in the post list, then
 *   redirected to /post/<slug> so new shares use the new address.
 */
const PostBySlug = () => {
  const { slug = "" } = useParams();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isLegacy = pathname.startsWith("/posts/");

  const direct = usePostBySlug(isLegacy ? undefined : slug);
  const list = useBlogs();

  const legacyPost = useMemo(() => {
    if (!isLegacy || !slug) return null;
    const posts = list.data ?? [];
    return (
      posts.find((item) => createPostSlug(item) === slug) ??
      posts.find((item) => item.id === slug.split("-").pop()) ??
      null
    );
  }, [isLegacy, list.data, slug]);

  const post = isLegacy ? legacyPost : direct.data ?? null;
  const isLoading = isLegacy ? list.isLoading : direct.isLoading;
  const isError = isLegacy ? list.isError : direct.isError;

  useEffect(() => {
    if (isLegacy && legacyPost?.slug) navigate(postPath(legacyPost), { replace: true });
  }, [isLegacy, legacyPost, navigate]);

  // For people (robots get the backend's share page instead).
  useEffect(() => {
    if (!post) return;
    document.title = `${post.title} · Weg Blog`;
    const description = document.querySelector('meta[name="description"]');
    const previous = description?.getAttribute("content") ?? null;
    description?.setAttribute("content", toPlainExcerpt(post.summary || post.content, 160));
    return () => {
      document.title = "Weg Blog";
      if (previous !== null) description?.setAttribute("content", previous);
    };
  }, [post]);

  const handleClose = (open: boolean) => {
    if (open) return;
    navigate(storage.getIsLoggedIn() ? "/explore" : "/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {isLoading && <div className="container py-16 text-center text-muted-foreground">Loading post...</div>}

      {isError && (
        <div className="container py-16 text-center text-muted-foreground">We couldn't load this post right now.</div>
      )}

      {!isLoading && !isError && !post && (
        <div className="container py-16 text-center">
          <p className="font-medium">This post doesn't exist, or it was taken down.</p>
          <Link to="/explore" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
            Find something else to read
          </Link>
        </div>
      )}

      {post && <ReadMoreModal post={post} open={true} onOpenChange={handleClose} />}
    </div>
  );
};

export default PostBySlug;
