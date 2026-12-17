import { type ClipboardEvent, type DragEvent, type KeyboardEvent, type ReactNode, useLayoutEffect, useRef, useState } from "react";
import {
  Bold,
  Code2,
  Columns2,
  Eye,
  Heading2,
  Heading3,
  HelpCircle,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListOrdered,
  PenLine,
  Quote,
  SquareCode,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { MarkdownContent } from "@/components/MarkdownContent";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  type Edit,
  type Selection,
  continueBlock,
  insertCodeBlock,
  insertImage,
  insertLink,
  looksLikeUrl,
  toggleLinePrefix,
  toggleWrap,
} from "./markdown-commands";

export type EditorMode = "write" | "preview" | "split";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** "page": the full-screen composer, toolbar floats at the bottom. "compact": a boxed field for dialogs. */
  variant?: "page" | "compact";
  allowSplit?: boolean;
  onModeChange?: (mode: EditorMode) => void;
  className?: string;
  textareaClassName?: string;
  id?: string;
  /** Uploads an image and resolves to its URL. Enables the upload button, paste and drag-and-drop. */
  onUploadImage?: (file: File) => Promise<{ url: string }>;
}

const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

const altFromFileName = (name: string) =>
  name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").replace(/[[\]()]/g, "").trim() || "Image";

const IMAGE_URL = /^https?:\/\/\S+\.(?:png|jpe?g|gif|webp|avif|svg)(?:\?\S*)?$/i;
const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? "⌘" : "Ctrl";

