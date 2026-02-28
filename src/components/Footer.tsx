import { PenLine } from "lucide-react";

export const Footer = () => (
  <footer className="border-t bg-secondary/50 py-12">
    <div className="container">
      <div className="flex flex-col items-center gap-4 text-center">
        <div className="flex items-center gap-2">
          <PenLine className="h-4 w-4 text-primary" />
          <span className="font-heading text-lg font-semibold">Weg Blog</span>
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          A modern platform for sharing tech ideas that matter. Built for developers, writers, and thinkers.
        </p>
        <p className="text-xs text-muted-foreground">
          © {new Date().getFullYear()} Weg Blog. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
);
