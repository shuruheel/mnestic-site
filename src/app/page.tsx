import { readFileSync } from "node:fs";
import { Copy, RecallExample } from "@/components/recall-example";
import Link from "next/link";
import { Logo, Mark } from "./logo";
import { TrackedLink } from "@/components/tracked-link";
import { BENCHMARK_SWEEP } from "./benchmarks/data";

/* ──────────────────────────────────────────────────────────────
   Links
   ────────────────────────────────────────────────────────────── */
const GITHUB = "https://github.com/shuruheel/mnestic";
const BENCHMARKS = "https://github.com/shuruheel/mnestic-benchmarks";
const DOCS = "/docs";
const CRATE = "https://crates.io/crates/mnestic";
const UPSTREAM = "https://github.com/cozodb/cozo";

function Script({ name }: { name: "history" | "recall" | "impact" }) {
  const script = readFileSync(`public/${name}.py`, "utf8");
  return (
    <details className="mt-5 min-w-0 rounded-lg border bg-ink-2">
      <summary className="cursor-pointer px-4 py-3 font-mono text-sm">View {name}.py</summary>
      <div className="flex items-center justify-between border-y px-4 py-2">
        <a className="text-sm text-synapse hover:underline" href={`/${name}.py`} download>Download {name}.py</a>
        <Copy text={script} />
      </div>
      <pre className="whitespace-pre-wrap p-4 font-mono text-xs leading-relaxed text-paper-dim [overflow-wrap:anywhere]"><code>{script}</code></pre>
    </details>
  );
}

function Command({ command }: { command: string }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-md border border-line-bright bg-ink-2 p-2 pl-4">
      <code className="font-mono text-sm [overflow-wrap:anywhere]">{command}</code>
      <Copy text={command} />
    </div>
  );
}

const medBench = BENCHMARK_SWEEP.medium;
const medMn = medBench.engines.find((x) => x.id === "mnestic")!;
const medDd = medBench.engines.find((x) => x.id === "duckdb")!;
const medSq = medBench.engines.find((x) => x.id === "sqlite")!;

const medLd = medBench.engines.find((x) => x.id === "lancedb")!;

const engines = [
  { name: "mnestic", how: "One call, three signals", ms: medMn.nativeP50Ms, recall: medMn.nativeRecallAt10, us: true },
  { name: "mnestic", how: "Three calls, combined by the application", ms: medMn.p50Ms, recall: medMn.recallAt10, us: true },
  { name: "DuckDB", how: "Three calls, combined by the application", ms: medDd.p50Ms, recall: medDd.recallAt10 },
  { name: "SQLite", how: "Three calls, combined by the application", ms: medSq.p50Ms, recall: medSq.recallAt10 },
  { name: "LanceDB", how: "One call, no graph search", ms: medLd.nativeP50Ms, recall: medLd.nativeRecallAt10 },
];

const comparisonRows = [
  {
    dim: "Where it runs",
    pg: "Separate server",
    dd: "In your process",
    neo: "Separate server (JVM)",
    us: "In your process, or as a server",
  },
  {
    dim: "Long chains of links",
    pg: "Recursive CTEs",
    dd: "Recursive CTEs",
    neo: "Cypher path patterns",
    us: "Recursive Datalog rules",
  },
  {
    dim: "Meaning, keyword, and link search in one request",
    pg: "pgvector and full-text, combined by you",
    dd: "Vector and full-text extensions, combined by you (snapshot FTS)",
    neo: "Vector index, combined with the rest by you",
    us: "One call, fused and ranked by the engine",
  },
];

const H2 = "font-serif text-4xl font-medium leading-tight tracking-tight md:text-5xl";
const LEAD = "max-w-2xl text-lg leading-relaxed text-[var(--color-paper-dim)]";
const NOTE = "font-mono text-xs leading-relaxed text-[var(--color-paper-faint)]";

