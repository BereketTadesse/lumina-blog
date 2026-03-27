import * as React from "react";
import * as AvatarPrimitive from "@radix-ui/react-avatar";

import { cn } from "@/lib/utils";

const failedImageSources = new Set<string>();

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
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, onError, src, ...props }, ref) => {
  const normalizedSrc = typeof src === "string" ? src : undefined;
  const [currentSrc, setCurrentSrc] = React.useState<string | undefined>(() =>
    normalizedSrc && !failedImageSources.has(normalizedSrc) ? normalizedSrc : undefined
  );

  React.useEffect(() => {
    setCurrentSrc(
      normalizedSrc && !failedImageSources.has(normalizedSrc) ? normalizedSrc : undefined
    );
  }, [normalizedSrc]);

  if (!currentSrc) {
    return null;
  }

  return (
    <AvatarPrimitive.Image
      ref={ref}
      src={currentSrc}
      className={cn("aspect-square h-full w-full", className)}
      onError={(event) => {
        if (normalizedSrc) {
          failedImageSources.add(normalizedSrc);
        }

        setCurrentSrc(undefined);
        onError?.(event);
      }}
      {...props}
    />
  );
});
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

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
