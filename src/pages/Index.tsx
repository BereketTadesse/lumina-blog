import { Link } from "react-router-dom";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { storage } from "@/lib/storage";
import { PenLine, Zap, Users, BookOpen, ArrowRight } from "lucide-react";

const features = [
  {
    icon: PenLine,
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
  const recentPosts = storage.getPosts().slice(0, 3);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Hero */}
      <section className="container flex flex-col items-center justify-center py-24 text-center md:py-32">
        <div className="inline-flex items-center gap-2 rounded-full border bg-secondary px-4 py-1.5 text-xs font-medium text-muted-foreground mb-6 animate-fade-in">
          <Zap className="h-3 w-3 text-primary" />
          A new way to share tech ideas
        </div>
        <h1 className="max-w-3xl font-heading text-4xl font-bold leading-tight tracking-tight md:text-6xl animate-fade-in">
          Share tech ideas{" "}
          <span className="text-primary">that matter</span>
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
      </section>

      {/* Features */}
      <section className="border-t bg-secondary/30 py-20">
        <div className="container">
          <h2 className="text-center font-heading text-3xl font-bold">Why Weg Blog?</h2>
          <p className="mt-3 text-center text-muted-foreground">Everything you need to share your knowledge.</p>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <div key={f.title} className="rounded-lg border bg-card p-6 shadow-card transition-shadow hover:shadow-md">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-accent">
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
                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground font-heading text-lg font-bold">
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
        <section className="border-t bg-secondary/30 py-20">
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
