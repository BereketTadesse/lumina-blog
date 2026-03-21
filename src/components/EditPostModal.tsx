import { useEffect, useState } from "react";
import { Post } from "@/lib/storage";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { updateBlogPost } from "@/lib/posts-api";

const CATEGORIES = ["Technology", "Lifestyle", "Business", "Coding", "Other"] as const;

interface EditPostModalProps {
  open: boolean;
  post: Post | null;
  onOpenChange: (open: boolean) => void;
  onSaved: () => void;
}

export const EditPostModal = ({ open, post, onOpenChange, onSaved }: EditPostModalProps) => {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Technology");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!post) return;

    setTitle(post.title);
    setContent(post.content);
    setCategory((post.tags?.[0] as (typeof CATEGORIES)[number]) || "Technology");
  }, [post]);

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
      });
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
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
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
            <Label htmlFor="edit-post-content">Content</Label>
            <Textarea
              id="edit-post-content"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Update your post..."
              rows={8}
              required
            />
          </div>

          <div className="flex justify-end gap-2">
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
