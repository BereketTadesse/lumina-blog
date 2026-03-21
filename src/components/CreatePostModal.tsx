import { useState } from "react";
import { storage } from "@/lib/storage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Plus, ImagePlus, X } from "lucide-react";

interface Props {
  onCreated: () => void;
}

const API_URL = "https://weg-blog.onrender.com/api/posts/createBlog";
const CATEGORIES = ["Technology", "Lifestyle", "Business", "Coding", "Other"] as const;

type ApiBlog = {
  _id?: string;
  id?: string;
  title?: string;
  content?: string;
  category?: string;
  featuredImage?: string | { secure_url?: string; url?: string };
  featuredImg?: string | { secure_url?: string; url?: string };
  image?: string | { secure_url?: string; url?: string };
  coverImage?: string | { secure_url?: string; url?: string };
  thumbnail?: string | { secure_url?: string; url?: string };
  featured_image?: string | { secure_url?: string; url?: string };
  createdAt?: string;
  author?: {
    username?: string;
    fullName?: string;
  };
  user?: {
    username?: string;
    fullName?: string;
  };
};

const extractBlog = (payload: unknown): ApiBlog | null => {
  if (!payload || typeof payload !== "object") return null;

  const data = payload as Record<string, unknown>;
  const candidates = [data.blog, data.post, data.data, payload];

  for (const candidate of candidates) {
    if (candidate && typeof candidate === "object") {
      return candidate as ApiBlog;
    }
  }

  return null;
};

const extractImageUrl = (
  ...candidates: Array<string | { secure_url?: string; url?: string } | null | undefined>
) => {
  for (const candidate of candidates) {
    if (!candidate) continue;

    if (typeof candidate === "string" && candidate.trim()) {
      return candidate;
    }

    if (typeof candidate === "object") {
      if (typeof candidate.secure_url === "string" && candidate.secure_url.trim()) {
        return candidate.secure_url;
      }

      if (typeof candidate.url === "string" && candidate.url.trim()) {
        return candidate.url;
      }
    }
  }

  return "";
};

export const CreatePostModal = ({ onCreated }: Props) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Technology");
  const [featuredImage, setFeaturedImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("Technology");
    setFeaturedImage(null);
    setCoverPreview("");
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFeaturedImage(file);
    setCoverPreview(URL.createObjectURL(file));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required.");
      return;
    }

    if (!featuredImage) {
      toast.error("Featured image is required.");
      return;
    }

    try {
      setSubmitting(true);

      const formData = new FormData();
      formData.append("title", title.trim());
      formData.append("content", content.trim());
      formData.append("category", category);

      if (featuredImage) {
        formData.append("featuredImage", featuredImage);
      }

      const res = await fetch(API_URL, {
        method: "POST",
        credentials: "include",
        body: formData,
      });

      const rawText = await res.text();
      let data: Record<string, unknown> = {};

      if (rawText) {
        try {
          data = JSON.parse(rawText) as Record<string, unknown>;
        } catch {
          data = { message: rawText };
        }
      }

      if (!res.ok) {
        throw new Error(data.message || "Failed to publish blog.");
      }

      const blog = extractBlog(data);
      const user = storage.getUser();
      const coverImage =
        extractImageUrl(
          blog?.featuredImage,
          blog?.featuredImg,
          blog?.image,
          blog?.coverImage,
          blog?.thumbnail,
          blog?.featured_image
        ) || coverPreview;

      storage.addPost({
        id: blog?._id || blog?.id || crypto.randomUUID(),
        title: blog?.title || title.trim(),
        content: blog?.content || content.trim(),
        excerpt: (blog?.content || content.trim()).slice(0, 120) + "...",
        coverImage,
        tags: [blog?.category || category],
        authorUsername:
          blog?.author?.username ||
          blog?.user?.username ||
          user?.username ||
          "Anonymous",
        createdAt: blog?.createdAt || new Date().toISOString(),
      });

      toast.success("Blog published successfully.");
      resetForm();
      setOpen(false);
      onCreated();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong while publishing.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="group flex cursor-pointer items-center gap-3 rounded-3xl border border-border/70 bg-card/85 p-4 shadow-sm transition-all hover:bg-accent/20 dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent shadow-sm">
            <Plus className="h-5 w-5 text-primary transition-transform group-hover:scale-110" />
          </div>
          <div className="flex-1 rounded-full border border-transparent bg-muted/60 px-5 py-3 text-sm font-medium text-muted-foreground transition-all group-hover:border-primary/20 group-hover:bg-muted dark:bg-white/[0.04]">
            Start a post...
          </div>
        </div>
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-heading">New Post</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Featured Image</Label>
            {coverPreview ? (
              <div className="relative h-36 overflow-hidden rounded-lg">
                <img src={coverPreview} alt="Cover preview" className="h-full w-full object-cover" />
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="absolute right-2 top-2 h-7 w-7"
                  onClick={() => {
                    setFeaturedImage(null);
                    setCoverPreview("");
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className="flex h-28 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:bg-muted/50">
                <ImagePlus className="mb-1 h-6 w-6 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">Upload featured image</span>
                <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
              </label>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-title">Title</Label>
            <Input
              id="post-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Your post title..."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-category">Category</Label>
            <select
              id="post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
              className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {CATEGORIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="post-content">Content</Label>
            <Textarea
              id="post-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write your thoughts..."
              rows={6}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Publishing..." : "Publish"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
