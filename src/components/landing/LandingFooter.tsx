/** The landing page's own footer (its original design). */
export const LandingFooter = () => (
  <footer className="border-t border-border/70 bg-secondary/60 py-12">
    <div className="container">
      <div className="flex flex-col items-center gap-4 text-center">
        <img src="/logo-white.jpg" alt="Weg Blog" className="h-16 w-auto rounded-lg object-contain shadow-sm dark:hidden" />
        <img src="/logo-dark.jpg" alt="Weg Blog" className="hidden h-16 w-auto rounded-lg object-contain shadow-sm dark:block" />
        <p className="max-w-md text-sm text-muted-foreground">
          Where Ethiopian coders talk tech: write about what you build, read what others learned, and answer each other.
        </p>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Weg Blog. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
);
