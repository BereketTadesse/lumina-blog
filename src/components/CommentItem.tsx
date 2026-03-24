import { useEffect, useMemo, useState } from "react";
import { CornerDownRight, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Textarea } from "@/components/ui/textarea";
import { storage } from "@/lib/storage";
import { Comment } from "@/lib/interactions";
import { cn } from "@/lib/utils";

interface CommentItemProps {
  comment: Comment;
  currentUsername?: string;
  activeCommentId?: string | null;
  replyPending?: boolean;
  depth?: number;
  onReply?: (parentCommentId: string, text: string) => Promise<void> | void;
  onSave?: (commentId: string, text: string) => Promise<void> | void;
  onDelete?: (commentId: string) => Promise<void> | void;
}

export const CommentItem = ({
  comment,
  currentUsername,
  activeCommentId,
  replyPending = false,
  depth = 0,
  onReply,
  onSave,
  onDelete,
}: CommentItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");

  const busy = activeCommentId === comment.id;

  useEffect(() => {
    setDraft(comment.text);
  }, [comment.text]);

  const isOwner = Boolean(
    currentUsername &&
      comment.authorUsername &&
      currentUsername.toLowerCase() === comment.authorUsername.toLowerCase()
  );

  const profile = useMemo(() => {
    if (!comment.authorUsername) return null;
    return storage.getUserProfile(comment.authorUsername);
  }, [comment.authorUsername]);

  const avatarLabel = (comment.authorUsername || comment.author).slice(0, 2).toUpperCase();
  const displayName = profile?.fullName || comment.author;
  const edited = Boolean(comment.updatedAt && comment.updatedAt !== comment.createdAt);

  const handleSave = async () => {
    const nextValue = draft.trim();
    if (!nextValue || nextValue === comment.text) {
      setDraft(comment.text);
      setIsEditing(false);
      return;
    }

    await onSave?.(comment.id, nextValue);
    setIsEditing(false);
  };

  const handleReply = async () => {
    const nextValue = replyDraft.trim();
    if (!nextValue) return;

    await onReply?.(comment.id, nextValue);
    setReplyDraft("");
    setIsReplying(false);
  };

  return (
    <div className={cn("space-y-3", depth > 0 && "pl-4 sm:pl-6")}>
      <div
        className={cn(
          "group rounded-2xl border px-3 py-3 transition-colors",
          depth > 0 && "relative before:absolute before:-left-4 before:top-5 before:h-px before:w-3 before:bg-border/70 sm:before:-left-6 sm:before:w-4",
          isOwner
            ? "border-primary/20 bg-primary/5 shadow-[0_10px_30px_rgba(14,165,233,0.08)]"
            : "border-border/70 bg-background/80"
        )}
      >
        <div className="flex gap-3">
        <Avatar className="mt-0.5 h-8 w-8 border border-border/60">
          <AvatarImage src={profile?.profileImage} alt={displayName} />
          <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground">
            {avatarLabel}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-semibold text-foreground">{displayName}</span>
                {isOwner && (
                  <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">
                    You
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {new Date(comment.createdAt).toLocaleDateString()}
                </span>
                {edited && <span className="text-[11px] text-muted-foreground">Edited</span>}
              </div>
              {comment.authorUsername && (
                <p className="text-[11px] text-muted-foreground">@{comment.authorUsername}</p>
              )}
            </div>

            {isOwner && !isEditing && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full text-muted-foreground opacity-100 transition hover:bg-background sm:opacity-0 sm:group-hover:opacity-100"
                    disabled={busy}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-40 rounded-xl">
                  <DropdownMenuItem onClick={() => setIsEditing(true)} className="gap-2 rounded-lg">
                    <Pencil className="h-4 w-4" />
                    Edit comment
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setConfirmDelete(true)}
                    className="gap-2 rounded-lg text-destructive focus:text-destructive"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete comment
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>

            {isEditing ? (
              <div className="mt-3 space-y-3">
                <Textarea
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  className="min-h-[96px] rounded-2xl border-border/70 bg-background/90 text-sm"
                  disabled={busy}
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setDraft(comment.text);
                      setIsEditing(false);
                    }}
                    disabled={busy}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full px-4"
                    onClick={handleSave}
                    disabled={busy || !draft.trim()}
                  >
                    Save changes
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-foreground/80">{comment.text}</p>
                <div className="mt-3 flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-8 rounded-full px-3 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => setIsReplying((value) => !value)}
                    disabled={replyPending}
                  >
                    <CornerDownRight className="mr-1.5 h-3.5 w-3.5" />
                    Reply
                  </Button>
                </div>
              </>
            )}

            {isReplying && !isEditing && (
              <div className="mt-3 space-y-3 rounded-2xl border border-dashed border-border/70 bg-muted/30 p-3">
                <Textarea
                  value={replyDraft}
                  onChange={(event) => setReplyDraft(event.target.value)}
                  placeholder={`Reply to ${displayName}...`}
                  className="min-h-[84px] rounded-2xl border-border/70 bg-background/90 text-sm"
                  disabled={replyPending}
                />
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full"
                    onClick={() => {
                      setReplyDraft("");
                      setIsReplying(false);
                    }}
                    disabled={replyPending}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    className="rounded-full px-4"
                    onClick={handleReply}
                    disabled={replyPending || !replyDraft.trim()}
                  >
                    {replyPending ? "Posting..." : "Post reply"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this comment?</AlertDialogTitle>
            <AlertDialogDescription>
              This action removes your comment from the thread. You cannot undo it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => onDelete?.(comment.id)}
              disabled={busy}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {(comment.replies ?? []).length > 0 && (
        <div className="space-y-3">
          {(comment.replies ?? []).map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUsername={currentUsername}
              activeCommentId={activeCommentId}
              replyPending={replyPending}
              depth={depth + 1}
              onReply={onReply}
              onSave={onSave}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};
