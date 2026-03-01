import { Post, storage } from "./storage";

const COVER_IMAGES = [
  "https://images.unsplash.com/photo-1555066931-4365d14bab8c?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1633356122102-3fe601e05bd2?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1461749280684-dccba630e2f6?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1516116216624-53e697fedbea?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1504639725590-34d0984388bd?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1550439062-609e1531270e?w=1200&h=800&fit=crop",
  "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=1200&h=800&fit=crop",
];

const placeholderPosts: Omit<Post, "id">[] = [
  {
    title: "Why Rust Is the Future of Systems Programming",
    excerpt: "Rust offers memory safety without a garbage collector, making it ideal for performance-critical applications.",
    content:
      "Rust offers memory safety without a garbage collector, making it ideal for performance-critical applications. Its ownership model eliminates entire classes of bugs at compile time, and its growing ecosystem is attracting developers from C++ and Go alike.\n\nThe borrow checker, while initially challenging, becomes a powerful ally in writing concurrent code. Companies like Mozilla, Cloudflare, and Dropbox are betting big on Rust for their most critical infrastructure.\n\nRust's zero-cost abstractions mean you don't pay a performance penalty for using high-level constructs. The language combines the control of C with the safety of managed languages, creating a unique sweet spot in the programming landscape.",
    coverImage: COVER_IMAGES[0],
    tags: ["Rust", "Systems", "Performance"],
    authorUsername: "alice_dev",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
  },
  {
    title: "A Beginner's Guide to Docker & Containers",
    excerpt: "Containers have revolutionized how we build, ship, and run software. Here's everything you need to know.",
    content:
      "Containers have revolutionized how we build, ship, and run software. Docker simplifies the process of packaging applications with their dependencies into lightweight, portable units.\n\nWhether you're a solo developer or part of a large team, understanding containers is now essential. Docker Compose allows you to define multi-container applications, while Kubernetes orchestrates them at scale.\n\nIn this guide, we cover Dockerfiles, images, volumes, networking, and best practices for production deployments. By the end, you'll be comfortable containerizing any application.",
    coverImage: COVER_IMAGES[1],
    tags: ["Docker", "DevOps", "Containers"],
    authorUsername: "bob_writes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
  },
  {
    title: "React Server Components: What You Need to Know",
    excerpt: "RSC brings server-side rendering to a new level, reducing bundle size and improving performance dramatically.",
    content:
      "React Server Components bring server-side rendering to a new level by allowing components to run exclusively on the server. This reduces bundle size, improves performance, and opens up new patterns for data fetching.\n\nWith RSC, you can directly access databases and file systems from your components without building API endpoints. The mental model shifts from 'everything runs in the browser' to 'render where it makes sense.'\n\nThis post covers the architecture, streaming, suspense boundaries, and practical migration strategies for existing React applications.",
    coverImage: COVER_IMAGES[2],
    tags: ["React", "Frontend", "RSC"],
    authorUsername: "charlie_tech",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
  },
  {
    title: "The Art of Writing Clean Code",
    excerpt: "Clean code isn't about aesthetics — it's about maintainability, readability, and reducing technical debt.",
    content:
      "Clean code isn't just about aesthetics — it's about maintainability, readability, and reducing technical debt. From meaningful variable names to the single responsibility principle, small habits compound into massive productivity gains over time.\n\nThe DRY principle (Don't Repeat Yourself) and SOLID principles provide a framework for writing code that's easy to understand and modify. Code reviews become faster, onboarding new team members becomes smoother.\n\nThis post covers the most impactful practices every developer should adopt, with real-world examples from production codebases.",
    coverImage: COVER_IMAGES[3],
    tags: ["Best Practices", "Clean Code", "Engineering"],
    authorUsername: "diana_codes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 48).toISOString(),
  },
  {
    title: "Building Scalable APIs with GraphQL",
    excerpt: "GraphQL gives clients the power to ask for exactly what they need — no more over-fetching.",
    content:
      "GraphQL gives clients the power to ask for exactly what they need, reducing over-fetching and under-fetching of data. Combined with tools like Apollo Server and type generation, it provides a developer experience that REST struggles to match.\n\nSchema-first design encourages thinking about your data model upfront. Subscriptions enable real-time features, while DataLoader solves the N+1 query problem elegantly.\n\nWe walk through schema design, resolvers, authentication middleware, and performance optimization techniques.",
    coverImage: COVER_IMAGES[4],
    tags: ["GraphQL", "API", "Backend"],
    authorUsername: "alice_dev",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 72).toISOString(),
  },
  {
    title: "Understanding TypeScript Generics",
    excerpt: "Generics are one of TypeScript's most powerful features for writing reusable, type-safe code.",
    content:
      "Generics are one of the most powerful features in TypeScript, enabling you to write reusable, type-safe code. From simple utility types to complex conditional types, mastering generics will level up your TypeScript game.\n\nConditional types, mapped types, and template literal types open up metaprogramming possibilities. The infer keyword lets you extract types from complex structures.\n\nThis guide covers practical examples you can start using today, from generic React components to type-safe API clients.",
    coverImage: COVER_IMAGES[5],
    tags: ["TypeScript", "Frontend", "Types"],
    authorUsername: "bob_writes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 96).toISOString(),
  },
  {
    title: "Mastering CSS Grid in 2024",
    excerpt: "CSS Grid has matured into the most powerful layout system on the web. Time to master it.",
    content:
      "CSS Grid has become the go-to layout system for modern web applications. With subgrid support now widely available, it's more powerful than ever.\n\nGrid template areas provide a visual way to define layouts. Auto-fill and auto-fit create responsive grids without media queries. Named lines and grid-area make complex layouts readable.\n\nThis comprehensive guide takes you from basics to advanced techniques like overlapping grid items and animation.",
    coverImage: COVER_IMAGES[6],
    tags: ["CSS", "Frontend", "Layout"],
    authorUsername: "charlie_tech",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 120).toISOString(),
  },
  {
    title: "The Rise of Edge Computing",
    excerpt: "Edge computing is reshaping how we think about latency, data processing, and application architecture.",
    content:
      "Edge computing brings computation closer to where data is generated, dramatically reducing latency. From CDN edge functions to IoT edge nodes, this paradigm is reshaping application architecture.\n\nPlatforms like Cloudflare Workers, Deno Deploy, and Vercel Edge Functions let you run code in 200+ locations worldwide. The cold start problem is being solved with V8 isolates and WebAssembly.\n\nWe explore use cases, architectural patterns, and the tradeoffs of moving logic to the edge.",
    coverImage: COVER_IMAGES[7],
    tags: ["Edge", "Infrastructure", "Cloud"],
    authorUsername: "diana_codes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 144).toISOString(),
  },
  {
    title: "AI-Assisted Development: A Practical Guide",
    excerpt: "AI coding assistants are transforming developer productivity. Here's how to use them effectively.",
    content:
      "AI coding assistants like GitHub Copilot and Claude are changing how developers write code. But using them effectively requires understanding their strengths and limitations.\n\nThe key is treating AI as a pair programmer, not a replacement. Use it for boilerplate, test generation, refactoring suggestions, and documentation. Always review generated code critically.\n\nThis guide covers prompting strategies, integration workflows, and real productivity metrics from teams using AI assistants daily.",
    coverImage: COVER_IMAGES[8],
    tags: ["AI", "Productivity", "Tools"],
    authorUsername: "alice_dev",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 168).toISOString(),
  },
  {
    title: "WebAssembly: Beyond the Browser",
    excerpt: "Wasm is breaking free from the browser, powering serverless functions, plugins, and even operating systems.",
    content:
      "WebAssembly started as a way to run near-native code in browsers, but it's evolved far beyond that. WASI (WebAssembly System Interface) enables Wasm modules to run on servers, edge nodes, and embedded devices.\n\nLanguages like Rust, Go, and C++ can compile to Wasm, creating portable binaries that run anywhere. The component model promises true language interoperability.\n\nWe explore the Wasm ecosystem, toolchains, and real-world applications from Figma to Fastly.",
    coverImage: COVER_IMAGES[9],
    tags: ["WebAssembly", "Performance", "Infrastructure"],
    authorUsername: "bob_writes",
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 192).toISOString(),
  },
];

