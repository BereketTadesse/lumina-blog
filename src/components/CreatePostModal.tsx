import { ReactNode, useEffect, useRef, useState } from "react";
import { storage } from "@/lib/storage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { CalendarDays, Clock3, ImagePlus, Plus, Type, X } from "lucide-react";
import { createBlogPost } from "@/lib/posts-api";
import { getErrorMessage } from "@/lib/api/client";
import { countWords, readingMinutes, toPlainExcerpt } from "@/lib/markdown";
import { MarkdownEditor, type EditorMode } from "@/components/editor/MarkdownEditor";
import { draftKey, readDraft, useDraftAutosave } from "@/hooks/use-draft-autosave";
import { AutosaveIndicator } from "@/components/editor/AutosaveIndicator";
import { TagInput } from "@/components/editor/TagInput";
import { SummaryField } from "@/components/editor/SummaryField";
import { uploadPostImage } from "@/lib/tags-api";

interface Props {
  onCreated: () => void;
  trigger?: ReactNode;
}

const CATEGORIES = ["Technology", "Lifestyle", "Business", "Coding", "Other"] as const;
type Category = (typeof CATEGORIES)[number];

interface NewPostDraft {
  title: string;
  content: string;
  category: Category;
  tags?: string[];
  summary?: string;
}

