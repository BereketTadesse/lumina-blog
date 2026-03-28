import { useEffect, useMemo, useState } from "react";
import { CornerDownRight, MoreHorizontal, Pencil, Send, Trash2 } from "lucide-react";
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
import { fetchRepliesByComment } from "@/lib/posts-api";

interface CommentItemProps {
  comment: Comment;
  currentUsername?: string;
  currentUserId?: string;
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
  currentUserId,
  activeCommentId,
  replyPending = false,
  depth = 0,
  onReply,
  onSave,
  onDelete,
}: CommentItemProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [localText, setLocalText] = useState(comment.text);
  const [localDeleted, setLocalDeleted] = useState(false);
  const [draft, setDraft] = useState(comment.text);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isReplying, setIsReplying] = useState(false);
  const [replyDraft, setReplyDraft] = useState("");
  const [showReplies, setShowReplies] = useState(false); 

  const busy = activeCommentId === comment.id;

  useEffect(() => {
    setLocalText(comment.text);
    setDraft(comment.text);
  }, [comment.text]);

  const currentProfile = currentUsername ? storage.getUserProfile(currentUsername) : null;
  const currentDisplayName = currentProfile?.fullName || currentUsername || "";
  const isOwner = Boolean(
    (currentUsername && comment.authorUsername && currentUsername.trim().toLowerCase() === comment.authorUsername.trim().toLowerCase()) ||
    (currentUserId && comment.authorId && currentUserId === comment.authorId) ||
    (currentDisplayName &&
      comment.author &&
      currentDisplayName.trim().toLowerCase() === comment.author.trim().toLowerCase())
  );

  const profile = useMemo(() => {
    if (!comment.authorUsername) return null;
    return storage.getUserProfile(comment.authorUsername.trim());
  }, [comment.authorUsername]);

  const rawAuthorLabel = (comment.authorUsername || comment.author || "").trim();
  const avatarLabel = rawAuthorLabel.slice(0, 2).toUpperCase();
  const displayName = (profile?.fullName || comment.author || "").trim();
  const edited = Boolean(comment.updatedAt && comment.updatedAt !== comment.createdAt);
  const commentReplyCount = comment.replyCount || 0;
  
  const [fetchedReplies, setFetchedReplies] = useState<Comment[]>([]);
  const [isFetchingReplies, setIsFetchingReplies] = useState(false);
  const repliesToDisplay = (comment.replies ?? []).length > 0 ? comment.replies! : fetchedReplies;
  const hasReplies = repliesToDisplay.length > 0 || commentReplyCount > 0;

  const handleToggleReplies = async () => {
    if (!showReplies) {
      setShowReplies(true);
      if ((comment.replies ?? []).length === 0 && fetchedReplies.length === 0 && commentReplyCount > 0) {
        try {
          setIsFetchingReplies(true);
          const replies = await fetchRepliesByComment(comment.id);
          setFetchedReplies(replies);
        } catch (error) {
          console.error("Failed to fetch replies:", error);
        } finally {
          setIsFetchingReplies(false);
        }
      }
    } else {
      setShowReplies(false);
    }
  };

  const handleSave = async () => {
    const nextValue = draft.trim();
    if (!nextValue || nextValue === localText) {
      setDraft(localText);
      setIsEditing(false);
      return;
    }

    try {
      await onSave?.(comment.id, nextValue);
      setLocalText(nextValue);
      setIsEditing(false);
    } catch (error) {
      console.error("Comment edit failed", { commentId: comment.id, nextValue, error });
      // Keep the editor open so the user can retry or adjust the text.
    }
  };

  const handleReply = async () => {
    const nextValue = replyDraft.trim();
    if (!nextValue) return;

    await onReply?.(comment.id, nextValue);
    setReplyDraft("");
    setIsReplying(false);
    setShowReplies(true);
  };

  // Convert time formatting to match IG style "38w", "2h", "5m"
  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);
    
    if (diffInSeconds < 60) return "Just now";
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}h`;
    if (diffInSeconds < 604800) return `${Math.floor(diffInSeconds / 86400)}d`;
    if (diffInSeconds < 31536000) return `${Math.floor(diffInSeconds / 604800)}w`;
    return `${Math.floor(diffInSeconds / 31536000)}y`;
  };

  if (localDeleted) return null;

  return (
    <div className={cn("space-y-1 mb-4", depth === 0 && "mb-5 mt-1", depth === 1 && "pl-[44px] sm:pl-[52px] mb-3")}>
      <div className="group relative flex gap-3 transition-colors">
        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
          <AvatarImage src={profile?.profileImage} alt={displayName} />
          <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground border border-border/60">
            {avatarLabel}
          </AvatarFallback>
        </Avatar>

        <div className="min-w-0 flex-1 relative group">
          {isEditing ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[13px] font-semibold text-foreground">{displayName}</span>
              </div>
              <Textarea
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void handleSave();
                  }
                }}
                className="min-h-[80px] rounded-xl border-border/70 bg-background/90 text-[13px] resize-none"
                disabled={busy}
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="rounded-full h-7 px-3 text-[11px]"
                  onClick={() => {
                    setDraft(localText);
                    setIsEditing(false);
                  }}
                  disabled={busy}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  size="sm"
                  className="rounded-full h-8 gap-1.5 px-4 text-[11px] font-bold"
                  onClick={handleSave}
                  disabled={busy || !draft.trim()}
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Click Send here to update this comment. Press Enter to send, or Shift+Enter for a new line.
              </p>
            </div>
          ) : (
            <div>
              <div className="text-[14px] leading-snug break-words pr-8">
                <span className="font-bold text-foreground mr-1.5">{displayName}</span>
                {isOwner && (
                  <span className="rounded bg-primary/10 px-1 py-0.5 text-[9px] font-bold text-primary mr-1.5 align-middle">
                    YOU
                  </span>
                )}
                <span className="text-foreground/90 whitespace-pre-wrap">{localText}</span>
              </div>

              <div className="mt-1 flex items-center gap-4 text-[12px] font-semibold text-muted-foreground">
                <span>{formatDate(comment.createdAt)}</span>
                <button
                  type="button"
                  className="hover:text-foreground transition-colors"
                  onClick={() => setIsReplying((value) => !value)}
                  disabled={replyPending}
                >
                  Reply
                </button>
                {edited && <span className="font-normal text-muted-foreground/70">Edited</span>}
                
                {isOwner && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="ml-auto text-muted-foreground transition-colors hover:text-foreground"
                        disabled={busy}
                        aria-label="More options"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40 rounded-xl">
                      <DropdownMenuItem onClick={() => setIsEditing(true)} className="gap-2 rounded-lg text-xs">
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setConfirmDelete(true)}
                        className="gap-2 rounded-lg text-xs text-destructive focus:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="rounded-2xl max-w-sm">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-center">Delete Comment?</AlertDialogTitle>
            <AlertDialogDescription className="text-center">
              Are you sure you want to delete this comment?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="sm:justify-center gap-2">
            <AlertDialogCancel className="rounded-full w-full sm:w-auto h-10 px-8 text-sm m-0">Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="rounded-full w-full sm:w-auto h-10 px-8 text-sm m-0 bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={async (event) => {
                event.preventDefault();

                try {
                  await onDelete?.(comment.id);
                  setLocalDeleted(true);
                  setConfirmDelete(false);
                } catch {
                  // Keep the confirmation dialog open when deletion fails.
                }
              }}
              disabled={busy}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Hide / View Replies Toggle */}
      {hasReplies && depth === 0 && !isReplying && (
        <div className="mt-2 pl-[44px]">
          <button 
            onClick={handleToggleReplies}
            className="flex items-center gap-3 text-[12px] font-semibold text-muted-foreground hover:text-foreground transition-colors group disabled:opacity-50"
            disabled={isFetchingReplies}
          >
            <div className="h-[1px] w-6 bg-muted-foreground/40 group-hover:bg-muted-foreground/60 transition-colors" />
            {isFetchingReplies ? "Loading replies..." : showReplies ? "Hide replies" : `View replies (${Math.max(commentReplyCount, repliesToDisplay.length)})`}
          </button>
        </div>
      )}

      {/* Draft Reply Editor */}
      {isReplying && !isEditing && (
        <div className="mt-2 pl-[44px] sm:pl-[52px]">
          <div className="flex gap-3">
             <div className="min-w-0 flex-1">
                <Textarea
                  value={replyDraft}
                  onChange={(event) => setReplyDraft(event.target.value)}
                  placeholder={`Reply to ${displayName}...`}
                  className="min-h-[50px] rounded-xl border-border/70 bg-background/50 text-[13px] resize-none"
                  disabled={replyPending}
                  autoFocus
                />
                <div className="mt-2 flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="rounded-full h-7 px-3 text-[11px]"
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
                    className="rounded-full h-7 px-4 text-[11px] font-bold"
                    onClick={handleReply}
                    disabled={replyPending || !replyDraft.trim()}
                  >
                    {replyPending ? "Posting" : "Reply"}
                  </Button>
                </div>
             </div>
          </div>
        </div>
      )}

      {/* Nested Replies Rendering */}
      {hasReplies && (depth > 0 || showReplies || isReplying) && (
        <div className="mt-3">
          {repliesToDisplay.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={reply}
              currentUsername={currentUsername}
              currentUserId={currentUserId}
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
