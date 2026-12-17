import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { PostCard } from "@/components/PostCard";
import { Button } from "@/components/ui/button";
import { useBlogs } from "@/lib/posts-api";
import { Share2, Code2, Hash, MessageCircle, ArrowRight } from "lucide-react";

const features = [
  {
    icon: Share2,
    title: "Share it anywhere",
    description: "Every post has its own link that shows a proper preview on Telegram, WhatsApp and X.",
  },
  {
    icon: Code2,
    title: "An editor made for code",
    description: "Markdown with headings, code blocks and pictures. Your draft saves while you type.",
  },
  {
    icon: Hash,
    title: "Follow what you care about",
    description: "Follow writers and topics like #react or #golang. Their new posts show up in your feed.",
  },
  {
    icon: MessageCircle,
    title: "Talk it through",
    description: "Readers like, comment and reply, so every post turns into a conversation.",
  },
];

const howItWorks = [
  {
    step: "01",
    title: "Create your account",
    description: "Pick a username. Your profile gets its own link, like /@abebe.",
  },
  {
    step: "02",
    title: "Write your first post",
    description: "Add a title, a cover picture and a few tags.",
  },
  {
    step: "03",
    title: "Get read and answered",
    description: "Your post appears in Explore and on its topic pages, and your followers see it in their feed.",
  },
];

const LANDING_FONTS =
  "https://fonts.googleapis.com/css2?family=Newsreader:ital,opsz,wght@0,6..72,200..800;1,6..72,200..800&family=Manrope:wght@200..800&display=swap";

/** Load the landing page's own fonts once, only when it's visited. */
const useLandingFonts = () => {
  useEffect(() => {
    if (document.querySelector(`link[href="${LANDING_FONTS}"]`)) return;
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = LANDING_FONTS;
    document.head.appendChild(link);
  }, []);
};

const Index = () => {
  useLandingFonts();
  const { data: posts = [] } = useBlogs();
  const recentPosts = posts.slice(0, 3);

  return (
    <div className="landing-classic flex min-h-screen flex-col">
      <LandingNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.24,transparent_42%),linear-gradient(135deg,hsl(var(--brand-deep))/0.08,transparent_45%,hsl(var(--primary))/0.08)] dark:bg-[radial-gradient(circle_at_top,hsl(var(--brand-glow))/0.3,transparent_38%),linear-gradient(135deg,hsl(var(--brand-deep))/0.28,transparent_48%,hsl(var(--primary))/0.16)]" />
        <div className="container relative flex flex-col items-center justify-center py-24 text-center md:py-32">
          <h1 className="max-w-4xl font-heading text-4xl font-bold leading-tight tracking-tight text-balance md:text-6xl animate-fade-in">
            Where Ethiopian coders{" "}
            <span className="whitespace-nowrap bg-[linear-gradient(135deg,hsl(var(--brand-deep)),hsl(var(--primary))_52%,hsl(var(--brand-glow)))] bg-clip-text text-transparent">
              talk tech
            </span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted-foreground animate-fade-in">
            Write about what you build. Read how others solved the same problems, and answer them in the comments.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4 animate-fade-in">
            <Link to="/signup">
              <Button size="lg" className="gap-2">
                Start writing <ArrowRight className="h-4 w-4" />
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
          <h2 className="text-center font-heading text-3xl font-bold">Why Weg?</h2>
          <p className="mt-3 text-center text-muted-foreground">A place to publish what you learn and hear back from people who build the same things.</p>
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
            <h2 className="text-center font-heading text-3xl font-bold">Fresh from the community</h2>
            <div className="mt-12 grid gap-6 md:grid-cols-3">
              {recentPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          </div>
        </section>
      )}

      <LandingFooter />
    </div>
  );
};

export default Index;