export default function Home() {
  return (
    <>
      <div className="field" />
      <div className="grain" />

      {/* ── Nav ─────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 border-b border-[var(--color-line)]/60 bg-[var(--color-ink)]">
        <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="#top" className="transition-opacity hover:opacity-80">
            <Logo />
          </a>
          <div className="flex items-center gap-3 sm:gap-6">
            <a href="#compare" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              Compare
            </a>
            <a href="#fork" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              The fork
            </a>
            <a href="#bench" className="label link-grow hidden md:inline-block hover:text-[var(--color-paper)]">
              Benchmark
            </a>
            <a href={DOCS} className="label link-grow hover:text-[var(--color-paper)]">
              Docs
            </a>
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

      <main id="top" className="mx-auto max-w-6xl px-6">
        <section className="grid items-center gap-10 py-12 md:py-20 lg:grid-cols-[1fr_0.95fr] lg:gap-16">
          <div className="min-w-0">
            <p className="mb-6 font-mono text-xs text-paper-dim">mnestic 0.21 · Embedded Datalog · MPL-2.0</p>
            <h1 className="font-serif text-[clamp(2.5rem,5vw,4.6rem)] leading-[1.05] font-medium tracking-tight">
              Hybrid search inside your application.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-paper-dim">
              Combine vector similarity, keyword matches and graph paths in one call.
              There is no server to run, and your data stays on the machine.
            </p>
            <div className="mt-7 max-w-md">
              <Command command="pip install mnestic" />
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <TrackedLink href="#example" eventName="Quickstart Opened" eventProps={{ placement: "hero" }}
                  className="rounded-md bg-synapse px-5 py-3 text-sm font-medium text-ink hover:opacity-90">
                  Run the example
                </TrackedLink>
                <a className="link-grow text-sm" href="#install">Install for Rust →</a>
              </div>
            </div>
          </div>
          <RecallExample />
        </section>

        <div className="rule" />
        <section id="example" className="scroll-mt-16 py-14">
          <div className="grid gap-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <p className="label mb-4">Python · in memory</p>
              <h2 className={H2}>Reproduce the ranking.</h2>
              <p className="mt-4 leading-relaxed text-paper-dim">
                Install the package above and <a href="/recall.py" download className="text-synapse hover:underline">save recall.py</a>.
                Run it from your download folder. It creates three notes with fixed vectors, then checks the
                order with and without the graph link. Everything runs offline.
              </p>
              <div className="mt-5"><Command command="python recall.py" /></div>
              <Script name="recall" />
            </div>
            <div className="min-w-0">
              <p className="label mb-4">Output · matched signals</p>
              <pre className="rounded-lg border bg-ink-2 p-4 font-mono text-[clamp(0.7rem,2.7vw,0.875rem)] leading-7 whitespace-pre-wrap text-paper-dim"><code>{`Vector and keyword
policy semantic+text
fix semantic+text
logs semantic

With the incident link
`}<span className="text-synapse">fix graph+semantic+text</span>{`
policy semantic+text
logs semantic`}</code></pre>
              <p className="mt-4 text-sm leading-relaxed text-paper-dim">
                The <Link href="/docs/fork/hybrid-retrieval" className="underline underline-offset-4">hybrid search guide</Link> shows how
                reciprocal rank fusion combines these matches. For persistent storage, follow the{" "}
                <TrackedLink href={`${GITHUB}/blob/v0.21.0/cozo-lib-python/examples/quickstart.py`} eventName="Quickstart Opened"
                  eventProps={{ placement: "persistent" }} className="text-synapse hover:underline">RocksDB quickstart ↗</TrackedLink>.
              </p>
            </div>
          </div>
        </section>

        <div className="rule" />
        <section id="bench" className="scroll-mt-16 py-16">
          <h2 className={H2}>Five times faster than DuckDB at similar recall.</h2>
          <p className={`mt-5 ${LEAD}`}>
            Each engine ran the same 1,000 queries over 400,000 chunks and 100,000 entities. DuckDB and SQLite have no
            single call for all three signals, so the application combines their results.
          </p>
          <table className="mt-8 w-full text-left text-sm sm:text-base">
            <thead className="text-paper-dim">
              <tr className="border-b border-line-bright">
                <th scope="col" className="pb-3 font-normal">Engine</th>
                <th scope="col" className="pb-3 text-right font-normal">Median</th>
                <th scope="col" className="pb-3 pl-4 text-right font-normal">Recall@10</th>
              </tr>
            </thead>
            <tbody>{engines.map(({ name, how, ms, recall, us }) => (
              <tr className="border-b" key={name + how}>
                <th scope="row" className="py-4 pr-3 font-medium">
                  {name}<span className="block text-sm font-normal text-paper-dim">{how}</span>
                </th>
                <td className={`whitespace-nowrap text-right font-mono sm:text-2xl ${us ? "text-synapse" : ""}`}>{ms} ms</td>
                <td className="text-right font-mono sm:text-2xl">{recall}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="mt-5 max-w-3xl text-sm leading-relaxed text-paper-dim">
            Other engines win on single operations. SQLite had faster durable upserts ({medSq.upsertP50Ms} ms against{" "}
            {medMn.upsertP50Ms} ms) and DuckDB had faster vector search alone ({medDd.legVectorP50Ms} ms against {medMn.legVectorP50Ms} ms).
          </p>
          <p className={`mt-4 ${NOTE}`}>Synthetic text-derived embeddings · median reference run {medBench.medianRunId} · {medBench.medianCpuModel}</p>
          <div className="mt-6 flex flex-wrap gap-5 text-sm text-synapse">
            <Link href="/benchmarks" className="hover:underline">Full 40k and 400k results →</Link>
            {["Methodology", "Results"].map((item) => (
              <TrackedLink key={item} href={`${BENCHMARKS}/blob/main/docs/${item.toUpperCase()}.md`}
                eventName="Outbound Link Clicked" eventProps={{ destination: item.toLowerCase(), placement: "benchmarks" }}
                className="hover:underline">{item === "Results" ? "Raw results" : item} ↗</TrackedLink>
            ))}
          </div>
        </section>

        <div className="rule" />
        <section id="datalog" className="grid scroll-mt-16 gap-8 py-16 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className={H2}>What breaks if Postgres fails?</h2>
            <p className="mt-5 leading-relaxed text-paper-dim">
              Two Datalog rules follow a chain of dependencies to any depth. The first finds services that need the
              failed one. The second repeats the search for each service it finds.
            </p>
            <Link className="mt-5 inline-block text-sm text-synapse hover:underline" href="/docs/tutorial">Learn Datalog in the tutorial →</Link>
          </div>
          <div className="min-w-0">
            <pre className="rounded-lg border bg-ink-2 p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap sm:text-sm [overflow-wrap:anywhere]"><code>{`affected[service] := *depends_on{service, needs: $failed}
affected[service] := affected[broken],
                     *depends_on{service, needs: broken}
?[service] := affected[service]`}</code></pre>
            <p className="mt-4 font-mono text-sm text-synapse">auth, billing, checkout, storefront</p>
            <Script name="impact" />
          </div>
        </section>

        <div className="rule" />
        <section className="grid gap-8 py-16 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className={H2}>What did we know in June about September?</h2>
            <p className="mt-5 leading-relaxed text-paper-dim">
              A belief about September can be recorded in December. CozoDB tracks when a fact applies.
              Mnestic adds the time of the commit, so you can ask what the database held on any earlier date.
            </p>
            <Link className="mt-5 inline-block text-sm text-synapse hover:underline" href="/docs/time-travel">Query both time axes →</Link>
          </div>
          <div className="min-w-0">
            <p className="label">Confidence that the Q3 pipeline is healthy</p>
            <dl className="mt-4 divide-y rounded-lg border bg-ink-2 text-sm">
              <div className="flex justify-between gap-3 p-5"><dt>As recorded by June 30</dt><dd className="text-paper-faint">No record</dd></div>
              <div className="flex justify-between gap-3 p-5"><dt>As recorded now</dt><dd className="font-mono text-synapse">0.35</dd></div>
            </dl>
            <Script name="history" />
          </div>
        </section>

        <div className="rule" />
        <section id="install" className="grid scroll-mt-16 gap-8 py-16 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 className={H2}>Embed it in Rust.</h2>
            <p className="mt-5 text-paper-dim">Run this command in your Cargo project. The crate is
              <a href={CRATE} className="text-synapse"> mnestic</a> and the library import remains <code>cozo</code>.
              The default build includes SQLite and in-memory storage.</p>
            <div className="mt-5"><Command command="cargo add mnestic" /></div>
            <Link className="mt-4 inline-block text-sm text-synapse hover:underline" href="/docs/install">RocksDB and installation options →</Link>
          </div>
          <div>
            <p className="label mb-4">main.rs</p>
            <pre className="rounded-lg border bg-ink-2 p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere]"><code>{`use cozo::DbInstance;

fn main() -> Result<(), cozo::Error> {
    let db = DbInstance::new("mem", "", "{}")?;
    let rows = db.run_default(
        "needs[a, b] <- [['billing', 'auth'], ['auth', 'postgres']]
         down[s] := needs[s, 'postgres']
         down[s] := down[x], needs[s, x]
         ?[s] := down[s]",
    )?;
    println!("{:?}", rows.rows);
    Ok(())
}`}</code></pre>
            <Link className="mt-4 inline-block text-sm text-synapse hover:underline" href="/docs/fork/hybrid-retrieval">Rust hybrid search example →</Link>
          </div>
        </section>

        <div className="rule" />
        <section id="fork" className="scroll-mt-16 py-16">
          <h2 className={H2}>A maintained fork of CozoDB.</h2>
          <div className="mt-6 grid gap-8 text-paper-dim lg:grid-cols-2 lg:gap-16">
            <p>Mnestic keeps CozoDB’s Datalog and storage design and adds one-call hybrid search, commit-time
              history and regular releases. Before upgrading an existing database, read
              the <Link className="text-synapse hover:underline" href="/docs/release-notes">upgrade notes</Link>.
              Older engines cannot read indexes built with 0.21.</p>
            <p><a className="text-synapse hover:underline" href="https://mindgraph.cloud/">MindGraph</a> uses mnestic
              to connect source passages to decisions and retrieve them for AI agents. Embed the engine
              directly when you want to define your own schema and control storage in your application.</p>
          </div>
        </section>
        <div className="rule" />
        {/* ── Comparison: Postgres / DuckDB / Neo4j ─────── */}
        <section id="compare" className="scroll-mt-16 py-14">
          <h2 className={`mb-5 max-w-3xl ${H2}`}>Compared with Postgres, DuckDB, and Neo4j.</h2>
          <p className={`mb-10 ${LEAD}`}>
            Compare where the query runs and how you combine retrieval signals.
          </p>

          <div className="overflow-x-auto rounded-xl border border-[var(--color-line)]">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--color-line)] bg-[var(--color-ink-2)]">
                  <th className="label px-5 py-3 font-normal"></th>
                  <th className="label px-5 py-3 font-normal">Postgres</th>
                  <th className="label px-5 py-3 font-normal">DuckDB</th>
                  <th className="label px-5 py-3 font-normal">Neo4j</th>
                  <th className="label px-5 py-3 font-normal">mnestic</th>
                </tr>
              </thead>
              <tbody className="text-[0.82rem]">
                {comparisonRows.map((r) => (
                  <tr key={r.dim} className="border-b border-[var(--color-line)] last:border-0">
                    <td className="px-5 py-4 font-medium text-[var(--color-paper)]">{r.dim}</td>
                    <td className="px-5 py-4 text-[var(--color-paper-dim)]">{r.pg}</td>
                    <td className="px-5 py-4 text-[var(--color-paper-dim)]">{r.dd}</td>
                    <td className="px-5 py-4 text-[var(--color-paper-dim)]">{r.neo}</td>
                    <td className="bg-[var(--color-synapse)]/5 px-5 py-4 font-medium text-[var(--color-paper)]">{r.us}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={`mt-5 ${NOTE}`}>
            Compare latency for a specific workload on the <Link href="/benchmarks" className="underline">benchmark page</Link>.
          </p>
        </section>

        {/* ── Attribution ───────────────────────────────── */}
        <section className="py-20">
          <div className="rounded-2xl border border-[var(--color-line)] bg-[var(--color-ink-2)] p-8 md:p-12">
            <p className="label mb-5">Attribution</p>
            <p className="max-w-3xl font-serif text-2xl leading-snug text-[var(--color-paper-dim)] md:text-[1.7rem]">
              mnestic is not the official CozoDB and is not affiliated with or endorsed by its authors. The original
              design is the work of <span className="text-[var(--color-paper)]">Ziyang Hu</span> and the{" "}
              <span className="text-[var(--color-paper)]">Cozo Project Authors</span>.
            </p>
            <div className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
              <a href={UPSTREAM} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
                Original project ↗
              </a>
              <a href={`${GITHUB}/blob/main/FORK.md`} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
                FORK.md: provenance and licensing ↗
              </a>
              <a href={`${GITHUB}/blob/main/CHANGELOG-FORK.md`} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
                Changelog of divergences ↗
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ── Footer ──────────────────────────────────────── */}
      <footer className="border-t border-[var(--color-line)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-12 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <Mark size={22} />
            <span className="font-serif text-lg font-medium">mnestic</span>
            <span className="hidden font-mono text-xs text-[var(--color-paper-faint)] sm:inline">
              embedded Datalog database
            </span>
          </div>
          <div className="flex flex-wrap gap-x-7 gap-y-2">
            <Link href="/benchmarks" className="label link-grow hover:text-[var(--color-paper)]">
              Benchmarks
            </Link>
            <a href={GITHUB} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
              GitHub
            </a>
            <a href={CRATE} target="_blank" rel="noreferrer" className="label link-grow hover:text-[var(--color-paper)]">
              crates.io
            </a>
            <a href={DOCS} className="label link-grow hover:text-[var(--color-paper)]">
              Docs
            </a>
            <span className="label">MPL-2.0</span>
          </div>
        </div>
        <p className="mx-auto max-w-6xl px-6 pb-10 font-mono text-[0.68rem] leading-relaxed text-[var(--color-paper-faint)]">
          Documentation adapted from the original CozoDB docs (CC-BY-SA-4.0), with original pages for the fork&apos;s
          additions.
        </p>
      </footer>
    </>
  );
}
