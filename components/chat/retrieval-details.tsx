"use client";

import type { AnswerStats, DebugInfo } from "@/lib/chat/protocol";

interface Stage {
  label: string;
  start: number;
  duration: number;
}

/**
 * Reconstructs a latency waterfall from per-stage durations. Keyword search
 * starts with the embedding call (they run concurrently on the server).
 */
function stages(debug: DebugInfo, stats?: AnswerStats): Stage[] {
  const t = debug.timings;
  const searchStart = t.rewriteMs;
  const fusionStart = searchStart + Math.max(t.embedMs + t.vectorMs, t.keywordMs);
  const answerStart = searchStart + t.totalMs;
  const list: Stage[] = [
    { label: "Rewrite follow-up", start: 0, duration: t.rewriteMs },
    { label: "Embed query", start: searchStart, duration: t.embedMs },
    { label: "Vector search", start: searchStart + t.embedMs, duration: t.vectorMs },
    { label: "Keyword search", start: searchStart, duration: t.keywordMs },
    { label: "RRF fusion", start: fusionStart, duration: t.fusionMs },
    { label: "Rerank", start: fusionStart + t.fusionMs, duration: t.rerankMs },
  ];
  if (stats?.firstTokenMs != null) {
    list.push({ label: "First answer token", start: answerStart, duration: stats.firstTokenMs });
    list.push({ label: "Full answer", start: answerStart, duration: stats.answerMs });
  }
  return list;
}

const fmt = (value: number | null, digits = 3) => (value === null ? "–" : value.toFixed(digits));

export function RetrievalDetails({ debug, stats }: { debug: DebugInfo; stats?: AnswerStats }) {
  const rows = stages(debug, stats);
  const total = Math.max(1, stats?.totalMs ?? 0, ...rows.map((s) => s.start + s.duration));

  return (
    <section aria-label="Retrieval details" className="mt-4 rounded-lg border border-dashed border-line bg-surface p-3 text-sm">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
        <dt className="text-muted">Search query</dt>
        <dd className="break-words">
          {debug.standaloneQuery}
          {debug.rewritten && <span className="text-muted"> (rewritten from your follow-up)</span>}
        </dd>
        <dt className="text-muted">Pipeline</dt>
        <dd>Vector + keyword search, fused with RRF (k=60), reranked by Cohere</dd>
        <dt className="text-muted">Top relevance</dt>
        <dd className="tabular-nums">
          {fmt(debug.topScore)} vs. threshold {debug.threshold}:{" "}
          <span className={debug.refused ? "font-medium text-caution" : "font-medium text-verified"}>
            {debug.refused ? "refused" : "answered"}
          </span>
        </dd>
        {(debug.rerankFailed || debug.embeddingCached || debug.redactedPassages > 0) && (
          <>
            <dt className="text-muted">Notes</dt>
            <dd>
              {debug.rerankFailed && <p className="text-caution">Rerank failed; fell back to RRF order.</p>}
              {debug.embeddingCached && <p>Query embedding served from cache.</p>}
              {debug.redactedPassages > 0 && (
                <p className="text-caution">{debug.redactedPassages} suspected injection passage(s) redacted.</p>
              )}
            </dd>
          </>
        )}
      </dl>

      <h4 className="mt-4 mb-2 font-semibold">Latency ({Math.round(total)} ms)</h4>
      <ul className="space-y-1">
        {rows.map((stage) => (
          <li key={stage.label} className="grid grid-cols-[8.5rem_1fr_3.5rem] items-center gap-2">
            <span className="truncate text-muted">{stage.label}</span>
            <span className="relative h-2 rounded-full bg-canvas">
              <span
                className="absolute inset-y-0 rounded-full bg-verified"
                style={{
                  left: `${(stage.start / total) * 100}%`,
                  width: `${Math.max(0.5, (stage.duration / total) * 100)}%`,
                }}
              />
            </span>
            <span className="text-right tabular-nums">{stage.duration} ms</span>
          </li>
        ))}
      </ul>
      {stats?.inputTokens != null && (
        <p className="mt-2 text-muted tabular-nums">
          LLM tokens: {stats.inputTokens} in, {stats.outputTokens ?? "–"} out
        </p>
      )}

      <h4 className="mt-4 mb-2 font-semibold">Candidates</h4>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-left tabular-nums">
          <thead className="text-muted">
            <tr>
              <th className="py-1 pr-2 font-medium">#</th>
              <th className="py-1 pr-2 font-medium">Section</th>
              <th className="py-1 pr-2 font-medium">Vector rank</th>
              <th className="py-1 pr-2 font-medium">Keyword rank</th>
              <th className="py-1 pr-2 font-medium">RRF</th>
              <th className="py-1 pr-2 font-medium">Rerank</th>
              <th className="py-1 font-medium">In prompt</th>
            </tr>
          </thead>
          <tbody>
            {debug.candidates.map((c, i) => (
              <tr key={`${c.headingPath}-${i}`} className="border-t border-line">
                <td className="py-1 pr-2">{i + 1}</td>
                <td className="max-w-56 truncate py-1 pr-2" title={c.headingPath}>
                  {c.headingPath}
                </td>
                <td className="py-1 pr-2">{c.vectorRank ?? "–"}</td>
                <td className="py-1 pr-2">{c.keywordRank ?? "–"}</td>
                <td className="py-1 pr-2">{fmt(c.rrfScore, 4)}</td>
                <td className="py-1 pr-2">{fmt(c.rerankScore)}</td>
                <td className="py-1">{c.inContext ? "yes" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
