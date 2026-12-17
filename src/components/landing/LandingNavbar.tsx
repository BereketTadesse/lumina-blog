import { useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

/** The landing page's own navbar (its original design). The landing page is only shown to visitors. */
export const LandingNavbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const close = () => setMobileOpen(false);

  const links = (
    <>
      <Button asChild variant="ghost" size="sm" className="w-fit">
        <Link to="/signin" onClick={close}>Sign In</Link>
      </Button>
      <Button asChild size="sm" className="w-fit">
        <Link to="/signup" onClick={close}>Sign Up</Link>
      </Button>
    </>
  );

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="container flex h-16 items-center justify-between">
        <Link to="/" className="flex items-center gap-3" onClick={close}>
          <img src="/logo-white.jpg" alt="Weg Blog" className="h-10 w-auto rounded-md object-contain shadow-sm dark:hidden" />
          <img src="/logo-dark.jpg" alt="Weg Blog" className="hidden h-10 w-auto rounded-md object-contain shadow-sm dark:block" />
        </Link>

        <div className="hidden items-center gap-4 md:flex">
          <nav className="flex items-center gap-6">{links}</nav>
          <ThemeToggle />
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeToggle />
          <button
            className="text-foreground"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="animate-fade-in flex flex-col gap-4 border-t border-border/70 bg-background/95 px-6 py-4 md:hidden">
          {links}
        </nav>
      )}
    </header>
  );
};
