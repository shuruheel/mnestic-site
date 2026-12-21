"use client";

import { useState } from "react";
import { TrackedLink } from "./tracked-link";

export function Copy({ text }: { text: string }) {
  const [message, setMessage] = useState("Copy");
  return (
    <button
      type="button"
      className="shrink-0 cursor-pointer rounded border border-line-bright px-3 py-2 font-mono text-xs text-paper hover:border-synapse"
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setMessage("Copied");
        } catch {
          setMessage("Select text");
        }
        setTimeout(() => setMessage("Copy"), 2500);
      }}
    >
      {message}
    </button>
  );
}

// These are the two checked outputs of public/recall.py. No database or
// network connection is needed to inspect the ranking on the landing page.
const policy = { name: "Retry policy", signals: 2 };
const fix = { name: "Retry timeout patch", signals: 2 };
const logs = { name: "Timeout logs", signals: 1 };
const signals = [
  ["Vector", "bg-slate"],
  ["Keyword", "bg-amber"],
  ["Graph", "bg-synapse"],
];

export function RecallExample() {
  const [linked, setLinked] = useState(true);
  const rows = linked ? [{ ...fix, signals: 3 }, policy, logs] : [policy, fix, logs];
  return (
    <section className="relative rounded-xl border border-line-bright bg-ink-2" aria-label="Sample search results">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-4 sm:px-6">
        <span className="label">recall.py</span>
        <span className="font-mono text-xs text-paper-dim">hybrid_search()</span>
      </div>
      <div className="p-4 sm:p-6">
        <p className="font-mono text-sm text-paper-dim">query_text = <span className="text-amber">&quot;retry&quot;</span></p>
        <button type="button" aria-pressed={linked} onClick={() => setLinked(!linked)}
          className="mt-4 flex w-full cursor-pointer items-center justify-between gap-2 rounded-md border border-line-bright bg-ink px-3 py-3 text-left text-sm hover:border-paper-faint">
          Include the incident link
          <span aria-hidden className={`w-9 shrink-0 rounded-full p-1 ${linked ? "bg-synapse" : "bg-paper-faint"}`}>
            <span className={`block size-3.5 rounded-full bg-ink motion-safe:transition-transform ${linked ? "translate-x-3.5" : ""}`} />
          </span>
        </button>
        <div aria-live="polite" aria-atomic="true">
          <ol className="my-4">
            {rows.map((row, i) => (
              <li key={row.name} className="flex items-center gap-3 border-b py-3 sm:gap-5">
                <span className="font-mono text-xs text-paper-faint">0{i + 1}</span>
                <span className="min-w-0 flex-1 text-sm sm:text-base">{row.name}</span>
                <div className="flex gap-1">
                  {signals.map(([label, color], j) => (
                    <span key={label} className={`h-2 w-5 rounded-sm sm:w-9 ${j < row.signals ? color : "bg-line"}`}>
                      {j < row.signals && <span className="sr-only">{label} match </span>}
                    </span>
                  ))}
                </div>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-paper-dim">
            {signals.map(([label, color]) => (
              <span className="flex items-center gap-2" key={label}><span className={`size-2 rounded-sm ${color}`} />{label}</span>
            ))}
          </div>
          <p className="mt-5 min-h-16 text-sm leading-relaxed text-paper-dim">
            {linked ? "The patch moves from second to first. It matches the text and vector searches, and the incident links directly to it."
              : "The policy ranks first on vector and keyword search. Add the link from the incident to see which patch resolved it."}
          </p>
        </div>
        <TrackedLink eventName="Quickstart Download Clicked" eventProps={{ example: "recall" }} href="/recall.py"
          download className="mt-3 inline-block font-mono text-sm text-synapse hover:underline">
          Download recall.py ↓
        </TrackedLink>
      </div>
    </section>
  );
}
