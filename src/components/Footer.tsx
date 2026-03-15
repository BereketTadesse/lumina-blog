export const Footer = () => (
  <footer className="border-t border-border/70 bg-secondary/60 py-12">
    <div className="container">
      <div className="flex flex-col items-center gap-4 text-center">
        <img
          src="/logo-white.jpg"
          alt="D7 Blog logo"
          className="h-16 w-auto rounded-lg object-contain shadow-sm dark:hidden"
        />
        <img
          src="/logo-dark.jpg"
          alt="D7 Blog logo"
          className="hidden h-16 w-auto rounded-lg object-contain shadow-sm dark:block"
        />
        <p className="max-w-md text-sm text-muted-foreground">
          Where Ethiopian coders talk tech, publish ideas, and build community together.
        </p>
        <p className="text-xs text-muted-foreground">
          (c) {new Date().getFullYear()} D7 Blog. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
);
