import { useState } from "react";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { Bookmark } from "lucide-react";
import { toast } from "sonner";
import { ApiError } from "@/lib/api/client";
import { useSavedIds, useToggleSave } from "@/lib/posts-api";
import { cn } from "@/lib/utils";

interface SaveButtonProps {
  postId: string;
  /** Show "Save" / "Saved" next to the icon. */
  withLabel?: boolean;
  className?: string;
}

/** Bookmark toggle for "Save for later". Visitors are sent to sign in. */
export const SaveButton = ({ postId, withLabel = false, className }: SaveButtonProps) => {
  const requireAuth = useRequireAuth();
  const { data: savedIds } = useSavedIds();
  const toggleSave = useToggleSave();
  const [busy, setBusy] = useState(false);
  const saved = savedIds?.has(postId) ?? false;
  const isRealPost = Boolean(postId) && !postId.startsWith("remote-post-");

  const onClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (!requireAuth("save posts for later")) return;
    if (busy || !isRealPost) return;

    setBusy(true);
    try {
      await toggleSave(postId, !saved);
      toast.success(saved ? "Removed from saved posts." : "Saved. Find it under Saved.");
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) {
        toast.error("This post isn't available to save any more.");
      } else {
        toast.error(saved ? "Couldn't remove this post. Try again." : "Couldn't save this post. Try again.");
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={busy}
      aria-pressed={saved}
      aria-label={saved ? "Remove from saved" : "Save for later"}
      title={saved ? "Remove from saved" : "Save for later"}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md p-1.5 text-sm font-medium transition-colors hover:text-primary disabled:opacity-60",
        saved ? "text-primary" : "text-muted-foreground",
        className,
      )}
    >
      <Bookmark className={cn("h-[18px] w-[18px]", saved && "fill-current")} aria-hidden="true" />
      {withLabel && <span>{saved ? "Saved" : "Save"}</span>}
    </button>
  );
};
