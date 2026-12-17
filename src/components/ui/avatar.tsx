import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cn } from "@/lib/utils";
import { optimizedImageUrl } from "@/lib/images";

// Avatars display at 36-128px; 256px stays sharp on high-density screens.
const AVATAR_WIDTH = 256;

/** Drop bare filenames / relative paths – only accept absolute http(s) URLs */
const sanitizeImageUrl = (src?: string): string | undefined => {
  if (!src) return undefined;
  const trimmed = src.trim();
  if (trimmed.startsWith("//")) return `https:${trimmed}`;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) return trimmed;
  
  // If it's a relative path or a Cloudinary ID, try to prefix it
  if (trimmed.length > 0 && !trimmed.includes(" ")) {
    const CLOUDINARY_BASE = "https://res.cloudinary.com/dqehxoxxh/image/upload/";
    return `${CLOUDINARY_BASE}${trimmed.startsWith('/') ? trimmed.slice(1) : trimmed}`;
  }
  return undefined;
};

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn("relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full", className)}
    {...props}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  HTMLImageElement,
  React.ImgHTMLAttributes<HTMLImageElement>
>(({ className, onError, src, ...props }, ref) => {
  const sanitized = sanitizeImageUrl(typeof src === "string" ? src : undefined);
  const [failed, setFailed] = React.useState(false);

  React.useEffect(() => {
    setFailed(false);
  }, [sanitized]);

  if (!sanitized || failed) {
    return null;
  }

  return (
    <img
      ref={ref}
      src={optimizedImageUrl(sanitized, AVATAR_WIDTH)}
      loading="lazy"
      decoding="async"
      crossOrigin="anonymous"
      className={cn("aspect-square h-full w-full", className)}
      onError={(event) => {
        setFailed(true);
        onError?.(event);
      }}
      {...props}
    />
  );
});
AvatarImage.displayName = "AvatarImage";

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn("flex h-full w-full items-center justify-center rounded-full bg-muted", className)}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

export { Avatar, AvatarImage, AvatarFallback };
