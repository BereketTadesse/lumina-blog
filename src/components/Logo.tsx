import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  /** Show the "Weg" wordmark next to the bubble. */
  withWordmark?: boolean;
  size?: "sm" | "md" | "lg";
}

const bubbleSizes = {
  sm: "h-8 w-9 text-[0.95rem]",
  md: "h-10 w-11 text-lg",
  lg: "h-14 w-16 text-2xl",
};

const wordSizes = {
  sm: "text-lg",
  md: "text-xl",
  lg: "text-3xl",
};

/** The Weg mark: the ወግ speech bubble from the brand logo, drawn in CSS so it stays sharp. */
export const Logo = ({ className, withWordmark = true, size = "md" }: LogoProps) => (
  <span className={cn("inline-flex items-center gap-2.5", className)}>
    <span
      aria-hidden="true"
      className={cn(
        "relative inline-flex items-center justify-center rounded-[45%_45%_45%_45%/50%_50%_42%_42%] rounded-br-[18%] bg-[linear-gradient(135deg,#1b2140_0%,#145a5a_55%,#3a9a52_100%)] font-bold leading-none text-white shadow-sm",
        bubbleSizes[size],
      )}
      style={{ fontFamily: "'Noto Serif Ethiopic', serif" }}
    >
      ወግ
    </span>
    {withWordmark && (
      <span className={cn("font-heading font-bold tracking-tight text-foreground", wordSizes[size])}>
        Weg
      </span>
    )}
    <span className="sr-only">Weg Blog</span>
  </span>
);
