import { useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { ReadMoreModal } from "@/components/ReadMoreModal";
import { useBlogs } from "@/lib/posts-api";
import { createPostSlug } from "@/lib/utils";
import { storage } from "@/lib/storage";

const PostBySlug = () => {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { data: posts = [], isLoading, isError } = useBlogs();

  const post = useMemo(() => {
    if (!slug) return null;

    const exactMatch = posts.find((item) => createPostSlug(item) === slug);
    if (exactMatch) return exactMatch;

    const fallbackId = slug.split("-").pop();
    return posts.find((item) => item.id === fallbackId) ?? null;
  }, [posts, slug]);

  const handleClose = (open: boolean) => {
    if (open) return;

    navigate(storage.getIsLoggedIn() ? "/explore" : "/", { replace: true });
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      {isLoading && (
        <div className="container py-16 text-center text-muted-foreground">
          Loading post...
        </div>
      )}

      {isError && (
        <div className="container py-16 text-center text-muted-foreground">
          We couldn't load this post right now.
        </div>
      )}

      {!isLoading && !isError && !post && (
        <div className="container py-16 text-center text-muted-foreground">
          We couldn't find the post for this shared link.
        </div>
      )}

      {post && <ReadMoreModal post={post} open={true} onOpenChange={handleClose} />}
    </div>
  );
};

export default PostBySlug;
