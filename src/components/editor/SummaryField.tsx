import { cn } from "@/lib/utils";

export const MAX_SUMMARY_LENGTH = 200;

interface Props {
  value: string;
  onChange: (value: string) => void;
  variant?: "page" | "default";
  id?: string;
  className?: string;
}

/** Optional summary for link previews and RSS. Left empty, the backend uses the post's opening lines. */
export const SummaryField = ({ value, onChange, variant = "default", id = "post-summary", className }: Props) => {
  const isPage = variant === "page";
  const left = MAX_SUMMARY_LENGTH - value.length;

  return (
    <div className={className}>
      <div className="flex items-baseline justify-between gap-3">
        <label
          htmlFor={id}
          className={cn(
            "text-xs font-medium",
            isPage ? "tracking-[0.12em] text-slate-400 dark:text-[#8c93ab]" : "text-sm",
          )}
        >
          Summary <span className="font-normal opacity-70">(optional, shown when the post is shared)</span>
        </label>
        <span
          className={cn("text-xs tabular-nums", left < 20 ? "text-amber-600 dark:text-amber-400" : "text-muted-foreground")}
          aria-live="polite"
        >
          {left}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        // Line breaks don't show in previews; keep it one paragraph.
        onChange={(e) => onChange(e.target.value.replace(/\s*\n+\s*/g, " ").slice(0, MAX_SUMMARY_LENGTH))}
        maxLength={MAX_SUMMARY_LENGTH}
        rows={2}
        placeholder="One or two sentences that make people want to read it. Leave empty to use the opening lines."
        className={cn(
          "mt-1.5 block w-full resize-none text-sm leading-6 outline-none",
          isPage
            ? "rounded-xl border border-slate-200 bg-white/60 px-3 py-2 text-slate-700 placeholder:text-slate-400 focus:border-emerald-500/50 dark:border-white/10 dark:bg-white/[0.03] dark:text-[#c5cadb] dark:placeholder:text-[#4e5670]"
            : "rounded-md border border-input bg-background px-3 py-2 placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring",
        )}
      />
    </div>
  );
};