const SEED_PROFILES: Record<string, { profileImage: string; bio: string; fullName: string; about: string }> = {
  alice_dev: {
    profileImage: "",
    bio: "Rust enthusiast & full-stack developer. Building the future one commit at a time.",
    fullName: "Alice Chen",
    about: "Senior engineer passionate about systems programming and open source.",
  },
  bob_writes: {
    profileImage: "",
    bio: "DevOps engineer who loves containers, automation, and clean pipelines.",
    fullName: "Bob Martinez",
    about: "Writing about infrastructure, TypeScript, and developer experience.",
  },
  charlie_tech: {
    profileImage: "",
    bio: "Frontend architect. React, CSS, and everything in between.",
    fullName: "Charlie Kim",
    about: "Building beautiful, accessible interfaces for the modern web.",
  },
  diana_codes: {
    profileImage: "",
    bio: "Software craftsperson focused on clean code and edge computing.",
    fullName: "Diana Okafor",
    about: "Exploring the intersection of code quality and distributed systems.",
  },
};

export function seedPostsIfEmpty() {
  const existing = storage.getPosts();
  // Re-seed if posts are missing new fields (excerpt, coverImage, tags)
  const needsReseed = existing.length === 0 || (existing[0] && !existing[0].coverImage);
  if (needsReseed) {
    const userPosts = existing.filter((p) => !p.id.startsWith("seed-"));
    const posts: Post[] = placeholderPosts.map((p, i) => ({
      ...p,
      id: `seed-${i + 1}`,
    }));
    storage.setPosts([...userPosts, ...posts]);
  }

  // Seed profiles
  const existingProfiles = storage.getProfiles();
  if (Object.keys(existingProfiles).length === 0) {
    storage.setProfiles(SEED_PROFILES);
  }
}
