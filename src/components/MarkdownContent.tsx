import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

// react-markdown does not render raw HTML and drops unsafe URLs (javascript: etc.)
// by default, so post bodies can't inject markup or scripts.

const isExternal = (href?: string) => Boolean(href && /^https?:\/\//i.test(href));

const components: Components = {
  a: ({ href, children, node: _node, ...props }) => (
    <a
      href={href}
      {...props}
      {...(isExternal(href) ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
    >
      {children}
    </a>
  ),
  img: ({ src, alt, node: _node, ...props }) => (
    <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" {...props} />
  ),
  table: ({ children, node: _node, ...props }) => (
    <div className="not-prose my-6 overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-sm [&_td]:border-t [&_td]:border-border [&_td]:px-4 [&_td]:py-2 [&_th]:bg-muted/50 [&_th]:px-4 [&_th]:py-2 [&_th]:text-left [&_th]:font-semibold" {...props}>
        {children}
      </table>
    </div>
  ),
};

interface Props {
  content: string;
  className?: string;
}

export const MarkdownContent = memo(({ content, className }: Props) => (
  <div
    className={cn(
      "prose prose-slate max-w-none dark:prose-invert",
      "font-serif text-[1.0625rem] leading-[1.75]",
      "prose-headings:font-heading prose-headings:font-semibold prose-headings:tracking-tight",
      "prose-a:font-medium prose-a:text-primary prose-a:underline-offset-4 hover:prose-a:decoration-2",
      "prose-blockquote:border-l-primary prose-blockquote:font-normal prose-blockquote:not-italic prose-blockquote:text-muted-foreground",
      "prose-img:mx-auto prose-img:rounded-xl",
      "prose-code:rounded prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-[0.875em] prose-code:font-normal prose-code:before:content-none prose-code:after:content-none",
      "prose-pre:rounded-xl prose-pre:border prose-pre:border-border prose-pre:bg-slate-950 prose-pre:text-slate-100 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
      className,
    )}
  >
    <ReactMarkdown remarkPlugins={[remarkGfm]} components={components}>
      {content}
    </ReactMarkdown>
  </div>
));

MarkdownContent.displayName = "MarkdownContent";
