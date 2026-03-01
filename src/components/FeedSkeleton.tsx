import { Skeleton } from "@/components/ui/skeleton";

export const FeedSkeleton = () => (
  <div className="snap-start h-screen w-full relative flex items-end bg-muted">
    <div className="absolute inset-0">
      <Skeleton className="h-full w-full rounded-none" />
    </div>
    <div className="relative z-10 w-full px-5 pb-10 sm:px-10 sm:pb-16 max-w-3xl space-y-4">
      <div className="flex gap-2">
        <Skeleton className="h-5 w-16 rounded-full" />
        <Skeleton className="h-5 w-20 rounded-full" />
      </div>
      <Skeleton className="h-10 w-3/4" />
      <Skeleton className="h-5 w-full max-w-md" />
      <div className="flex items-center gap-3">
        <Skeleton className="h-10 w-10 rounded-full" />
        <div className="space-y-1">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-3 w-16" />
        </div>
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-32 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
        <Skeleton className="h-10 w-10 rounded-full" />
      </div>
    </div>
  </div>
);
