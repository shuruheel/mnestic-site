// Example for src/app/docs/beyond-cozoscript (mnestic 0.22.0). Built as a binary of the
// mnestic-docs doc_check harness crate with the engine's `storage-rocksdb` feature plus
// `miette`, then run as `api_deferred <db-dir>`.
// Docs example: draining a deferred HNSW index on the host's schedule.
use cozo::DbInstance;

fn pending(db: &DbInstance) -> miette::Result<serde_json::Value> {
    let report = db.verify_hnsw_index("observation", "near", None)?;
    Ok(report.into_json()["rows"][0][8]["pending_records"].clone())
}

fn main() -> miette::Result<()> {
    let path = std::env::args().nth(1).expect("db path");
    // ---- page example starts ----
    let db = DbInstance::new("rocksdb", &path, "")?;
    db.run_default(":create observation { id: String => text: String, v: <F32; 4> }")?;
    db.run_default(
        "::hnsw create observation:near { dim: 4, dtype: F32, fields: [v], distance: Cosine,
                                         m: 16, ef_construction: 50, deferred_maintenance: true }",
    )?;

    db.set_hnsw_deferred_upkeep(false); // no background drain: this host drains itself
    db.run_default(
        "?[id, text, v] <- [['o1', 'search-service p99 hit 2.1 s during compaction', [0.6, 0.1, 0.8, 0.1]],
                            ['o2', 'Maya asked for smaller pull requests again',     [0.1, 0.9, 0.1, 0.1]],
                            ['o3', 'Compaction finished at 03:40',                   [0.7, 0.1, 0.6, 0.1]]]
         :put observation { id => text, v }",
    )?;
    println!("pending: {}", pending(&db)?);

    let n = db.drain_hnsw_pending(Some(2))?; // fold in at most 2 rows
    println!("drained {n}, pending: {}", pending(&db)?);
    let n = db.drain_hnsw_pending(None)?; // fold in everything left
    println!("drained {n}, pending: {}", pending(&db)?);

    db.set_hnsw_deferred_upkeep(true); // hand draining back to the worker
    // ---- page example ends ----
    let all = db.run_default("::hnsw verify observation:near")?;
    println!("{}", all.into_json()["rows"][0][6]);
    Ok(())
}
