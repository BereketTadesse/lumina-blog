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
    <aside className="hidden animate-fade-in space-y-5 lg:block">
      <div className="space-y-4 rounded-3xl border border-border/70 bg-card/85 p-5 shadow-sm dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.32)]">
        <h2 className="px-1 font-heading text-2xl font-bold text-primary/90">Recommended Blogs</h2>
        <div className="space-y-3">
          {RECOMMENDED_BLOGS.map((blog) => (
            <div
              key={blog.id}
              className="group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 transition-colors hover:bg-accent/40"
              onClick={() => openBlog(blog)}
            >
              <img
                src={blog.img}
                alt={blog.title}
                className="h-14 w-14 rounded-2xl border border-border/50 object-cover shadow-sm ring-primary/20 transition-all group-hover:ring-2"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
                  {blog.title}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">{blog.time}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4 rounded-3xl border border-border/70 bg-card/85 p-5 shadow-sm dark:border-white/8 dark:bg-white/[0.04] dark:shadow-[0_18px_45px_rgba(0,0,0,0.32)]">
        <h2 className="px-1 font-heading text-2xl font-bold text-primary/90">Trending Blogs</h2>
        <div className="space-y-3">
          {TRENDING_BLOGS.map((blog) => (
            <div
              key={blog.id}
              className="group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 transition-colors hover:bg-accent/40"
              onClick={() => openBlog(blog)}
            >
              <img
                src={blog.img}
                alt={blog.title}
                className="h-14 w-14 rounded-2xl border border-border/50 object-cover shadow-sm ring-primary/20 transition-all group-hover:ring-2"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
                  {blog.title}
                </p>
                <p className="mt-1 text-[10px] text-muted-foreground">{blog.time}</p>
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
