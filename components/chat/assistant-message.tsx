"use client";

import { useState } from "react";
import { citedIds } from "@/lib/chat/citations";
import { Markdown } from "./markdown";
import { RetrievalDetails } from "./retrieval-details";
import { SourceList, sourceElementId } from "./source-list";
import type { AssistantTurn } from "./types";

interface AssistantMessageProps {
  turn: AssistantTurn;
  showDetails: boolean;
  onRetry: (question: string) => void;
}

function Pending({ label }: { label: string }) {
  return (
    <p className="flex items-center gap-2 text-muted" role="status">
      <span className="h-2 w-2 rounded-full bg-verified motion-safe:animate-pulse" aria-hidden />
      {label}
    </p>
  );
}

export function AssistantMessage({ turn, showDetails, onRetry }: AssistantMessageProps) {
  const [openSource, setOpenSource] = useState<number | null>(null);
  const [flashKey, setFlashKey] = useState(0);

  // Only sources the answer actually cites are listed, in citation order.
  const cited = citedIds(turn.text)
    .map((id) => turn.citations.find((c) => c.id === id))
    .filter((c) => c !== undefined);

  const showSource = (id: number) => {
    setOpenSource(id);
    setFlashKey((k) => k + 1);
    requestAnimationFrame(() =>
      document.getElementById(sourceElementId(turn.id, id))?.scrollIntoView({ block: "nearest", behavior: "smooth" }),
    );
  };

  const streaming = turn.status === "answering" && turn.text.length > 0;

  return (
    <article className="min-w-0" aria-busy={turn.status === "searching" || turn.status === "answering"}>
      {turn.status === "searching" && <Pending label="Searching the docs…" />}
      {turn.status === "answering" && !turn.text && !turn.refusal && <Pending label="Writing the answer…" />}

      {turn.refusal && (
        <div className="rounded-lg border-l-4 border-caution bg-caution-soft px-4 py-3">
          <p className="font-medium text-caution">{turn.refusal.message}</p>
          {turn.refusal.suggestions.length > 0 && (
            <>
              <p className="mt-2 text-sm text-muted">The closest articles are:</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {turn.refusal.suggestions.map((title) => (
                  <li key={title}>{title}</li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}

      {turn.text && (
        <Markdown
          text={streaming ? `${turn.text} ▍` : turn.text}
          citationCount={turn.citations.length}
          onCite={(id) => (openSource === id ? setOpenSource(null) : showSource(id))}
        />
      )}

      {turn.status === "stopped" && <p className="mt-2 text-sm text-muted">Stopped.</p>}

      {turn.status === "error" && (
        <div className="mt-2 rounded-lg border border-danger/30 bg-surface px-4 py-3 text-sm" role="alert">
          <p className="text-danger">{turn.error}</p>
          <button
            type="button"
            onClick={() => onRetry(turn.question)}
            className="mt-2 font-medium text-verified underline"
          >
            Ask again
          </button>
        </div>
      )}

      <SourceList
        turnId={turn.id}
        citations={cited}
        openId={openSource}
        flashKey={flashKey}
        onToggle={(id) => (openSource === id ? setOpenSource(null) : showSource(id))}
      />

      {showDetails && turn.debug && <RetrievalDetails debug={turn.debug} stats={turn.stats} />}
    </article>
  );
}
