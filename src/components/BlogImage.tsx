import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import { cn } from "@/lib/utils";
import { optimizedImageSrcSet, optimizedImageUrl } from "@/lib/images";

const SRCSET_WIDTHS = [400, 800, 1200];
// Cover images are full width on phones and at most ~800px wide in the layouts.
const DEFAULT_SIZES = "(max-width: 768px) 100vw, 800px";

/** Drop bare filenames / relative paths – only accept absolute http(s) URLs */
const sanitizeImageUrl = (src?: string): string | undefined => {
  if (!src) return undefined;
  const trimmed = src.trim();
  // The backend's old default cover; that service is gone, so show our own placeholder.
  if (trimmed.toLowerCase().includes("via.placeholder.com")) return undefined;
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  // If it's a relative path or just an ID, prefix with Cloudinary base
  if (trimmed.match(/\.(png|jpg|jpeg|webp|gif|svg)$|v\d+/i)) {
    const CLOUDINARY_BASE = "https://res.cloudinary.com/dqehxoxxh/image/upload/";
    return `${CLOUDINARY_BASE}${trimmed.startsWith('/') ? trimmed.slice(1) : trimmed}`;
  }
  return undefined;
};

interface BlogImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackClassName?: string;
  loading?: "eager" | "lazy";
  /** The page's main above-the-fold image: load it immediately and first. */
  priority?: boolean;
  /** Displayed width hint for picking a srcset entry. */
  sizes?: string;
  onClick?: MouseEventHandler<HTMLImageElement | HTMLDivElement>;
}

export const BlogImage = ({
  src,
  alt,
  className,
  fallbackClassName,
  loading = "eager",
  priority = false,
  sizes = DEFAULT_SIZES,
  onClick,
}: BlogImageProps) => {
  const sanitized = useMemo(() => sanitizeImageUrl(src), [src]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [sanitized]);

  if (!sanitized || failed) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(92,199,159,0.25),_transparent_45%),linear-gradient(135deg,_#1c2142,_#121630)] text-center text-sm font-medium text-white/70",
          fallbackClassName ?? className
        )}
        onClick={onClick}
      >
        <span className="px-4">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={optimizedImageUrl(sanitized, 1200)}
      srcSet={optimizedImageSrcSet(sanitized, SRCSET_WIDTHS)}
      sizes={sizes}
      alt={alt}
      loading={priority ? "eager" : loading}
      // React 18 has no fetchPriority prop; the lowercase attribute passes straight to the DOM.
      {...(priority ? { fetchpriority: "high" } : {})}
      decoding="async"
      crossOrigin="anonymous"
      className={className}
      onClick={onClick}
      onError={() => setFailed(true)}
    />
  );
};
