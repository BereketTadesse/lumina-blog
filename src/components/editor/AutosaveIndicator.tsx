import { cn } from "@/lib/utils";
import type { AutosaveStatus } from "@/hooks/use-draft-autosave";

interface Props {
  status: AutosaveStatus;
  savedAt: Date | null;
  className?: string;
}

export const AutosaveIndicator = ({ status, savedAt, className }: Props) => {
  if (status === "idle" && !savedAt) return null;

  const label =
    status === "pending"
      ? "Saving..."
      : status === "error"
        ? "Couldn't save locally"
        : `Draft saved ${savedAt?.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) ?? ""}`;

  return (
    <div className={cn("flex items-center gap-2", className)} role="status" aria-live="polite">
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          status === "pending" && "animate-pulse bg-amber-400",
          status === "error" && "bg-destructive",
          (status === "saved" || status === "idle") && "bg-emerald-500 shadow-sm shadow-emerald-500/50",
        )}
      />
      <span className="text-xs tracking-[0.12em] text-slate-400 dark:text-[#8c93ab]">{label}</span>
    </div>
  );
};