const isEmptyDraft = (d: NewPostDraft) => !d.title.trim() && !d.content.trim();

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
  const [category, setCategory] = useState<Category>("Technology");
  const [tags, setTags] = useState<string[]>([]);
  const [summary, setSummary] = useState("");
  const [featuredImage, setFeaturedImage] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [editorMode, setEditorMode] = useState<EditorMode>("write");
  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
  const estimatedWordCount = countWords(content);
  const estimatedReadTime = readingMinutes(content);

  // Autosave: the draft lives in localStorage until it's published or saved to the server.
  const storageKey = draftKey(storage.getUser()?.id);
  const autosave = useDraftAutosave<NewPostDraft>(
    storageKey,
    { title, content, category, tags, summary },
    { enabled: open, isEmpty: isEmptyDraft },
  );

  // Opening the composer with an empty form brings back any unsaved draft.
  const restoredFor = useRef<string | null>(null);
  useEffect(() => {
    if (!open || restoredFor.current === storageKey) return;
    restoredFor.current = storageKey;
    if (title.trim() || content.trim()) return;

    const saved = readDraft<NewPostDraft>(storageKey);
    if (!saved || isEmptyDraft(saved.data)) return;

    setTitle(saved.data.title ?? "");
    setContent(saved.data.content ?? "");
    if (CATEGORIES.includes(saved.data.category)) setCategory(saved.data.category);
    if (Array.isArray(saved.data.tags)) setTags(saved.data.tags);
    if (typeof saved.data.summary === "string") setSummary(saved.data.summary);

    toast.success("Restored your unsaved draft", {
      description: `Last saved ${saved.savedAt.toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}. Add the header image again before publishing.`,
      action: {
        label: "Discard",
        onClick: () => {
          autosave.clear();
          resetForm();
        },
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, storageKey]);

  // Warn before leaving the page while the draft hasn't been written yet.
  const { status: autosaveStatus, flush: flushDraft } = autosave;
  useEffect(() => {
    if (autosaveStatus !== "pending") return;
    const warn = (e: BeforeUnloadEvent) => {
      flushDraft();
      e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [autosaveStatus, flushDraft]);

  const resetForm = () => {
    setTitle("");
    setContent("");
    setCategory("Technology");
    setTags([]);
    setSummary("");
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
      if (tags.length) formData.append("tags", JSON.stringify(tags));
      if (summary.trim()) formData.append("summary", summary.trim());

      if (featuredImage) {
        formData.append("featuredImage", featuredImage);
      }

      const data = await createBlogPost(formData);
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
        excerpt: toPlainExcerpt(blog?.content || content.trim()),
        coverImage,
        tags: tags.length ? tags : [blog?.category || category],
        topics: tags,
        category: blog?.category || category,
        authorUsername: (
          blog?.author?.username ||
          blog?.user?.username ||
          user?.username ||
          "Anonymous"
        ).trim(),
        createdAt: blog?.createdAt || new Date().toISOString(),
      });

      toast.success(status === "published" ? "Blog published successfully." : "Draft saved successfully.");
      autosave.clear();
      resetForm();
      setOpen(false);
      onCreated();
    } catch (err) {
      const message = getErrorMessage(err, `Failed to ${status === "published" ? "publish" : "save"} blog.`);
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
      <DialogContent className="h-[100dvh] max-h-[100dvh] w-screen max-w-none overflow-hidden border-none bg-[#f5f6f8] p-0 text-slate-900 sm:rounded-none dark:bg-[#121630] dark:text-[#eceef5]">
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
              <AutosaveIndicator status={autosave.status} savedAt={autosave.savedAt} className="hidden md:flex xl:hidden" />
              <ThemeToggle />
              <button
                type="button"
                disabled={submitting}
                onClick={(e) => handleSubmit(e, "draft")}
                className="px-3 py-2 text-xs font-medium tracking-[0.24em] text-slate-500 transition-colors duration-200 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 sm:px-5 sm:text-sm disabled:opacity-50"
              >
                {submitting ? "Saving..." : "Save Draft"}
              </button>
              <Button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-gradient-to-br from-[#5cc79f] to-[#0f6b4f] px-4 font-bold text-[#06382a] shadow-lg shadow-[#5cc79f]/20 transition-transform duration-200 hover:opacity-95 active:scale-95 sm:px-6"
              >
                {submitting ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </header>

          <main
            className={cn(
              "no-scrollbar mx-auto min-h-0 w-full flex-1 overflow-y-auto px-6 pb-40 pt-28 transition-[max-width] duration-300",
              editorMode === "split" ? "max-w-7xl" : "max-w-3xl"
            )}
          >
            <div className={cn("mb-12", editorMode === "split" && "mx-auto max-w-3xl")}>
              <Input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Title of your piece..."
                required
                className="h-auto border-none bg-transparent px-0 text-5xl font-heading font-semibold leading-tight text-slate-900 placeholder:text-slate-300 shadow-none focus-visible:ring-0 dark:text-[#eceef5] dark:placeholder:text-[#343b64] md:text-6xl"
              />

              <div className="mt-8 flex flex-wrap items-center gap-3 sm:gap-4">
                <div className="flex items-center gap-2 rounded-full bg-slate-200/70 px-3 py-1 text-xs text-slate-600 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                  <CalendarDays className="h-[14px] w-[14px]" />
                  <span>{todayLabel}</span>
                </div>
                <div className="flex items-center gap-2 rounded-full bg-slate-200/70 px-3 py-1 text-xs text-slate-600 dark:bg-[#1c2142] dark:text-[#c5cadb]">
                  <Clock3 className="h-[14px] w-[14px]" />
                  <span>{estimatedReadTime} Min Read</span>
                </div>
                <div className="flex items-center gap-2 rounded-full border border-slate-300/60 bg-slate-200/40 px-3 py-1 text-xs text-slate-600 dark:border-[#c5cadb]/10 dark:bg-[#343b64]/20 dark:text-[#c5cadb]">
                  <Type className="h-[14px] w-[14px]" />
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as Category)}
                    className="border-none bg-transparent pr-2 text-xs text-slate-600 focus:outline-none focus:ring-0 dark:text-[#c5cadb]"
                  >
                    {CATEGORIES.map((item) => (
                      <option key={item} value={item} className="bg-white text-slate-900 dark:bg-[#121630] dark:text-[#eceef5]">
                        {item}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <TagInput variant="page" value={tags} onChange={setTags} className="mt-4" />
              <SummaryField variant="page" value={summary} onChange={setSummary} className="mt-4" />
            </div>

            <label
              className={cn(
                "group relative mx-auto mb-12 block aspect-[21/9] w-full max-w-3xl cursor-pointer overflow-hidden rounded-2xl bg-[#171b38] ring-1 ring-transparent transition-all hover:ring-[#5cc79f]/20",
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
                <div className="h-full w-full bg-[radial-gradient(circle_at_top,rgba(92,199,159,0.12),transparent_35%),linear-gradient(180deg,#1c2142_0%,#171b38_100%)]" />
              )}

              <div className="absolute inset-0 flex flex-col items-center justify-center text-[#c5cadb]">
                <ImagePlus className="mb-2 h-10 w-10" />
                <span className="text-xs tracking-[0.24em]">
                  {coverPreview ? "Change Header Image" : "Upload Header Image"}
                </span>
              </div>

              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>

            <MarkdownEditor
              variant="page"
              value={content}
              onChange={setContent}
              allowSplit
              onModeChange={setEditorMode}
              onUploadImage={uploadPostImage}
              placeholder="Tell your story... Markdown works: ## headings, **bold**, - lists, [links](https://), ```code```"
            />
          </main>

          <div className="fixed bottom-10 right-10 hidden flex-col items-end gap-1 xl:flex">
            <span className="text-xs tracking-[0.24em] text-slate-400 dark:text-[#343b64]">Word Count</span>
            <span className="font-heading text-xl font-bold italic text-emerald-600/70 dark:text-emerald-400/60">
              {estimatedWordCount.toLocaleString()} words
            </span>
          </div>

          <div className="fixed bottom-10 left-10 hidden xl:flex">
            <AutosaveIndicator status={autosave.status} savedAt={autosave.savedAt} />
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
