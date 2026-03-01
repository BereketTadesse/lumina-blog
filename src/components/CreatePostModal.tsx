import { useState } from "react";
import { storage } from "@/lib/storage";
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

export const CreatePostModal = ({ onCreated }: Props) => {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [coverImage, setCoverImage] = useState("");
  const [coverPreview, setCoverPreview] = useState("");

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setCoverImage(dataUrl);
      setCoverPreview(dataUrl);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    const user = storage.getUser();
    const parsedTags = tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    storage.addPost({
      id: crypto.randomUUID(),
      title: title.trim(),
      excerpt: excerpt.trim() || content.trim().slice(0, 120) + "...",
      content: content.trim(),
      coverImage: coverImage || "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&h=800&fit=crop",
      tags: parsedTags.length > 0 ? parsedTags : ["General"],
      authorUsername: user?.username || "Anonymous",
      createdAt: new Date().toISOString(),
    });

    setTitle("");
    setExcerpt("");
    setContent("");
    setTags("");
    setCoverImage("");
    setCoverPreview("");
    setOpen(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <div className="bg-card border rounded-xl p-4 flex gap-3 items-center cursor-pointer hover:bg-accent/50 transition-all shadow-sm group">
          <div className="h-10 w-10 rounded-full bg-accent flex items-center justify-center shrink-0">
            <Plus className="h-5 w-5 text-primary group-hover:scale-110 transition-transform" />
          </div>
          <div className="flex-1 bg-muted/50 rounded-full px-5 py-2.5 text-muted-foreground text-sm font-medium border border-transparent group-hover:border-primary/20 group-hover:bg-muted transition-all">
            Start a post...
          </div>
        </div>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="font-heading">New Post</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Cover image */}
          <div className="space-y-2">
            <Label>Cover Image</Label>
            {coverPreview ? (
              <div className="relative rounded-lg overflow-hidden h-36">
                <img src={coverPreview} alt="Cover" className="w-full h-full object-cover" />
                <Button
                  type="button"
                  size="icon"
                  variant="destructive"
                  className="absolute top-2 right-2 h-7 w-7"
                  onClick={() => { setCoverImage(""); setCoverPreview(""); }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            ) : (
              <label className="flex flex-col items-center justify-center h-28 rounded-lg border-2 border-dashed cursor-pointer hover:bg-muted/50 transition-colors">
                <ImagePlus className="h-6 w-6 text-muted-foreground mb-1" />
                <span className="text-xs text-muted-foreground">Upload cover image</span>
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
            <Label htmlFor="post-excerpt">Excerpt</Label>
            <Input
              id="post-excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="A short summary (optional)..."
            />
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

          <div className="space-y-2">
            <Label htmlFor="post-tags">Tags (comma separated)</Label>
            <Input
              id="post-tags"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="React, TypeScript, DevOps..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Publish</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};
