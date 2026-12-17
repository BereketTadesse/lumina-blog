import { type ClipboardEvent, type KeyboardEvent, useId, useMemo, useRef, useState } from "react";
import { Hash, X } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useDebounce } from "@/hooks/use-debounce";
import { MAX_TAG_LENGTH, MAX_TAGS_PER_POST, normalizeTag, usePopularTags } from "@/lib/tags-api";

interface Props {
  value: string[];
  onChange: (tags: string[]) => void;
  variant?: "page" | "default";
  id?: string;
  className?: string;
}

/** Up to 5 topic tags, normalised like the backend, with autocomplete from popular tags. */
export const TagInput = ({ value, onChange, variant = "default", id, className }: Props) => {
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listId = useId();
  const isPage = variant === "page";
  const full = value.length >= MAX_TAGS_PER_POST;

  const query = normalizeTag(text);
  const debounced = useDebounce(query, 200);
  const { data: popular = [] } = usePopularTags("all", 6, debounced);

  const suggestions = useMemo(() => {
    if (!query) return [];
    const fromServer = popular.filter((p) => !value.includes(p.tag) && p.tag.startsWith(query));
    const exact = fromServer.some((p) => p.tag === query);
    // Offer the typed tag first when it's new.
    return [
      ...(!exact && !value.includes(query) ? [{ tag: query.slice(0, MAX_TAG_LENGTH), postCount: -1 }] : []),
      ...fromServer,
    ].slice(0, 6);
  }, [popular, query, value]);

  const add = (raws: string[]) => {
    const next = [...value];
    let rejected = false;
    for (const raw of raws) {
      if (!raw.trim()) continue;
      const tag = normalizeTag(raw).slice(0, MAX_TAG_LENGTH).replace(/-$/, "");
      if (!tag) {
        rejected = true;
        continue;
      }
      if (next.includes(tag)) continue;
      if (next.length >= MAX_TAGS_PER_POST) {
        toast.info(`A post can have at most ${MAX_TAGS_PER_POST} tags.`);
        break;
      }
      next.push(tag);
    }
    if (rejected) toast.info("Tags can use English letters, numbers and dashes only.");
    if (next.length !== value.length) onChange(next);
    setText("");
    setHighlight(0);
  };

  const remove = (tag: string) => {
    onChange(value.filter((t) => t !== tag));
    inputRef.current?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    const open = focused && suggestions.length > 0;
    if (e.key === "ArrowDown" && open) {
      e.preventDefault();
      setHighlight((h) => (h + 1) % suggestions.length);
    } else if (e.key === "ArrowUp" && open) {
      e.preventDefault();
      setHighlight((h) => (h - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === "Enter" || e.key === "," || (e.key === "Tab" && text.trim())) {
      if (!text.trim()) {
        if (e.key === "Enter") e.preventDefault(); // don't submit the form
        return;
      }
      e.preventDefault();
      add([open ? suggestions[highlight]?.tag ?? text : text]);
    } else if (e.key === "Backspace" && !text && value.length) {
      onChange(value.slice(0, -1));
    } else if (e.key === "Escape" && text) {
      e.stopPropagation(); // keep the dialog open
      setText("");
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData("text/plain");
    if (/[,\n]/.test(pasted)) {
      e.preventDefault();
      add(pasted.split(/[,\n]/));
    }
  };

  return (
    <div className={cn("relative", className)}>
      <div
        onClick={() => inputRef.current?.focus()}
        className={cn(
          "flex min-h-10 flex-wrap items-center gap-1.5 cursor-text",
          isPage
            ? "rounded-2xl px-0 py-1"
            : "rounded-md border border-input bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring",
        )}
      >
        <Hash className={cn("h-4 w-4 shrink-0", isPage ? "text-slate-400 dark:text-[#8c93ab]" : "text-muted-foreground")} />
        {value.map((tag) => (
          <span
            key={tag}
            className={cn(
              "inline-flex items-center gap-1 rounded-full py-0.5 pl-2.5 pr-1 text-xs font-medium",
              isPage
                ? "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
                : "bg-accent text-accent-foreground",
            )}
          >
            {tag}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                remove(tag);
              }}
              aria-label={`Remove tag ${tag}`}
              className="rounded-full p-0.5 hover:bg-black/10 dark:hover:bg-white/10"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        <input
          id={id}
          ref={inputRef}
          value={text}
          disabled={full}
          onChange={(e) => {
            setText(e.target.value);
            setHighlight(0);
          }}
          onKeyDown={onKeyDown}
          onPaste={onPaste}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            setFocused(false);
            if (text.trim()) add([text]);
          }}
          placeholder={full ? `${MAX_TAGS_PER_POST} tags max` : value.length ? "Add another" : "Add up to 5 tags, e.g. react, design"}
          role="combobox"
          aria-expanded={focused && suggestions.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="Tags"
          className={cn(
            "min-w-[8rem] flex-1 bg-transparent py-1 text-sm outline-none disabled:cursor-not-allowed",
            isPage
              ? "text-slate-700 placeholder:text-slate-400 dark:text-[#c5cadb] dark:placeholder:text-[#4e5670]"
              : "placeholder:text-muted-foreground",
          )}
        />
      </div>

      {focused && suggestions.length > 0 && (
        <ul
          id={listId}
          role="listbox"
          className="absolute left-0 top-full z-[60] mt-1 w-64 overflow-hidden rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
        >
          {suggestions.map((s, i) => (
            <li
              key={s.tag}
              role="option"
              aria-selected={i === highlight}
              // mousedown, not click: runs before the input's blur.
              onMouseDown={(e) => {
                e.preventDefault();
                add([s.tag]);
              }}
              onMouseEnter={() => setHighlight(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between rounded-lg px-3 py-1.5 text-sm",
                i === highlight && "bg-accent text-accent-foreground",
              )}
            >
              <span>#{s.tag}</span>
              <span className="text-xs text-muted-foreground">
                {s.postCount < 0 ? "new tag" : `${s.postCount} ${s.postCount === 1 ? "post" : "posts"}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
