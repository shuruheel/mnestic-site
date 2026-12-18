import type { Metadata } from "next";
import Link from "next/link";
import { Logo, Mark } from "@/app/logo";
import { TrackedLink } from "@/components/tracked-link";
import { BENCHMARK_SWEEP } from "./data";

export const metadata: Metadata = {
  title: "Benchmarks · mnestic",
  description:
    "Reproducible hybrid-recall benchmarks for mnestic 0.21.0 (RocksDB) against SQLite (sqlite-vec + FTS5), DuckDB (VSS + FTS), and LanceDB across 40,000 and 400,000 chunks.",
};

const GITHUB = "https://github.com/shuruheel/mnestic";
const BENCHMARKS = "https://github.com/shuruheel/mnestic-benchmarks";
const CRATE = "https://crates.io/crates/mnestic";
const DOCS = "/docs";

const H2 = "font-serif text-3xl font-medium leading-tight tracking-tight md:text-[2.2rem]";
const LEAD = "max-w-3xl text-base leading-relaxed text-[var(--color-paper-dim)]";
const NOTE = "max-w-3xl font-mono text-xs leading-relaxed text-[var(--color-paper-faint)]";

type ScalePayload = typeof BENCHMARK_SWEEP.medium | typeof BENCHMARK_SWEEP.small;