export const MarkdownEditor = ({
  value,
  onChange,
  placeholder = "Tell your story...",
  variant = "compact",
  allowSplit = false,
  onModeChange,
  className,
  textareaClassName,
  id,
  onUploadImage,
}: Props) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const [mode, setModeState] = useState<EditorMode>("write");
  const [uploading, setUploading] = useState(0);
  const [dragging, setDragging] = useState(false);
  const isPage = variant === "page";

  const setMode = (next: EditorMode) => {
    setModeState(next);
    onModeChange?.(next);
    if (next !== "preview") requestAnimationFrame(() => ref.current?.focus());
  };

  // Grow with the text instead of scrolling inside a box.
  useLayoutEffect(() => {
    const ta = ref.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${ta.scrollHeight}px`;
  }, [value, mode]);

  const selection = (): Selection | null => {
    const ta = ref.current;
    return ta ? { value: ta.value, start: ta.selectionStart, end: ta.selectionEnd } : null;
  };

  /** Apply an edit through the browser's editing stack so Ctrl+Z still works. */
  const apply = (edit: Edit) => {
    const ta = ref.current;
    if (!ta) return;
    ta.focus();
    ta.setSelectionRange(edit.from, edit.to);

    const native =
      edit.insert === ""
        ? edit.from === edit.to || document.execCommand("delete")
        : document.execCommand("insertText", false, edit.insert);

    if (native) {
      ta.setSelectionRange(edit.selStart, edit.selEnd);
      return;
    }

    // Fallback for browsers without execCommand on textareas.
    onChange(ta.value.slice(0, edit.from) + edit.insert + ta.value.slice(edit.to));
    requestAnimationFrame(() => ref.current?.setSelectionRange(edit.selStart, edit.selEnd));
  };

  const run = (make: (s: Selection) => Edit) => {
    if (mode === "preview") setMode("write");
    requestAnimationFrame(() => {
      const s = selection();
      if (s) apply(make(s));
    });
  };

  /**
   * Insert a placeholder at the caret, upload, then swap in the real URL.
   * The writer can keep typing meanwhile; the placeholder is found by its token.
   */
  const uploadImages = (files: File[]) => {
    if (!onUploadImage) return;
    for (const file of files) {
      if (!UPLOAD_TYPES.includes(file.type)) {
        toast.error(`${file.name}: use a JPG, PNG, WebP or GIF image.`);
        continue;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        toast.error(`${file.name} is larger than 5 MB.`);
        continue;
      }

      const token = `uploading:${crypto.randomUUID()}`;
      const s = selection();
      if (!s) continue;
      const placeholder = insertImage({ ...s, start: s.end }, token);
      const label = `Uploading ${altFromFileName(file.name)}…`;
      const edit = { ...placeholder, insert: placeholder.insert.replace(/!\[[^\]]*\]/, `![${label}]`) };
      apply({ ...edit, selStart: edit.from + edit.insert.length, selEnd: edit.from + edit.insert.length });

      const marker = `![${label}](${token})`;
      const swap = (replacement: string) => {
        const current = valueRef.current;
        const at = current.indexOf(marker);
        if (at === -1) return; // the writer deleted the placeholder
        const next = current.slice(0, at) + replacement + current.slice(at + marker.length);
        const ta = ref.current;
        const caret = ta?.selectionStart ?? 0;
        onChange(next);
        if (ta && document.activeElement === ta) {
          const shift = caret > at ? replacement.length - marker.length : 0;
          requestAnimationFrame(() => ta.setSelectionRange(caret + shift, caret + shift));
        }
      };

      setUploading((n) => n + 1);
      onUploadImage(file)
        .then(({ url }) => swap(`![${altFromFileName(file.name)}](${url})`))
        .catch((error: unknown) => {
          swap("");
          toast.error(error instanceof Error ? error.message : `Couldn't upload ${file.name}.`);
        })
        .finally(() => setUploading((n) => n - 1));
    }
  };

  const imageFiles = (list: FileList | null | undefined) =>
    Array.from(list ?? []).filter((f) => f.type.startsWith("image/"));

  const onDrop = (e: DragEvent<HTMLTextAreaElement>) => {
    setDragging(false);
    const files = imageFiles(e.dataTransfer.files);
    if (!files.length || !onUploadImage) return;
    e.preventDefault();
    // Put the caret where the files were dropped (best effort).
    ref.current?.focus();
    uploadImages(files);
  };

  const actions = {
    h2: () => run((s) => toggleLinePrefix(s, "h2")),
    h3: () => run((s) => toggleLinePrefix(s, "h3")),
    bold: () => run((s) => toggleWrap(s, "**", "bold text")),
    italic: () => run((s) => toggleWrap(s, "_", "italic text")),
    quote: () => run((s) => toggleLinePrefix(s, "quote")),
    ul: () => run((s) => toggleLinePrefix(s, "ul")),
    ol: () => run((s) => toggleLinePrefix(s, "ol")),
    link: () => run((s) => insertLink(s)),
    image: () => run((s) => insertImage(s)),
    code: () => run((s) => toggleWrap(s, "`", "code")),
    codeBlock: () => run((s) => insertCodeBlock(s)),
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    const s = selection();
    if (!s) return;

    if (e.key === "Enter" && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.nativeEvent.isComposing) {
      const edit = continueBlock(s);
      if (edit) {
        e.preventDefault();
        apply(edit);
      }
      return;
    }

    if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    const shortcut: Record<string, () => Edit> = {
      b: () => toggleWrap(s, "**", "bold text"),
      i: () => toggleWrap(s, "_", "italic text"),
      k: () => insertLink(s),
      e: () => toggleWrap(s, "`", "code"),
    };
    if (!e.shiftKey && shortcut[key]) {
      e.preventDefault();
      apply(shortcut[key]());
    }
  };

  const onPaste = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    const s = selection();
    if (!s) return;

    const pastedImages = imageFiles(e.clipboardData.files);
    if (pastedImages.length) {
      e.preventDefault();
      if (onUploadImage) uploadImages(pastedImages);
      else toast.info("Paste an image link instead (for example from Imgur or Unsplash).");
      return;
    }

    const text = e.clipboardData.getData("text/plain").trim();
    if (!looksLikeUrl(text)) return;

    if (s.start !== s.end) {
      // URL pasted over selected text -> make it a link.
      e.preventDefault();
      const edit = insertLink(s, text);
      apply({ ...edit, selStart: edit.from + edit.insert.length, selEnd: edit.from + edit.insert.length });
    } else if (IMAGE_URL.test(text)) {
      // Bare image URL -> embed it.
      e.preventDefault();
      const edit = insertImage(s, text);
      apply({ ...edit, selStart: edit.from + edit.insert.length, selEnd: edit.from + edit.insert.length });
    }
  };

  const toolbar = (
    <div
      role="toolbar"
      aria-label="Formatting"
      className={cn(
        "flex items-center gap-0.5 overflow-x-auto",
        isPage
          ? "no-scrollbar max-w-[calc(100vw-2rem)] rounded-2xl border border-slate-200 bg-white/90 p-1.5 shadow-2xl shadow-slate-300/40 backdrop-blur-2xl dark:border-white/5 dark:bg-slate-950/80 dark:shadow-black/50"
          : "rounded-t-md border-b border-input bg-muted/40 px-1.5 py-1",
      )}
    >
      <ToolGroup>
        <Tool label="Heading" onClick={actions.h2} icon={<Heading2 className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label="Subheading" onClick={actions.h3} icon={<Heading3 className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label={`Bold (${MOD}+B)`} onClick={actions.bold} icon={<Bold className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label={`Italic (${MOD}+I)`} onClick={actions.italic} icon={<Italic className="h-4 w-4" />} disabled={mode === "preview"} />
      </ToolGroup>
      <ToolGroup>
        <Tool label="Quote" onClick={actions.quote} icon={<Quote className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label="Bulleted list" onClick={actions.ul} icon={<List className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label="Numbered list" onClick={actions.ol} icon={<ListOrdered className="h-4 w-4" />} disabled={mode === "preview"} />
      </ToolGroup>
      <ToolGroup>
        <Tool label={`Link (${MOD}+K)`} onClick={actions.link} icon={<Link2 className="h-4 w-4" />} disabled={mode === "preview"} />
        {onUploadImage ? (
          <ImageMenu
            disabled={mode === "preview"}
            uploading={uploading > 0}
            onUpload={() => fileRef.current?.click()}
            onLink={actions.image}
          />
        ) : (
          <Tool label="Image from link" onClick={actions.image} icon={<ImagePlus className="h-4 w-4" />} disabled={mode === "preview"} />
        )}
        <Tool label={`Inline code (${MOD}+E)`} onClick={actions.code} icon={<Code2 className="h-4 w-4" />} disabled={mode === "preview"} />
        <Tool label="Code block" onClick={actions.codeBlock} icon={<SquareCode className="h-4 w-4" />} disabled={mode === "preview"} />
      </ToolGroup>
      <div className="ml-auto flex shrink-0 items-center gap-0.5 pl-1">
        <ModeButton active={mode === "write"} onClick={() => setMode("write")} icon={<PenLine className="h-3.5 w-3.5" />} label="Write" />
        {allowSplit && (
          <ModeButton
            active={mode === "split"}
            onClick={() => setMode("split")}
            icon={<Columns2 className="h-3.5 w-3.5" />}
            label="Split"
            className="hidden lg:inline-flex"
          />
        )}
        <ModeButton active={mode === "preview"} onClick={() => setMode("preview")} icon={<Eye className="h-3.5 w-3.5" />} label="Preview" />
        <CheatSheet />
      </div>
    </div>
  );

  const showEditor = mode !== "preview";
  const showPreview = mode !== "write";

  return (
    <div className={cn(!isPage && "rounded-md border border-input bg-background focus-within:ring-2 focus-within:ring-ring", className)}>
      {isPage ? (
        <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 sm:bottom-8">
          <div className="pointer-events-auto">{toolbar}</div>
        </div>
      ) : (
        toolbar
      )}

      {onUploadImage && (
        <input
          ref={fileRef}
          type="file"
          accept={UPLOAD_TYPES.join(",")}
          multiple
          hidden
          onChange={(e) => {
            const files = imageFiles(e.target.files);
            e.target.value = "";
            requestAnimationFrame(() => uploadImages(files));
          }}
        />
      )}

      <div className={cn(mode === "split" && "grid gap-8 lg:grid-cols-2", !isPage && "p-3")}>
        {showEditor && (
          <textarea
            id={id}
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            onDragOver={(e) => {
              if (onUploadImage && Array.from(e.dataTransfer.types).includes("Files")) {
                e.preventDefault();
                setDragging(true);
              }
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            placeholder={placeholder}
            spellCheck
            className={cn(
              "block w-full resize-none overflow-hidden border-none bg-transparent shadow-none outline-none placeholder:text-muted-foreground/60 focus-visible:ring-0",
              dragging && "rounded-xl bg-emerald-500/5 outline-dashed outline-2 outline-offset-4 outline-emerald-500/50",
              isPage
                ? "min-h-[500px] text-xl leading-relaxed text-slate-700 placeholder:text-slate-300 dark:text-[#c5cadb] dark:placeholder:text-[#343b64]"
                : "min-h-[220px] text-sm leading-6",
              textareaClassName,
            )}
          />
        )}

        {showPreview && (
          <div
            className={cn(
              isPage ? "min-h-[500px]" : "min-h-[220px]",
              mode === "split" && "border-t border-border pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0",
            )}
          >
            {value.trim() ? (
              <MarkdownContent content={value} className={isPage ? undefined : "text-sm"} />
            ) : (
              <p className="text-sm italic text-muted-foreground">Nothing to preview yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

function ToolGroup({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 items-center gap-0.5 border-r border-border/60 pr-1 mr-1 last:border-none dark:border-white/10">{children}</div>;
}

function Tool({ label, icon, onClick, disabled }: { label: string; icon: ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      disabled={disabled}
      // Keep focus (and the selection) in the textarea.
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-emerald-600 active:scale-95 disabled:pointer-events-none disabled:opacity-35 dark:text-[#c5cadb] dark:hover:bg-white/10 dark:hover:text-emerald-400"
    >
      {icon}
    </button>
  );
}

function ImageMenu({
  disabled,
  uploading,
  onUpload,
  onLink,
}: {
  disabled?: boolean;
  uploading: boolean;
  onUpload: () => void;
  onLink: () => void;
}) {
  const [open, setOpen] = useState(false);
  const item =
    "flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm hover:bg-accent hover:text-accent-foreground";
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          title={uploading ? "Uploading image…" : "Image"}
          aria-label="Image"
          disabled={disabled}
          onMouseDown={(e) => e.preventDefault()}
          className={cn(
            "relative flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-emerald-600 disabled:pointer-events-none disabled:opacity-35 dark:text-[#c5cadb] dark:hover:bg-white/10 dark:hover:text-emerald-400",
            uploading && "text-emerald-600 dark:text-emerald-400",
          )}
        >
          <ImagePlus className={cn("h-4 w-4", uploading && "animate-pulse")} />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="center"
        className="z-[60] w-56 p-1"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onCloseAutoFocus={(e) => e.preventDefault()}
      >
        <button type="button" className={item} onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); onUpload(); }}>
          <Upload className="h-4 w-4" /> Upload from device
        </button>
        <button type="button" className={item} onMouseDown={(e) => e.preventDefault()} onClick={() => { setOpen(false); onLink(); }}>
          <Link2 className="h-4 w-4" /> Insert from a link
        </button>
        <p className="px-2.5 pb-1.5 pt-1 text-[11px] text-muted-foreground">JPG, PNG, WebP or GIF, up to 5 MB. You can also paste or drop images.</p>
      </PopoverContent>
    </Popover>
  );
}

function ModeButton({
  active,
  onClick,
  icon,
  label,
  className,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors",
        active
          ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
          : "text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-[#c5cadb] dark:hover:bg-white/10 dark:hover:text-white",
        className,
      )}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

const CHEATS: Array<[string, string]> = [
  ["## Heading", "Heading"],
  ["**bold**", "Bold"],
  ["_italic_", "Italic"],
  ["[text](https://…)", "Link"],
  ["![alt](https://…)", "Image"],
  ["- item", "Bulleted list"],
  ["1. item", "Numbered list"],
  ["> quote", "Quote"],
  ["`code`", "Inline code"],
  ["```", "Code block (on its own line)"],
];

function CheatSheet() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          title="Markdown help"
          aria-label="Markdown help"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <HelpCircle className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="end" side="top" className="z-[60] w-72 p-3">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Markdown</p>
        <dl className="space-y-1.5 text-sm">
          {CHEATS.map(([syntax, meaning]) => (
            <div key={syntax} className="flex items-center justify-between gap-3">
              <dt>
                <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{syntax}</code>
              </dt>
              <dd className="text-right text-xs text-muted-foreground">{meaning}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs text-muted-foreground">Tip: select text and paste a link to turn it into a link. Paste or drop an image to upload it.</p>
      </PopoverContent>
    </Popover>
  );
}
