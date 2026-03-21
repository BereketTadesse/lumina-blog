import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useBlogs } from "@/lib/posts-api";
import { Monitor, Zap, Users, BookOpen, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Monitor,
    title: "Write Freely",
    description: "A distraction-free editor designed for long-form technical writing.",
  },
  {
    icon: Users,
    title: "Build Community",
    description: "Connect with developers and thinkers who share your interests.",
  },
  {
    icon: Zap,
    title: "Grow Your Reach",
    description: "Get your ideas seen by the right audience through smart discovery.",
  },
  {
    icon: BookOpen,
    title: "Learn & Share",
    description: "Explore curated tech content from writers around the world.",
  },
];

const howItWorks = [
  { step: "01", title: "Create an account", description: "Sign up in seconds and set up your profile." },
  { step: "02", title: "Write your first post", description: "Use our clean editor to share your ideas." },
  { step: "03", title: "Reach your audience", description: "Your posts are discoverable across the platform." },
];

const Index = () => {
  const { data: posts = [] } = useBlogs();
  const recentPosts = posts.slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.24,transparent_42%),linear-gradient(135deg,hsl(var(--brand-deep))/0.08,transparent_45%,hsl(var(--primary))/0.08)] dark:bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.3,transparent_38%),linear-gradient(135deg,hsl(var(--brand-deep))/0.28,transparent_48%,hsl(var(--primary))/0.16)]" />
        <div className="container relative flex flex-col items-center justify-center py-24 text-center md:py-32">
          <h1 className="max-w-3xl font-heading text-4xl font-bold leading-tight tracking-tight md:text-6xl animate-fade-in">
            Share tech ideas{" "}
            <span className="bg-[linear-gradient(135deg,hsl(var(--brand-deep)),hsl(var(--primary))_52%,hsl(var(--brand-glow)))] bg-clip-text text-transparent">
              that matter
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground animate-fade-in">
            Weg Blog is a modern platform for developers, writers, and thinkers to publish, discover, and discuss technology.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 animate-fade-in">
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Get Started <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link to="/signin">
              <Button variant="outline" size="lg">Sign In</Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t border-border/70 bg-secondary/35 py-20">
        <div className="container">
          <h2 className="text-center font-heading text-3xl font-bold">Why D7 Blog?</h2>
          <p className="mt-3 text-center text-muted-foreground">Everything you need to share your knowledge with a clear visual identity.</p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-2xl border border-border/70 bg-card/90 p-6 shadow-card transition-all hover:-translate-y-1 hover:shadow-lg">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-accent">
                  <f.icon className="h-5 w-5 text-accent-foreground" />
                </div>
                <h3 className="font-heading text-base font-semibold">{f.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20">
        <div className="container">
          <h2 className="text-center font-heading text-3xl font-bold">How it works</h2>
          <div className="mt-12 grid gap-8 md:grid-cols-3">
            {howItWorks.map((item) => (
              <div key={item.step} className="text-center">
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[linear-gradient(135deg,hsl(var(--brand-deep)),hsl(var(--primary))_65%,hsl(var(--brand-glow)))] text-primary-foreground font-heading text-lg font-bold shadow-lg">
                  {item.step}
                </div>
                <h3 className="font-heading text-lg font-semibold">{item.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Posts */}
      {recentPosts.length > 0 && (
        <section className="border-t border-border/70 bg-secondary/35 py-20">
          <div className="container">
            <h2 className="text-center font-heading text-3xl font-bold">Recent Posts</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {recentPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        </section>
      )}

      <Footer />
    </div>
  );
};

export default Index;
