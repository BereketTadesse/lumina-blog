import { Post, storage } from "./storage";

const placeholderPosts: Omit<Post, "id">[] = [
  {
    title: "Why Rust Is the Future of Systems Programming",
    content:
      "Rust offers memory safety without a garbage collector, making it ideal for performance-critical applications. Its ownership model eliminates entire classes of bugs at compile time, and its growing ecosystem is attracting developers from C++ and Go alike. In this post, we explore why companies like Mozilla, Cloudflare, and Dropbox are betting big on Rust.",
    authorUsername: "alice_dev",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    title: "A Beginner's Guide to Docker & Containers",
    content:
      "Containers have revolutionized how we build, ship, and run software. Docker simplifies the process of packaging applications with their dependencies into lightweight, portable units. Whether you're a solo developer or part of a large team, understanding containers is now essential. Let's break it down step by step.",
    authorUsername: "bob_writes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    title: "React Server Components: What You Need to Know",
    content:
      "React Server Components bring server-side rendering to a new level by allowing components to run exclusively on the server. This reduces bundle size, improves performance, and opens up new patterns for data fetching. Here's a practical overview of how they work and when to use them.",
    authorUsername: "charlie_tech",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    title: "The Art of Writing Clean Code",
    content:
      "Clean code isn't just about aesthetics — it's about maintainability, readability, and reducing technical debt. From meaningful variable names to the single responsibility principle, small habits compound into massive productivity gains over time. This post covers the most impactful practices every developer should adopt.",
    authorUsername: "diana_codes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    title: "Building Scalable APIs with GraphQL",
    content:
      "GraphQL gives clients the power to ask for exactly what they need, reducing over-fetching and under-fetching of data. Combined with tools like Apollo Server and type generation, it provides a developer experience that REST struggles to match. We'll walk through schema design, resolvers, and best practices.",
    authorUsername: "alice_dev",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
  {
    title: "Understanding TypeScript Generics",
    content:
      "Generics are one of the most powerful features in TypeScript, enabling you to write reusable, type-safe code. From simple utility types to complex conditional types, mastering generics will level up your TypeScript game. This guide covers practical examples you can start using today.",
    authorUsername: "bob_writes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
];

export function seedPostsIfEmpty() {
  const existing = storage.getPosts();
  if (existing.length === 0) {
    const posts: Post[] = placeholderPosts.map((p, i) => ({
      ...p,
      id: `seed-${i + 1}`,
    }));
    storage.setPosts(posts);
  }
}
