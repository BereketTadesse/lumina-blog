import { ReactNode, useState } from "react";
import { storage } from "@/lib/storage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CalendarDays, Clock3, Code2, ImagePlus, Link2, List, ListOrdered, Plus, Quote, Type, X } from "lucide-react";

interface Props {
  onCreated: () => void;
  trigger?: ReactNode;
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
      const trimmed = candidate.trim();
      if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
        return trimmed;
      }
      continue;
    }

    if (typeof candidate === "object") {
      const secureUrl = typeof candidate.secure_url === "string" ? candidate.secure_url.trim() : "";
      if (secureUrl.startsWith("http://") || secureUrl.startsWith("https://")) {
        return secureUrl;
      }

      const url = typeof candidate.url === "string" ? candidate.url.trim() : "";
      if (url.startsWith("http://") || url.startsWith("https://")) {
        return url;
      }
    }
  }

  return "";
};

export const CreatePostModal = ({ onCreated, trigger }: Props) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Technology");
  const [featuredImage, setFeaturedImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const estimatedWordCount = content
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  const estimatedReadTime = Math.max(1, Math.ceil(estimatedWordCount / 180));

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

  const handleSubmit = async (e: React.FormEvent, status: "published" | "draft" = "published") => {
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
      formData.append("status", status);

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
        throw new Error(data.message || `Failed to ${status === "published" ? "publish" : "save"} blog.`);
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
        authorUsername: (
          blog?.author?.username ||
          blog?.user?.username ||
          user?.username ||
          "Anonymous"
        ).trim(),
        createdAt: blog?.createdAt || new Date().toISOString(),
      });

      toast.success(status === "published" ? "Blog published successfully." : "Draft saved successfully.");
      resetForm();
      setOpen(false);
      onCreated();
    } catch (err) {
      const message = err instanceof Error ? err.message : `Something went wrong while ${status === "published" ? "publishing" : "saving draft"}.`;
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ?? (
          <div className="group flex cursor-pointer items-center gap-3 rounded-3xl border border-border/70 bg-card/85 p-4 shadow-sm transition-all hover:bg-accent/20 dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.3)]">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent shadow-sm">
              <Plus className="h-5 w-5 text-primary transition-transform group-hover:scale-110" />
            </div>
            <div className="flex-1 rounded-full border border-transparent bg-muted/60 px-5 py-3 text-sm font-medium text-muted-foreground transition-all group-hover:border-primary/20 group-hover:bg-muted dark:bg-white/[0.04]">
              Start a post...
            </div>
          </div>
        )}
      </DialogTrigger>
      <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-hidden border-none bg-[#f6f7fb] p-0 text-slate-900 sm:rounded-none dark:bg-[#10131a] dark:text-[#e1e2eb]">
        <DialogTitle className="sr-only">New Post</DialogTitle>

        <form onSubmit={(e) => handleSubmit(e, "published")} className="flex h-full min-h-0 flex-col">
          <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-white/80 px-4 py-4 shadow-2xl shadow-slate-200/40 backdrop-blur-xl dark:bg-slate-950/60 dark:shadow-emerald-900/10 sm:px-6">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full transition-colors duration-200 hover:bg-slate-800/50 active:scale-95"
                aria-label="Close editor"
              >
                <X className="h-5 w-5 text-slate-500 dark:text-slate-400" />
              </button>
              <div className="flex items-center gap-3">
                <img src="/logo-white.jpg" alt="Weg Blog logo" className="h-10 w-10 rounded-full object-cover dark:hidden" />
                <img src="/logo-dark.jpg" alt="Weg Blog logo" className="hidden h-10 w-10 rounded-full object-cover dark:block" />
                <h1 className="font-heading text-lg font-black italic tracking-tight text-emerald-600 dark:text-emerald-400">Weg Blog</h1>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <ThemeToggle />
              <button
                type="button"
                disabled={submitting}
                onClick={(e) => handleSubmit(e, "draft")}
                className="px-3 py-2 text-xs font-medium uppercase tracking-[0.24em] text-slate-500 transition-colors duration-200 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 sm:px-5 sm:text-sm disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save Draft"}
              </button>
              <Button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-br from-[#4ae183] to-[#00974e] px-4 font-bold text-[#003919] shadow-lg shadow-[#4ae183]/20 transition-transform duration-200 hover:opacity-95 active:scale-95 sm:px-6"
              >
                {submitting ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </header>

          <main className="no-scrollbar mx-auto min-h-0 w-full max-w-3xl flex-1 overflow-y-auto px-6 pb-40 pt-28">
            <div className="mb-12">
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title of your piece..."
                required
                className="h-auto border-none bg-transparent px-0 text-5xl font-heading font-semibold leading-tight text-[#e1e2eb] placeholder:text-[#32353c] shadow-none focus-visible:ring-0 md:text-6xl"
              />

              <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2 rounded-full bg-[#1d2026] px-3 py-1 text-xs uppercase tracking-tight text-[#c4c6cc]">
                  <CalendarDays className="h-[14px] w-[14px]" />
                  <span>{todayLabel}</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-[#1d2026] px-3 py-1 text-xs uppercase tracking-tight text-[#c4c6cc]">
                  <Clock3 className="h-[14px] w-[14px]" />
                  <span>{estimatedReadTime} Min Read</span>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-[#bbc6e2]/10 bg-[#3e4960]/20 px-3 py-1 text-xs uppercase tracking-tight text-[#bbc6e2]">
                  <Type className="h-[14px] w-[14px]" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as (typeof CATEGORIES)[number])}
                    className="border-none bg-transparent pr-2 text-xs uppercase tracking-tight text-[#bbc6e2] focus:outline-none focus:ring-0"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item} className="bg-[#10131a] text-[#e1e2eb]">
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <label
              className={cn(
                "group relative mb-12 block aspect-[21/9] w-full cursor-pointer overflow-hidden rounded-2xl bg-[#191c22] ring-1 ring-transparent transition-all hover:ring-[#4ae183]/20",
                coverPreview ? "" : "border border-dashed border-white/10"
              )}
            >
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="Cover preview"
                  className="h-full w-full object-cover opacity-70 transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="h-full w-full bg-[radial-gradient(circle_at_top,rgba(74,225,131,0.12),transparent_35%),linear-gradient(180deg,#1d2026_0%,#191c22_100%)]" />
              )}

              <div className="absolute inset-0 flex flex-col items-center justify-center text-[#c4c6cc]">
                <ImagePlus className="mb-2 h-10 w-10" />
                <span className="text-xs uppercase tracking-[0.24em]">
                  {coverPreview ? "Change Header Image" : "Upload Header Image"}
                </span>
              </div>

              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            <div className="max-w-none">
              <Textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tell your story..."
                required
                className="min-h-[500px] resize-none border-none bg-transparent px-0 text-xl leading-relaxed text-[#c4c6cc] placeholder:text-[#32353c] shadow-none focus-visible:ring-0"
              />
            </div>
          </main>

          <div className="pointer-events-none fixed bottom-10 left-1/2 z-50 hidden -translate-x-1/2 lg:block">
            <div className="pointer-events-auto flex items-center rounded-2xl border border-white/5 bg-slate-950/80 p-2 shadow-2xl shadow-black/50 backdrop-blur-2xl">
              <div className="mr-2 flex items-center space-x-1 border-r border-white/10 px-2">
                <ToolbarButton icon={<Type className="h-4 w-4" />} />
                <ToolbarButton icon={<Quote className="h-4 w-4" />} />
                <ToolbarButton icon={<Type className="h-4 w-4 italic" />} />
              </div>
              <div className="mr-2 flex items-center space-x-1 border-r border-white/10 px-2">
                <ToolbarButton icon={<List className="h-4 w-4" />} />
                <ToolbarButton icon={<ListOrdered className="h-4 w-4" />} />
              </div>
              <div className="flex items-center space-x-1 px-2">
                <ToolbarButton icon={<Link2 className="h-4 w-4" />} />
                <ToolbarButton icon={<ImagePlus className="h-4 w-4" />} />
                <ToolbarButton icon={<Code2 className="h-4 w-4" />} />
              </div>
              <div className="ml-2 border-l border-white/10 pl-4">
                <button
                  type="button"
                  className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-400 transition-all hover:bg-emerald-500/20 active:scale-90"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="fixed bottom-10 right-10 hidden flex-col items-end gap-1 lg:flex">
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#32353c]">Word Count</span>
            <span className="font-heading text-xl font-bold italic text-emerald-400/60">
              {estimatedWordCount.toLocaleString()} words
            </span>
          </div>

          <div className="fixed bottom-10 left-10 hidden items-center gap-3 lg:flex">
            <div className="h-2 w-2 rounded-full bg-[#4ae183] shadow-sm shadow-[#4ae183]/50" />
            <span className="text-[10px] uppercase tracking-[0.24em] text-[#32353c]">Autosaved at {new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</span>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

function ToolbarButton({ icon }: { icon: ReactNode }) {
  return (
    <button
      type="button"
      className="flex h-10 w-10 items-center justify-center rounded-xl text-[#c4c6cc] transition-all hover:bg-white/10 hover:text-emerald-400 active:scale-90"
    >
      {icon}
    </button>
  );
}
