import { useSyncExternalStore } from "react";
import { Loader2 } from "lucide-react";
import { slowRequestStore } from "@/lib/api/client";

/**
 * The backend sleeps after 15 idle minutes and takes up to a minute to wake.
 * While any request has been waiting more than 5 seconds, say so instead of
 * leaving people looking at a spinner that seems stuck.
 */
export const ServerWakeNotice = () => {
  const slow = useSyncExternalStore(slowRequestStore.subscribe, slowRequestStore.getSnapshot);
  if (!slow) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-4 z-[100] mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-2.5 rounded-full border border-border bg-card px-4 py-2.5 text-sm text-foreground shadow-lg"
    >
      <Loader2 className="h-4 w-4 shrink-0 animate-spin text-primary" aria-hidden="true" />
      Waking up the server, this can take up to a minute…
    </div>
  );
};
