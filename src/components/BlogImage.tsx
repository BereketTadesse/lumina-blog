import { useEffect, useMemo, useState, type MouseEventHandler } from "react";
import { cn } from "@/lib/utils";

const failedImageSources = new Set<string>();

const optimizeCloudinaryUrl = (src?: string) => {
  if (!src || !src.includes("res.cloudinary.com") || !src.includes("/upload/")) {
    return src;
  }

  if (/\/upload\/[^/]*_/.test(src)) {
    return src;
  }

  return src.replace("/upload/", "/upload/f_auto,q_auto/");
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
  const optimizedSrc = useMemo(() => optimizeCloudinaryUrl(src), [src]);
  const [currentSrc, setCurrentSrc] = useState<string | undefined>(() =>
    optimizedSrc && !failedImageSources.has(optimizedSrc) ? optimizedSrc : undefined
  );

  useEffect(() => {
    setCurrentSrc(
      optimizedSrc && !failedImageSources.has(optimizedSrc) ? optimizedSrc : undefined
    );
  }, [optimizedSrc]);

  if (!currentSrc) {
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
      src={currentSrc}
      alt={alt}
      loading={loading}
      className={className}
      onClick={onClick}
      onError={() => {
        failedImageSources.add(currentSrc);
        setCurrentSrc(undefined);
      }}
    />
  );
};
