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
import { cn, createPostShareUrl } from "@/lib/utils";
import { BlogImage } from "@/components/BlogImage";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { incrementBlogShare, toggleBlogDislike, toggleBlogLike } from "@/lib/posts-api";
import { interactions, INTERACTIONS_UPDATED_EVENT } from "@/lib/interactions";

interface BlogDetailModalProps {
    isOpen: boolean;
    onClose: () => void;
    blog: any; // Using any to support both hardcoded and real Post objects
}

export const BlogDetailModal = ({ isOpen, onClose, blog }: BlogDetailModalProps) => {
    const [data, setData] = useState(() => interactions.get(blog?.id || ""));
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState("");
    const [replyingTo, setReplyingTo] = useState<number | null>(null);
    const [replyText, setReplyText] = useState("");
    const [comments, setComments] = useState<{ id: number; author: string; text: string; time: string; replies?: { id: number; author: string; text: string; time: string; }[] }[]>([
        { id: 1, author: "Alex River", text: "This is a fantastic breakdown! Really helped me understand the rust ecosystem.", time: "2h ago", replies: [] },
        { id: 2, author: "Sarah Chen", text: "Quality content as always. Looking forward to more.", time: "4h ago", replies: [{ id: 3, author: "You", text: "Glad you liked it!", time: "1h ago" }] }
    ]);

    useEffect(() => {
        if (blog?.id) {
            setData(interactions.get(blog.id));
        }
    }, [blog?.id, isOpen]);

    useEffect(() => {
        const sync = () => {
            if (blog?.id) {
                setData(interactions.get(blog.id));
            }
        };
        window.addEventListener(INTERACTIONS_UPDATED_EVENT, sync);
        return () => window.removeEventListener(INTERACTIONS_UPDATED_EVENT, sync);
    }, [blog?.id]);

    if (!blog) return null;

    const liked = data.userLiked;
    const disliked = data.userDisliked;
    const likes = data.likes;

    const handleLike = async () => {
        if (!blog.id) return;
        try {
            setData(interactions.toggleLike(blog.id));
            await toggleBlogLike(blog.id);
        } catch (err) {
            toast.error("Failed to update like");
            setData(interactions.get(blog.id));
        }
    };

    const handleDislike = async () => {
        if (!blog.id) return;
        try {
            const previous = interactions.get(blog.id);
            const optimistic = interactions.toggleDislike(blog.id);
            setData(optimistic);
            if (previous.userDisliked !== optimistic.userDisliked) {
                const dislikes = await toggleBlogDislike(blog.id);
                if (typeof dislikes === "number") {
                    setData(interactions.syncCounts(blog.id, {
                        dislikes,
                        userLiked: optimistic.userLiked,
                        userDisliked: optimistic.userDisliked,
                    }));
                }
            }
        } catch (err) {
            toast.error("Failed to update reaction");
            setData(interactions.get(blog.id));
        }
    };

    const handleShare = async () => {
        try {
            const shareUrl = createPostShareUrl(blog);
            await navigator.clipboard.writeText(shareUrl);
            toast.success("Link copied to clipboard!");
            setData(interactions.incrementShares(blog.id));
            
            // Increment share count on backend if we have a real ID
            if (blog.id && typeof blog.id === "string" && !blog.id.startsWith("remote-post-")) {
                const shares = await incrementBlogShare(blog.id);
                if (typeof shares === "number") {
                    setData(interactions.syncCounts(blog.id, { shares }));
                }
            }
        } catch (err) {
            toast.error("Could not copy link");
        }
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
                    <BlogImage
                        src={blog.img || blog.coverImage}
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
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">{blog.time || (blog.createdAt ? new Date(blog.createdAt).toLocaleDateString() : "")}</p>
                        <DialogTitle className="font-heading text-4xl font-bold leading-tight">
                            {blog.title}
                        </DialogTitle>
                    </div>

                    <div className="space-y-6 text-foreground/80 leading-relaxed text-lg mb-12">
                        {blog.content ? (
                            <p className="whitespace-pre-wrap">{blog.content}</p>
                        ) : (
                            <>
                                <p>
                                    In the rapidly evolving landscape of modern software development, {blog.title} has emerged as a cornerstone topic. This article explores the intricate details and background context that make it so significant in today's tech ecosystem.
                                </p>
                                <p>
                                    Our deep dive into the architecture and implementation strategies reveals how performance and safety can coexist in high-pressure environments. Whether you're a seasoned professional or just starting out, these insights will help you navigate the complexities of contemporary engineering.
                                </p>
                                <p>
                                    When we look at the data from the past eighteen months, the trend becomes undeniable. Teams that adopt these paradigms report a 40% increase in deployment frequency and a significantly lower mean time to recovery. It's not just about the code; it's about the culture of excellence that these tools foster.
                                </p>
                                <p className="bg-muted/30 p-6 border-l-4 border-primary italic rounded-r-lg">
                                    "The shift towards more robust, type-safe development isn't just a preference—it's a necessity for the scale of systems we're building today."
                                </p>
                                <p>
                                    In conclusion, staying informed about {blog.title} is no longer optional for serious developers. It is a fundamental requirement for anyone looking to build robust, scalable, and maintainable systems in the modern era. Thank you for reading, and we look forward to hearing your thoughts in the comments below.
                                </p>
                            </>
                        )}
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
                                <span className="text-sm font-bold">{data.dislikes || 0} Dislikes</span>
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
                                <span className="text-sm font-bold">{data.commentsCount || comments.length} Comments</span>
                            </button>
                        </div>

                        <button
                            onClick={handleShare}
                            className="flex items-center gap-2 text-muted-foreground hover:text-primary group transition-colors font-bold text-sm"
                        >
                            <Share2 className="h-5 w-5" />
                            <span>{data.shares || blog.shareCount || 0} Shares</span>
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