function ScaleSection({ data, id }: { data: ScalePayload; id: string }) {
  const mn = data.engines.find((e) => e.id === "mnestic")!;
  const sq = data.engines.find((e) => e.id === "sqlite")!;
  const dd = data.engines.find((e) => e.id === "duckdb")!;
  const ld = data.engines.find((e) => e.id === "lancedb")!;

  const filteredRows: { engine: string; strategy: string; note: string; recall: string; p50: string; p95: string; us?: boolean }[] = [];
  const addFiltered = (
    eng: (typeof data.engines)[number],
    strat: string,
    note: string,
    us?: boolean,
  ) => {
    const f = (eng.filtered as Record<string, { recall: string; p50Ms: string; p95Ms: string } | undefined>)[strat];
    if (f) {
      filteredRows.push({
        engine: eng.label,
        strategy: strat,
        note,
        recall: f.recall,
        p50: f.p50Ms,
        p95: f.p95Ms,
        us,
      });
    }
  };
  addFiltered(mn, "partial_index", "HNSW index over the target type only", true);
  addFiltered(mn, "search_filter_ef1600", "Filtered HNSW search (ef=1600)", true);
  addFiltered(mn, "search_filter_ef400", "Filtered HNSW search (ef=400)", true);
  addFiltered(mn, "search_filter_ef100", "Filtered HNSW search (ef=100)", true);
  addFiltered(mn, "exact_scan", "Exact scan of matching rows", true);
  addFiltered(mn, "post_filter", "Global ANN prefix, post-filtered", true);
  addFiltered(dd, "where", "SQL WHERE predicate");
  addFiltered(sq, "exact_where", "Exact KNN scan over matching rows");
  addFiltered(ld, "prefilter", "IVF-PQ with metadata prefilter");
  addFiltered(ld, "postfilter", "IVF-PQ with metadata postfilter");

  return (
    <section id={id} className="py-16">
      <div className="mb-8 flex flex-col gap-2">
        <p className="label">
          {data.scale} scale · {data.chunks.toLocaleString()} chunks · {data.entities.toLocaleString()} entities ·{" "}
          {data.edges.toLocaleString()} edges
        </p>
        <h2 className={H2}>
          {data.chunks.toLocaleString()}-chunk reference tables
        </h2>
        <p className={LEAD}>
          All figures in this section come from intact median workflow run{" "}
          <a
            href={`${BENCHMARKS}/actions/runs/${data.medianRunId}`}
            target="_blank"
            rel="noreferrer"
            className="font-mono text-sm text-[var(--color-paper)] underline decoration-[var(--color-line-bright)] underline-offset-4 hover:text-[var(--color-synapse)]"
          >
            {data.medianRunId}
          </a>{" "}
          on <span className="font-mono text-sm text-[var(--color-paper)]">{data.medianCpuModel}</span> (1,000 queries,
          k=10, candidate pool 100, two-hop graph, power-loss durability). Three-run spreads across GitHub-hosted
          runners appear in the rightmost columns and in the provenance table below.
        </p>
      </div>

      {/* 1. Fused hybrid recall and latency */}
      <h3 className="mb-3 font-serif text-xl font-medium">1. Fused recall and query latency</h3>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[var(--color-paper-dim)]">
        Decomposed columns issue one query per supported signal and fuse with the same reciprocal rank fusion in the
        harness so every engine runs an identical protocol. Single-call native fusion uses the engine&apos;s built-in
        fused query path (3 signals in <code className="font-mono text-xs text-[var(--color-paper)]">mnestic</code>; 2
        signals without graph in <code className="font-mono text-xs text-[var(--color-paper)]">lancedb</code>).
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
              <th className="label px-4 py-3 font-normal">Engine</th>
              <th className="label px-4 py-3 text-right font-normal">recall@10</th>
              <th className="label px-4 py-3 text-right font-normal">Native p50</th>
              <th className="label px-4 py-3 text-right font-normal">Native recall</th>
              <th className="label px-4 py-3 text-right font-normal">3-call p50</th>
              <th className="label px-4 py-3 text-right font-normal">3-call p95</th>
              <th className="label px-4 py-3 text-right font-normal">3-call p99</th>
              <th className="label px-4 py-3 text-right font-normal">Build s</th>
              <th className="label px-4 py-3 text-right font-normal">Disk MB</th>
              <th className="label px-4 py-3 text-right font-normal">3-run p50 range</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[0.8rem]">
            {data.engines.map((r) => (
              <tr
                key={r.id}
                className={`border-b border-[var(--color-line)] last:border-0 ${r.us ? "bg-[var(--color-synapse)]/5" : ""}`}
              >
                <td className={`px-4 py-3 ${r.us ? "font-medium text-[var(--color-synapse)]" : "text-[var(--color-paper)]"}`}>
                  {r.label}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">{r.recallAt10}</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.nativeP50Ms ? `${r.nativeP50Ms} ms (${r.nativeSignals} sig)` : "n/a"}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">{r.nativeRecallAt10 ?? "n/a"}</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">{r.p50Ms} ms</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">{r.p95Ms} ms</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">{r.p99Ms} ms</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">{r.buildSec}</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">{r.diskMb}</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-faint)]">{r.spreadFusedP50Ms}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 2. Per-leg breakdown and losing legs */}
      <h3 className="mt-10 mb-3 font-serif text-xl font-medium">2. Per-signal latency, single-row writes, and where mnestic loses</h3>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[var(--color-paper-dim)]">
        Decomposing the three legs exposes the exact engineering trade-offs. At power-loss durability (fsync on commit),{" "}
        <code className="font-mono text-xs text-[var(--color-paper)]">mnestic</code> updates both disk-resident HNSW
        layers and persisted BM25 postings synchronously inside one RocksDB transaction, so single-row upsert p50 (
        <span className="font-mono text-xs text-[var(--color-paper)]">{mn.upsertP50Ms} ms</span>) is slower than{" "}
        <code className="font-mono text-xs text-[var(--color-paper)]">sqlite</code> ({sq.upsertP50Ms} ms, no ANN index
        to maintain), <code className="font-mono text-xs text-[var(--color-paper)]">lancedb</code> ({ld.upsertP50Ms} ms,
        engine default without a documented local fsync setting), and{" "}
        <code className="font-mono text-xs text-[var(--color-paper)]">duckdb</code> ({dd.upsertP50Ms} ms, no incremental
        full-text update). Standalone vector p50 ({mn.legVectorP50Ms} ms) also trails DuckDB ({dd.legVectorP50Ms} ms)
        and LanceDB ({ld.legVectorP50Ms} ms), and two-hop indexed SQL B-tree BFS lookups on SQLite ({sq.legGraphP50Ms}{" "}
        ms) beat Datalog evaluation ({mn.legGraphP50Ms} ms) on this simple fixed-hop walk.
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
              <th className="label px-4 py-3 font-normal">Engine</th>
              <th className="label px-4 py-3 text-right font-normal">Vector p50 (R@10)</th>
              <th className="label px-4 py-3 text-right font-normal">Full-text p50 (R@10)</th>
              <th className="label px-4 py-3 text-right font-normal">Graph p50 (R@10)</th>
              <th className="label px-4 py-3 text-right font-normal">Upsert p50 (power)</th>
              <th className="label px-4 py-3 text-right font-normal">RYW vec / FTS / graph</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[0.8rem]">
            {data.engines.map((r) => (
              <tr
                key={r.id}
                className={`border-b border-[var(--color-line)] last:border-0 ${r.us ? "bg-[var(--color-synapse)]/5" : ""}`}
              >
                <td className={`px-4 py-3 ${r.us ? "font-medium text-[var(--color-synapse)]" : "text-[var(--color-paper)]"}`}>
                  {r.label}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.legVectorP50Ms} ms ({r.legVectorRecall10})
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.legFtsP50Ms} ms ({r.legFtsRecall10})
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.legGraphP50Ms === "n/a" ? "n/a" : `${r.legGraphP50Ms} ms (${r.legGraphRecall10})`}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">{r.upsertP50Ms} ms</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">
                  {r.rywVector} / {r.rywFts} / {r.rywGraph}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 3. Mixed reads and writes */}
      <h3 className="mt-10 mb-3 font-serif text-xl font-medium">3. Concurrent writes (20 writes/s for 30 s) and read-your-writes</h3>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[var(--color-paper-dim)]">
        One thread commits 20 new memories per second while a second thread executes back-to-back fused queries and
        probes read-your-writes after every tenth write. Persisted BM25 totals keep{" "}
        <code className="font-mono text-xs text-[var(--color-paper)]">mnestic</code> tail query latency stable under
        sustained writes ({mn.p99Ms} ms alone vs {mn.mixedQueryP99Ms} ms under writes) with {mn.mixedRywFused} fused,{" "}
        {mn.mixedRywFts} keyword, and {mn.mixedRywGraph} graph visibility ({mn.mixedRywVector} standalone approximate
        HNSW vector visibility).
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
              <th className="label px-4 py-3 font-normal">Engine</th>
              <th className="label px-4 py-3 text-right font-normal">Writes/s</th>
              <th className="label px-4 py-3 text-right font-normal">Write p50 / p99</th>
              <th className="label px-4 py-3 text-right font-normal">Query p50 alone → mixed</th>
              <th className="label px-4 py-3 text-right font-normal">Query p99 alone → mixed</th>
              <th className="label px-4 py-3 text-right font-normal">Mixed vec / FTS / graph RYW</th>
              <th className="label px-4 py-3 text-right font-normal">Mixed fused RYW</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[0.8rem]">
            {data.engines.map((r) => (
              <tr
                key={r.id}
                className={`border-b border-[var(--color-line)] last:border-0 ${r.us ? "bg-[var(--color-synapse)]/5" : ""}`}
              >
                <td className={`px-4 py-3 ${r.us ? "font-medium text-[var(--color-synapse)]" : "text-[var(--color-paper)]"}`}>
                  {r.label}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">{r.mixedWritesPerSec}</td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">
                  {r.mixedWriteP50Ms} / {r.mixedWriteP99Ms} ms
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.p50Ms} → {r.mixedQueryP50Ms} ms
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">
                  {r.p99Ms} → {r.mixedQueryP99Ms} ms
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper-dim)]">
                  {r.mixedRywVector} / {r.mixedRywFts} / {r.mixedRywGraph}
                </td>
                <td className="px-4 py-3 text-right text-[var(--color-paper)]">{r.mixedRywFused}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* 4. Filtered vector search */}
      <h3 className="mt-10 mb-3 font-serif text-xl font-medium">
        4. Type-restricted vector search (~2% selectivity, {data.filteredRareRows.toLocaleString()} matching chunks)
      </h3>
      <p className="mb-4 max-w-3xl text-sm leading-relaxed text-[var(--color-paper-dim)]">
        Agent memory queries frequently restrict vector search to one rare record kind (for example, decisions). Global
        ANN post-filtering misses when few target rows appear in the top candidate prefix; partial HNSW indexes index
        the subset directly.
      </p>
      <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
              <th className="label px-4 py-3 font-normal">Engine</th>
              <th className="label px-4 py-3 font-normal">Strategy</th>
              <th className="label px-4 py-3 font-normal">Mechanism</th>
              <th className="label px-4 py-3 text-right font-normal">recall@10</th>
              <th className="label px-4 py-3 text-right font-normal">p50 ms</th>
              <th className="label px-4 py-3 text-right font-normal">p95 ms</th>
            </tr>
          </thead>
          <tbody className="font-mono text-[0.8rem]">
            {filteredRows.map((f) => (
              <tr
                key={`${f.engine}-${f.strategy}`}
                className={`border-b border-[var(--color-line)] last:border-0 ${f.us ? "bg-[var(--color-synapse)]/5" : ""}`}
              >
                <td className={`px-4 py-2.5 ${f.us ? "font-medium text-[var(--color-synapse)]" : "text-[var(--color-paper)]"}`}>
                  {f.engine}
                </td>
                <td className="px-4 py-2.5 text-[var(--color-paper)]">{f.strategy}</td>
                <td className="px-4 py-2.5 font-sans text-xs text-[var(--color-paper-dim)]">{f.note}</td>
                <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">{f.recall}</td>
                <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">{f.p50} ms</td>
                <td className="px-4 py-2.5 text-right text-[var(--color-paper-dim)]">{f.p95} ms</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function BenchmarksPage() {
  const med = BENCHMARK_SWEEP.medium;
  const sm = BENCHMARK_SWEEP.small;
  const medMn = med.engines.find((e) => e.id === "mnestic")!;
  const medSq = med.engines.find((e) => e.id === "sqlite")!;
  const medDd = med.engines.find((e) => e.id === "duckdb")!;
  const smMn = sm.engines.find((e) => e.id === "mnestic")!;

  return (
    <>
      <div className="field" />
      <div className="grain" />

      <header className="sticky top-0 z-50 border-b border-[var(--color-line)]/60 bg-[var(--color-ink)]/70 backdrop-blur-md">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="transition-opacity hover:opacity-80">
              <Logo />
            </Link>
            <span className="hidden font-mono text-xs text-[var(--color-paper-faint)] sm:inline">/ benchmarks</span>
          </div>
          <div className="flex items-center gap-6">
            <a href="#medium" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              400k corpus
            </a>
            <a href="#small" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              40k corpus
            </a>
            <a href="#provenance" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              Provenance
            </a>
            <Link href={DOCS} className="label link-grow hover:text-[var(--color-paper)]">
              Docs
            </Link>
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-[var(--color-line-bright)] px-3.5 py-1.5 font-mono text-xs text-[var(--color-paper)] transition-colors hover:border-[var(--color-synapse)] hover:text-[var(--color-synapse)]"
            >
              GitHub
            </a>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* Hero */}
        <section className="pt-16 pb-14 lg:pt-20">
          <p className="mb-4 font-mono text-xs text-[var(--color-paper-dim)]">
            mnestic {BENCHMARK_SWEEP.mnesticVersion} · RocksDB · power-loss durability · reproducible GitHub Actions
            reference runs
          </p>
          <h1 className="max-w-4xl font-serif text-4xl font-medium leading-[1.05] tracking-tight md:text-[3.3rem]">
            Hybrid recall across vector, keyword, and graph in one embedded engine.
          </h1>
          <p className="mt-6 max-w-3xl text-lg leading-relaxed text-[var(--color-paper-dim)]">
            In this embedded comparison set, only <code className="font-mono text-base text-[var(--color-paper)]">mnestic</code>{" "}
            fuses HNSW vector search, BM25 full-text search, and multi-hop Datalog graph traversal in a single engine
            call while keeping full-text current on every write, supporting partial HNSW indexes for selective type
            filters, and tracking bitemporal history. Below are the complete 400,000-chunk and 40,000-chunk reference
            tables, including every leg where another engine is faster.
          </p>

          {/* Headline summary cards */}
          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-ink-2)] p-5">
              <p className="label !text-[0.64rem]">400k single-call 3-way fusion</p>
              <p className="mt-2 font-mono text-2xl font-medium text-[var(--color-synapse)]">
                {medMn.nativeP50Ms} ms <span className="text-sm text-[var(--color-paper-dim)]">p50</span>
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--color-paper-dim)]">
                recall@10 {medMn.nativeRecallAt10} ({smMn.nativeP50Ms} ms / {smMn.nativeRecallAt10} at 40k)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-ink-2)] p-5">
              <p className="label !text-[0.64rem]">400k 3-query RRF parity</p>
              <p className="mt-2 font-mono text-2xl font-medium text-[var(--color-paper)]">
                {medMn.p50Ms} ms <span className="text-sm text-[var(--color-paper-dim)]">p50</span>
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--color-paper-dim)]">
                vs {medDd.p50Ms} ms DuckDB ({med.withinVmRatios.duckdb.decomposedOverMnesticDecomposed}) ·{" "}
                {medSq.p50Ms} ms SQLite ({med.withinVmRatios.sqlite.decomposedOverMnesticDecomposed})
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-ink-2)] p-5">
              <p className="label !text-[0.64rem]">400k query p99 at 20 writes/s</p>
              <p className="mt-2 font-mono text-2xl font-medium text-[var(--color-paper)]">
                {medMn.mixedQueryP99Ms} ms <span className="text-sm text-[var(--color-paper-dim)]">p99</span>
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--color-paper-dim)]">
                100% fused, FTS, and graph RYW ({medMn.mixedRywVector} ANN vector)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--color-line)] bg-[var(--color-ink-2)] p-5">
              <p className="label !text-[0.64rem]">Where mnestic trails</p>
              <p className="mt-2 font-mono text-2xl font-medium text-[var(--color-paper)]">
                {medMn.upsertP50Ms} ms <span className="text-sm text-[var(--color-paper-dim)]">upsert p50</span>
              </p>
              <p className="mt-1 font-mono text-xs text-[var(--color-paper-dim)]">
                synchronous HNSW + FTS fsync at 400k ({smMn.upsertP50Ms} ms at 40k)
              </p>
            </div>
          </div>
        </section>

        <div className="rule" />

        {/* Medium (400k) */}
        <ScaleSection data={med} id="medium" />

        <div className="rule" />

        {/* Small (40k) */}
        <ScaleSection data={sm} id="small" />

        <div className="rule" />

        {/* Methodology, hardware heterogeneity, and all 6 workflow run IDs */}
        <section id="provenance" className="py-16">
          <p className="label mb-2">Methodology and artifacts</p>
          <h2 className={`mb-4 ${H2}`}>Six-run sweep provenance and runner CPUs</h2>
          <p className={`mb-6 ${LEAD}`}>
            Public GitHub-hosted <code className="font-mono text-sm text-[var(--color-paper)]">ubuntu-24.04</code>{" "}
            runners assign different x86_64 server generations across jobs. Within each runner VM, engines execute in a
            fixed sequential order (<code className="font-mono text-sm text-[var(--color-paper)]">mnestic, sqlite, duckdb, lancedb</code>).
            Averaging or taking cell-wise medians across different CPUs would synthesize a machine that never ran.
            Instead, we execute three full runs at each corpus scale, select the single intact run with median{" "}
            <code className="font-mono text-sm text-[var(--color-paper)]">mnestic</code> native 3-signal fusion p50, and
            report within-machine engine ratios alongside raw 3-run descriptive ranges (descriptive min to max across
            three hosted VMs, rather than confidence intervals).
          </p>

          <div className="mb-8 overflow-x-auto rounded-xl border border-[var(--color-line)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
                  <th className="label px-4 py-3 font-normal">Scale</th>
                  <th className="label px-4 py-3 font-normal">Baseline engine</th>
                  <th className="label px-4 py-3 text-right font-normal">Baseline 3-call / mnestic 3-call p50</th>
                  <th className="label px-4 py-3 text-right font-normal">Baseline 3-call / mnestic 1-call p50</th>
                  <th className="label px-4 py-3 text-right font-normal">mnestic upsert / baseline upsert p50</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[0.8rem]">
                {(
                  [
                    { label: "medium (400k)", ratios: med.withinVmRatios },
                    { label: "small (40k)", ratios: sm.withinVmRatios },
                  ] as const
                ).flatMap((grp) =>
                  (["sqlite", "duckdb", "lancedb"] as const).map((eng) => (
                    <tr key={`${grp.label}-${eng}`} className="border-b border-[var(--color-line)] last:border-0">
                      <td className="px-4 py-2.5 text-[var(--color-paper)]">{grp.label}</td>
                      <td className="px-4 py-2.5 text-[var(--color-paper-dim)]">
                        {eng === "lancedb" ? "lancedb (2 signals, no graph)" : eng}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">
                        {grp.ratios[eng].decomposedOverMnesticDecomposed}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">
                        {grp.ratios[eng].decomposedOverMnesticNative}
                      </td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper-dim)]">
                        {grp.ratios[eng].mnesticUpsertOverEngineUpsert}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
                  <th className="label px-4 py-3 font-normal">Scale</th>
                  <th className="label px-4 py-3 font-normal">Workflow run</th>
                  <th className="label px-4 py-3 font-normal">Role</th>
                  <th className="label px-4 py-3 font-normal">Runner CPU (lscpu)</th>
                  <th className="label px-4 py-3 text-right font-normal">mnestic native p50</th>
                  <th className="label px-4 py-3 text-right font-normal">mnestic 3-call p50</th>
                  <th className="label px-4 py-3 text-right font-normal">mnestic upsert p50</th>
                  <th className="label px-4 py-3 text-right font-normal">mnestic recall@10</th>
                </tr>
              </thead>
              <tbody className="font-mono text-[0.8rem]">
                {[...med.runs.map((r) => ({ ...r, scale: "medium (400k)" })), ...sm.runs.map((r) => ({ ...r, scale: "small (40k)" }))].map(
                  (r) => (
                    <tr
                      key={r.runId}
                      className={`border-b border-[var(--color-line)] last:border-0 ${r.isMedian ? "bg-[var(--color-synapse)]/5" : ""}`}
                    >
                      <td className="px-4 py-2.5 text-[var(--color-paper)]">{r.scale}</td>
                      <td className="px-4 py-2.5">
                        <a
                          href={`${BENCHMARKS}/actions/runs/${r.runId}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[var(--color-paper)] underline decoration-[var(--color-line-bright)] underline-offset-4 hover:text-[var(--color-synapse)]"
                        >
                          {r.runId}
                        </a>
                      </td>
                      <td className={`px-4 py-2.5 ${r.isMedian ? "font-medium text-[var(--color-synapse)]" : "text-[var(--color-paper-faint)]"}`}>
                        {r.isMedian ? "intact median" : "replicate"}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--color-paper-dim)]">{r.cpuModel}</td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">{r.nativeFusionP50Ms} ms</td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper-dim)]">{r.decomposedP50Ms} ms</td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper-dim)]">{r.upsertP50Ms} ms</td>
                      <td className="px-4 py-2.5 text-right text-[var(--color-paper)]">{r.recallAt10}</td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>

          <p className={`mt-6 ${NOTE}`}>
            Oracle and configuration notes: Recall is scored against an exact NumPy ground truth (full-scan cosine +
            exact Okapi BM25 + exact two-hop BFS, fused with canonical RRF at k=60, tie-aware for identical BM25 scores;
            strict fixed-tie recall@10 is {medMn.recallStrict} at 400k and {smMn.recallStrict} at 40k).{" "}
            <code>mnestic</code> runs RocksDB with <code>m=16, ef_construction=128, ef_search=100</code>, persisted BM25
            totals enabled, and <code>set_durable_writes(True)</code>. <code>duckdb</code> enables{" "}
            <code>hnsw_enable_experimental_persistence</code> and builds a static FTS snapshot (0% full-text
            read-your-writes until rebuilt). <code>sqlite</code> uses <code>apsw</code> + <code>sqlite-vec</code> exact
            brute-force scan + FTS5 in WAL <code>synchronous=FULL</code> mode. <code>lancedb</code> uses default IVF-PQ
            and built-in RRF over vector + FTS (no graph engine). Kùzu is omitted because{" "}
            <code>extension.kuzudb.com</code> has been offline since Kùzu was archived in October 2025; architectural
            notes for additional embedded and server engines live in{" "}
            <TrackedLink
              href={`${BENCHMARKS}/blob/main/docs/COMPARISON.md`}
              target="_blank"
              rel="noreferrer"
              eventName="Outbound Link Clicked"
              eventProps={{ destination: "benchmarks_comparison", placement: "benchmarks_page" }}
              className="link-grow text-[var(--color-paper-dim)]"
            >
              COMPARISON.md
            </TrackedLink>
            . Full harness source, raw JSON artifacts, and reproduction commands live in{" "}
            <TrackedLink
              href={BENCHMARKS}
              target="_blank"
              rel="noreferrer"
              eventName="Outbound Link Clicked"
              eventProps={{ destination: "benchmarks_repo", placement: "benchmarks_page" }}
              className="link-grow text-[var(--color-paper-dim)]"
            >
              shuruheel/mnestic-benchmarks
            </TrackedLink>
            .
          </p>
        </section>
      </main>

      <footer className="border-t border-[var(--color-line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-12 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Mark size={22} />
            <span className="font-serif text-lg font-medium">mnestic</span>
            <span className="hidden font-mono text-xs text-[var(--color-paper-faint)] sm:inline">
              the hippocampus for AI, maintained
            </span>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-2">
            <Link href="/" className="label link-grow hover:text-[var(--color-paper)]">
              Home
            </Link>
            <Link href={DOCS} className="label link-grow hover:text-[var(--color-paper)]">
              Docs
            </Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
              GitHub
            </a>
            <a href={CRATE} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
              crates.io
            </a>
            <span className="label">MPL-2.0</span>
          </div>
        </div>
      </footer>
    </>
  );
}
