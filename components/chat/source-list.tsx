"use client";

import type { Citation } from "@/lib/chat/protocol";
import { Markdown } from "./markdown";

interface SourceListProps {
  turnId: string;
  citations: Citation[];
  openId: number | null;
  flashKey: number;
  onToggle: (id: number) => void;
}

export const sourceElementId = (turnId: string, id: number) => `source-${turnId}-${id}`;

export function SourceList({ turnId, citations, openId, flashKey, onToggle }: SourceListProps) {
  if (citations.length === 0) return null;

  return (
    <section aria-label="Sources" className="mt-4">
      <h3 className="mb-2 text-sm font-semibold text-muted">Sources</h3>
      <ol className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface">
        {citations.map((citation) => {
          const open = openId === citation.id;
          const domId = sourceElementId(turnId, citation.id);
          return (
            // A new key on each reveal re-mounts the row so the highlight replays.
            <li key={open ? `${citation.id}-${flashKey}` : citation.id} id={domId} className={open ? "source-flash" : undefined}>
              <button
                type="button"
                onClick={() => onToggle(citation.id)}
                aria-expanded={open}
                aria-controls={`${domId}-body`}
                className="flex w-full items-start gap-3 px-3 py-2.5 text-left hover:bg-canvas"
              >
                <span className="mt-0.5 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-verified-soft px-1.5 text-[0.7rem] font-semibold text-verified tabular-nums">
                  {citation.id}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium">{citation.title}</span>
                  <span className="block truncate text-sm text-muted">{citation.headingPath}</span>
                </span>
                <span aria-hidden className={`mt-1 text-muted transition-transform ${open ? "rotate-180" : ""}`}>
                  ▾
                </span>
              </button>
              {open && (
                <div id={`${domId}-body`} className="border-t border-line bg-canvas/60 px-3 py-3">
                  <p className="mb-2 text-xs text-muted">
                    {citation.version && <>Version {citation.version}. </>}
                    {citation.updatedAt && <>Updated {citation.updatedAt}. </>}
                    {citation.rerankScore !== null && <>Relevance {citation.rerankScore.toFixed(2)}.</>}
                  </p>
                  {citation.redacted && (
                    <p className="mb-2 rounded border-l-4 border-caution bg-caution-soft px-2 py-1 text-xs text-caution">
                      A passage in this article was withheld because it looked like a prompt-injection attempt.
                    </p>
                  )}
                  <div className="max-h-72 overflow-y-auto text-sm">
                    <Markdown text={citation.content} />
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
