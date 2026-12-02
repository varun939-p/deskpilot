"use client";

import ReactMarkdown, { type Components } from "react-markdown";
import rehypeSanitize from "rehype-sanitize";
import remarkGfm from "remark-gfm";
import { normalizeCitations } from "@/lib/chat/citations";

interface MarkdownProps {
  text: string;
  /** Number of valid citation ids; [n] markers within range become buttons. */
  citationCount?: number;
  onCite?: (id: number) => void;
  className?: string;
}

const CITE_HREF = /cite-(\d+)$/;

/**
 * Model output is untrusted. react-markdown never renders raw HTML here
 * (skipHtml + rehype-sanitize), so there is no dangerouslySetInnerHTML path.
 */
export function Markdown({ text, citationCount = 0, onCite, className }: MarkdownProps) {
  const linked = normalizeCitations(text).replace(/\[(\d+)\](?!\()/g, (marker, id: string) => {
    const n = Number(id);
    return onCite && n >= 1 && n <= citationCount ? `[${n}](#cite-${n})` : marker;
  });

  const components: Components = {
    a({ href, children }) {
      const cite = href ? CITE_HREF.exec(href) : null;
      if (cite && onCite) {
        const id = Number(cite[1]);
        return (
          <button
            type="button"
            onClick={() => onCite(id)}
            aria-label={`Show source ${id}`}
            className="mx-0.5 inline-flex h-5 min-w-5 -translate-y-px items-center justify-center rounded-full bg-verified-soft px-1.5 align-middle text-[0.7rem] font-semibold text-verified tabular-nums hover:bg-verified hover:text-white"
          >
            {children}
          </button>
        );
      }
      return (
        <a href={href} target="_blank" rel="noopener noreferrer nofollow" className="text-verified underline">
          {children}
        </a>
      );
    },
  };

  return (
    <div className={`answer ${className ?? ""}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSanitize]}
        skipHtml
        components={components}
      >
        {linked}
      </ReactMarkdown>
    </div>
  );
}
