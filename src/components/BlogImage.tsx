import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import { cn } from "@/lib/utils";

/** Drop bare filenames / relative paths – only accept absolute http(s) URLs */
const sanitizeImageUrl = (src?: string): string | undefined => {
  if (!src) return undefined;
  const trimmed = src.trim();
  return trimmed.startsWith("http://") || trimmed.startsWith("https://") ? trimmed : undefined;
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
  loading = "lazy",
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
      className={className}
      onClick={onClick}
      onError={() => setFailed(true)}
    />
  );
};
