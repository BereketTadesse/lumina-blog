import { useState } from "react";
import { BlogDetailModal } from "./BlogDetailModal";

const RECOMMENDED_BLOGS = [
    { id: 1, title: "Rust Retting Chaom...", time: "20 hour 6 minutes", img: "https://picsum.photos/seed/rust/100/100" },
    { id: 2, title: "Rust Izand's Eneram...", time: "97 hyoptimates", img: "https://picsum.photos/seed/izand/100/100" },
    { id: 3, title: "Rust Marketingscati...", time: "4 applications", img: "https://picsum.photos/seed/market/100/100" },
    { id: 4, title: "Rust fos Maronode D...", time: "53.9 comments", img: "https://picsum.photos/seed/maro/100/100" },
    { id: 5, title: "Rust is Best in Pu...", time: "301 comments", img: "https://picsum.photos/seed/best/100/100" },
];

const TRENDING_BLOGS = [
    { id: 6, title: "Rust in Sanplace in NSRA", time: "12k reads", img: "https://picsum.photos/seed/trend1/100/100" },
    { id: 7, title: "Rust in feality", time: "8k reads", img: "https://picsum.photos/seed/trend2/100/100" },
    { id: 8, title: "System Programming 2026", time: "5k reads", img: "https://picsum.photos/seed/trend3/100/100" },
];

export const RightSidebar = () => {
    const [selectedBlog, setSelectedBlog] = useState<any>(null);
    const [modalOpen, setModalOpen] = useState(false);

    const openBlog = (blog: any) => {
        setSelectedBlog(blog);
        setModalOpen(true);
    };

    return (
        <aside className="hidden lg:block space-y-8 animate-fade-in">
            {/* Recommended Section */}
            <div className="space-y-4">
                <h2 className="font-heading text-lg font-bold px-1 text-primary/90">Recommended Blogs</h2>
                <div className="space-y-4">
                    {RECOMMENDED_BLOGS.map((blog) => (
                        <div
                            key={blog.id}
                            className="flex gap-3 items-center group cursor-pointer"
                            onClick={() => openBlog(blog)}
                        >
                            <img
                                src={blog.img}
                                alt={blog.title}
                                className="h-14 w-14 rounded-xl object-cover shadow-sm group-hover:ring-2 ring-primary/20 transition-all border border-border/50"
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors leading-tight">{blog.title}</p>
                                <p className="text-[10px] text-muted-foreground mt-1">{blog.time}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Trending Section */}
            <div className="space-y-4 pt-6 border-t border-border/50">
                <h2 className="font-heading text-lg font-bold px-1 text-primary/90">Trending Blogs</h2>
                <div className="space-y-4">
                    {TRENDING_BLOGS.map((blog) => (
                        <div
                            key={blog.id}
                            className="flex gap-3 items-center group cursor-pointer"
                            onClick={() => openBlog(blog)}
                        >
                            <img
                                src={blog.img}
                                alt={blog.title}
                                className="h-14 w-14 rounded-xl object-cover shadow-sm group-hover:ring-2 ring-primary/20 transition-all border border-border/50"
                            />
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-bold truncate group-hover:text-primary transition-colors leading-tight">{blog.title}</p>
                                <p className="text-[10px] text-muted-foreground mt-1">{blog.time}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            <BlogDetailModal
                isOpen={modalOpen}
                onClose={() => setModalOpen(false)}
                blog={selectedBlog}
            />
        </aside>
    );
};
