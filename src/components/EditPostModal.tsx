import { useEffect, useState } from "react";
import { Post, storage } from "@/lib/storage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateBlogPost } from "@/lib/posts-api";
import { MarkdownEditor } from "@/components/editor/MarkdownEditor";
import { AutosaveIndicator } from "@/components/editor/AutosaveIndicator";
import { draftKey, readDraft, useDraftAutosave } from "@/hooks/use-draft-autosave";
import { TagInput } from "@/components/editor/TagInput";
import { SummaryField } from "@/components/editor/SummaryField";
import { uploadPostImage } from "@/lib/tags-api";

const CATEGORIES = ["Technology", "Lifestyle", "Business", "Coding", "Other"] as const;
type Category = (typeof CATEGORIES)[number];

interface EditDraft {
  title: string;
  content: string;
  category: Category;
  tags: string[];
  summary?: string;
}

const sameTags = (a: string[] = [], b: string[] = []) => a.length === b.length && a.every((t, i) => t === b[i]);

interface EditPostModalProps {
  open: boolean;
  post: Post | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export const EditPostModal = ({ open, post, onOpenChange, onSaved }: EditPostModalProps) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<Category>("Technology");
  const [tags, setTags] = useState<string[]>([]);
  const [summary, setSummary] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const storageKey = post ? draftKey(storage.getUser()?.id, post.id) : null;
  const original: EditDraft | null = post
    ? {
        title: post.title,
        content: post.content,
        category: ((post.category || post.tags?.[0]) as Category) || "Technology",
        tags: post.topics ?? [],
        summary: post.summary ?? "",
      }
    : null;
  const unchanged = (d: EditDraft) =>
    !!original &&
    d.title === original.title &&
    d.content === original.content &&
    d.category === original.category &&
    sameTags(d.tags, original.tags) &&
    (d.summary ?? "") === (original.summary ?? "");

  const autosave = useDraftAutosave<EditDraft>(
    storageKey,
    { title, content, category, tags, summary },
    // Only start saving once the form holds this post; an unchanged form clears the draft.
    { enabled: open && loadedFor === post?.id, isEmpty: unchanged },
  );

  // Load the post, or unsaved edits to it from an earlier session.
  useEffect(() => {
    if (!open) {
      setLoadedFor(null);
      return;
    }
    if (!post || !original || !storageKey) return;

    const saved = readDraft<EditDraft>(storageKey);
    const start = saved && !unchanged(saved.data) ? saved.data : original;
    setTitle(start.title);
    setContent(start.content);
    setCategory(CATEGORIES.includes(start.category) ? start.category : "Technology");
    setTags(Array.isArray(start.tags) ? start.tags : []);
    setSummary(start.summary ?? "");
    setLoadedFor(post.id);

    if (start !== original) {
      toast.success("Restored your unsaved changes", {
        action: {
          label: "Discard",
          onClick: () => {
            autosave.clear();
            setTitle(original.title);
            setContent(original.content);
            setCategory(original.category);
            setTags(original.tags);
            setSummary(original.summary ?? "");
          },
        },
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, post?.id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!post) return;

    if (!title.trim() || !content.trim()) {
      toast.error("Title and content are required.");
      return;
    }

    try {
      setSubmitting(true);
      await updateBlogPost(post.id, {
        title: title.trim(),
        content: content.trim(),
        category,
        tags,
        summary: summary.trim(),
      });
      autosave.clear();
      toast.success("Post updated successfully.");
      onOpenChange(false);
      onSaved();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Failed to update blog.";
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle className="font-heading">Edit Post</DialogTitle>
            <DialogDescription>
              Update your post details and save the changes to your blog.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-post-title">Title</Label>
            <Input
              id="edit-post-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Your post title..."
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-post-category">Category</Label>
            <select
              id="edit-post-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as Category)}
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
            <Label htmlFor="edit-post-tags">Tags</Label>
            <TagInput id="edit-post-tags" value={tags} onChange={setTags} />
          </div>

          <SummaryField id="edit-post-summary" value={summary} onChange={setSummary} />

          <div className="space-y-2">
            <Label htmlFor="edit-post-content">Content</Label>
            <MarkdownEditor
              id="edit-post-content"
              value={content}
              onChange={setContent}
              placeholder="Update your post... Markdown is supported."
              onUploadImage={uploadPostImage}
            />
          </div>

          <div className="flex items-center justify-end gap-2">
            <AutosaveIndicator status={autosave.status} savedAt={autosave.savedAt} className="mr-auto" />
            <Button type="button" variant="ghost" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
