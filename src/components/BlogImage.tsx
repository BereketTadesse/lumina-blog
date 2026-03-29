import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import { cn } from "@/lib/utils";

/** Drop bare filenames / relative paths – only accept absolute http(s) URLs */
const sanitizeImageUrl = (src?: string): string | undefined => {
  if (!src) return undefined;
  const trimmed = src.trim();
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
  onClick?: MouseEventHandler<HTMLImageElement | HTMLDivElement>;
}

export const BlogImage = ({
  src,
  alt,
  className,
  fallbackClassName,
  loading = "eager",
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
          "flex h-full w-full items-center justify-center bg-[radial-gradient(circle_at_top,_rgba(74,225,131,0.25),_transparent_45%),linear-gradient(135deg,_#1f2937,_#0f172a)] text-center text-sm font-medium text-white/70",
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
      src={sanitized}
      alt={alt}
      loading={loading}
      crossOrigin="anonymous"
      className={className}
      onClick={onClick}
      onError={() => setFailed(true)}
    />
  );
};
