import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
    ThumbsUp,
    ThumbsDown,
    MessageCircle,
    Share2,
    Bookmark,
    Plus,
    BookOpen,
    X,
    Send
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState } from "react";
import { toast } from "sonner";

interface BlogDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    blog: {
        id: string | number;
        title: string;
        time: string;
        img: string;
    } | null;
}

export const BlogDetailModal = ({ isOpen, onClose, blog }: BlogDetailModalProps) => {
    const [liked, setLiked] = useState(false);
    const [disliked, setDisliked] = useState(false);
    const [likes, setLikes] = useState(Math.floor(Math.random() * 500) + 100);
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState("");
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [replyText, setReplyText] = useState("");
    const [comments, setComments] = useState<{ id: number; author: string; text: string; time: string; replies?: { id: number; author: string; text: string; time: string; }[] }[]>([
        { id: 1, author: "Alex River", text: "This is a fantastic breakdown! Really helped me understand the rust ecosystem.", time: "2h ago", replies: [] },
        { id: 2, author: "Sarah Chen", text: "Quality content as always. Looking forward to more.", time: "4h ago", replies: [{ id: 3, author: "You", text: "Glad you liked it!", time: "1h ago" }] }
    ]);

    if (!blog) return null;

    const handleLike = () => {
        if (disliked) setDisliked(false);
        setLiked(!liked);
        setLikes(prev => liked ? prev - 1 : prev + 1);
        toast.success(liked ? "Unliked" : "Liked!");
    };

    const handleDislike = () => {
        if (liked) {
            setLiked(false);
            setLikes(prev => prev - 1);
        }
        setDisliked(!disliked);
        toast.info(disliked ? "Removed dislike" : "Disliked");
    };

    const handleShare = () => {
        navigator.clipboard.writeText(window.location.href);
        toast.success("Link copied to clipboard!");
    };

    const handleAddComment = () => {
        if (!commentText.trim()) return;
        const newComment = {
            id: Date.now(),
            author: "You",
            text: commentText,
            time: "Just now",
            replies: []
        };
        setComments([newComment, ...comments]);
        setCommentText("");
        toast.success("Comment posted!");
    };

    const handleAddReply = (parentId: number) => {
        if (!replyText.trim()) return;
        const newReply = {
            id: Date.now(),
            author: "You",
            text: replyText,
            time: "Just now"
        };
        setComments(comments.map(c => 
            c.id === parentId 
                ? { ...c, replies: [...(c.replies || []), newReply] } 
                : c
        ));
        setReplyText("");
        setReplyingTo(null);
        toast.success("Reply posted!");
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0 border-none rounded-2xl bg-card">
                <DialogHeader className="absolute top-4 right-4 z-50">
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full bg-black/20 hover:bg-black/40 text-white border-none transition-colors">
                        <X className="h-4 w-4" />
                    </Button>
                </DialogHeader>

                {/* Hero Image */}
                <div className="relative w-full aspect-video bg-muted shrink-0">
                    <div className="absolute top-6 left-6 z-10">
                        <span className="bg-[#E7F6F2] text-[#2C6E49] text-[10px] font-bold px-3 py-1.5 rounded-full uppercase tracking-widest border border-[#2C6E49]/20 shadow-sm">
                            #Recommended
                        </span>
                    </div>
                    <img
                        src={blog.img}
                        alt={blog.title}
                        className="w-full h-full object-cover"
                    />
                    <div className="absolute bottom-6 left-6 flex gap-3">
                        <Button size="sm" className="bg-[#E7F6F2] hover:bg-[#D1EBE5] text-[#2C6E49] border-none text-xs font-bold h-10 px-5 rounded-full shadow-lg">
                            <BookOpen className="h-4 w-4 mr-2" />
                            Read full article
                        </Button>
                        <Button variant="secondary" size="sm" className="bg-white/90 hover:bg-white text-foreground border-none text-xs font-bold h-10 px-5 rounded-full shadow-lg">
                            <Bookmark className="h-4 w-4 mr-2" />
                            Save for later
                        </Button>
                    </div>
                </div>

                {/* Content Area */}
                <div className="p-8 pb-0">
                    <div className="space-y-2 mb-8">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{blog.time}</p>
                        <DialogTitle className="font-heading text-4xl font-bold leading-tight">
                            {blog.title}
                        </DialogTitle>
                    </div>

                    <div className="space-y-6 text-foreground/80 leading-relaxed text-lg mb-12">
                        <p>
                            In the rapidly evolving landscape of modern software development, {blog.title} has emerged as a cornerstone topic. This article explores the intricate details and background context that make it so significant in today's tech ecosystem.
                        </p>
                        <p>
                            Our deep dive into the architecture and implementation strategies reveals how performance and safety can coexist in high-pressure environments. Whether you're a seasoned professional or just starting out, these insights will help you navigate the complexities of contemporary engineering.
                        </p>
                        <p>
                            When we look at the data from the past eighteen months, the trend becomes undeniable. Teams that adopt these paradigms report a 40% increase in deployment frequency and a significantly lower mean time to recovery. It's not just about the code; it's about the culture of excellence that these tools foster.
                        </p>
                        <p>
                            Furthermore, the community support surrounding this ecosystem is unparalleled. Open-source contributors from across the globe are constantly pushing the boundaries of what's possible, ensuring that the documentation and utility libraries remain state-of-the-art.
                        </p>
                        <p className="bg-muted/30 p-6 border-l-4 border-primary italic rounded-r-lg">
                            "The shift towards more robust, type-safe development isn't just a preference—it's a necessity for the scale of systems we're building today."
                        </p>
                        <p>
                            As we move into the next quarter, we expect to see even more integration between these systems and the broader cloud-native landscape. The future is bright, and those who stay ahead of the curve will be well-positioned to lead the next wave of digital transformation.
                        </p>
                        <p>
                            In conclusion, staying informed about {blog.title} is no longer optional for serious developers. It is a fundamental requirement for anyone looking to build robust, scalable, and maintainable systems in the modern era. Thank you for reading, and we look forward to hearing your thoughts in the comments below.
                        </p>
                    </div>

                    {/* Interaction Bar (At the end of content) */}
                    <div className="py-8 border-t bg-secondary/30 -mx-8 px-8 flex items-center justify-between mt-8 sticky-interactions">
                        <div className="flex items-center gap-8">
                            <button
                                onClick={handleLike}
                                className={cn(
                                    "flex items-center gap-2 group transition-colors",
                                    liked ? "text-primary" : "text-muted-foreground hover:text-primary"
                                )}
                            >
                                <div className={cn("p-2 rounded-full transition-colors", liked ? "bg-primary/10" : "group-hover:bg-primary/5")}>
                                    <ThumbsUp className="h-5 w-5" />
                                </div>
                                <span className="text-sm font-bold">{likes} Likes</span>
                            </button>

                            <button
                                onClick={handleDislike}
                                className={cn(
                                    "flex items-center gap-2 group transition-colors",
                                    disliked ? "text-destructive" : "text-muted-foreground hover:text-destructive"
                                )}
                            >
                                <div className={cn("p-2 rounded-full transition-colors", disliked ? "bg-destructive/10" : "group-hover:bg-destructive/5")}>
                                    <ThumbsDown className="h-5 w-5" />
                                </div>
                                <span className="text-sm font-bold">Dislike</span>
                            </button>

                            <button
                                onClick={() => setShowComments(!showComments)}
                                className={cn(
                                    "flex items-center gap-2 group transition-colors",
                                    showComments ? "text-primary" : "text-muted-foreground hover:text-primary"
                                )}
                            >
                                <div className={cn("p-2 rounded-full", showComments ? "bg-primary/10" : "group-hover:bg-primary/5")}>
                                    <MessageCircle className="h-5 w-5" />
                                </div>
                                <span className="text-sm font-bold">{comments.length} Comments</span>
                            </button>
                        </div>

                        <button
                            onClick={handleShare}
                            className="flex items-center gap-2 text-muted-foreground hover:text-primary group transition-colors font-bold text-sm"
                        >
                            <Share2 className="h-5 w-5" />
                            Copy Link
                        </button>
                    </div>

                    {/* Comments Section */}
                    {showComments && (
                        <div className="pt-8 pb-12 space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
                            <div className="space-y-6">
                                {comments.map((comment) => (
                                    <div key={comment.id} className="space-y-1 mb-4">
                                        <div className="group relative flex gap-3 transition-colors">
                                            <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                                                <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground border border-border/60">
                                                    {comment.author.slice(0, 2).toUpperCase()}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1 relative group">
                                                <div className="text-[14px] leading-snug break-words">
                                                    <span className="font-bold text-foreground mr-1.5">{comment.author}</span>
                                                    {comment.author === "You" && (
                                                      <span className="rounded bg-primary/10 px-1 py-0.5 text-[9px] font-bold text-primary mr-1.5 align-middle">YOU</span>
                                                    )}
                                                    <span className="text-foreground/90 whitespace-pre-wrap">{comment.text}</span>
                                                </div>
                                                <div className="mt-1 flex items-center gap-4 text-[12px] font-semibold text-muted-foreground">
                                                    <span>{comment.time}</span>
                                                    <button onClick={() => setReplyingTo(comment.id)} className="hover:text-foreground transition-colors">Reply</button>
                                                </div>
                                            </div>
                                        </div>

                                        {(comment.replies || []).length > 0 && (
                                            <div className="mt-3 space-y-3">
                                                {(comment.replies || []).map((reply) => (
                                                    <div key={reply.id} className="pl-[44px] sm:pl-[52px] group relative flex gap-3 transition-colors mb-2">
                                                        <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                                                            <AvatarFallback className="bg-secondary text-[10px] font-semibold text-secondary-foreground border border-border/60">
                                                                {reply.author.slice(0, 2).toUpperCase()}
                                                            </AvatarFallback>
                                                        </Avatar>
                                                        <div className="min-w-0 flex-1 relative group">
                                                            <div className="text-[14px] leading-snug break-words">
                                                                <span className="font-bold text-foreground mr-1.5">{reply.author}</span>
                                                                {reply.author === "You" && (
                                                                  <span className="rounded bg-primary/10 px-1 py-0.5 text-[9px] font-bold text-primary mr-1.5 align-middle">YOU</span>
                                                                )}
                                                                <span className="text-foreground/90 whitespace-pre-wrap">{reply.text}</span>
                                                            </div>
                                                            <div className="mt-1 flex items-center gap-4 text-[12px] font-semibold text-muted-foreground">
                                                                <span>{reply.time}</span>
                                                                <button onClick={() => setReplyingTo(comment.id)} className="hover:text-foreground transition-colors">Reply</button>
                                                            </div>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {replyingTo === comment.id && (
                                            <div className="mt-2 pl-[44px] sm:pl-[52px]">
                                                <div className="flex gap-3">
                                                    <div className="min-w-0 flex-1">
                                                        <textarea
                                                            value={replyText}
                                                            onChange={(e) => setReplyText(e.target.value)}
                                                            placeholder={`Reply to ${comment.author}...`}
                                                            className="w-full min-h-[50px] p-3 rounded-xl border border-border/70 bg-background/50 text-[13px] resize-none focus:outline-none focus:border-primary/50"
                                                            autoFocus
                                                        />
                                                        <div className="mt-2 flex items-center justify-end gap-2">
                                                            <Button
                                                                type="button"
                                                                variant="ghost"
                                                                size="sm"
                                                                className="rounded-full h-7 px-3 text-[11px]"
                                                                onClick={() => {
                                                                    setReplyText("");
                                                                    setReplyingTo(null);
                                                                }}
                                                            >
                                                                Cancel
                                                            </Button>
                                                            <Button
                                                                type="button"
                                                                size="sm"
                                                                className="rounded-full h-7 px-4 text-[11px] font-bold"
                                                                onClick={() => handleAddReply(comment.id)}
                                                                disabled={!replyText.trim()}
                                                            >
                                                                Reply
                                                            </Button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div className="flex gap-3 items-start pt-4 border-t border-border/40">
                                <Avatar className="mt-0.5 h-8 w-8 shrink-0">
                                    <AvatarFallback className="bg-primary text-primary-foreground font-bold text-[10px]">ME</AvatarFallback>
                                </Avatar>
                                <div className="flex-1 relative">
                                    <Input
                                        placeholder="Add a comment..."
                                        className="pr-12 py-5 rounded-xl border-border/70 bg-background/50 text-[13px] shadow-none focus-visible:ring-1"
                                        value={commentText}
                                        onChange={(e) => setCommentText(e.target.value)}
                                        onKeyDown={(e) => e.key === "Enter" && handleAddComment()}
                                    />
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="absolute right-1 top-1/2 -translate-y-1/2 text-primary hover:text-primary/80 hover:bg-transparent h-8 w-8"
                                        onClick={handleAddComment}
                                        disabled={!commentText.trim()}
                                    >
                                        <Send className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Bottom Padding to ensure full visibility of footer on mobile/weird ratios */}
                    <div className="h-8"></div>
                </div>
            </DialogContent>
        </Dialog>
    );
};
