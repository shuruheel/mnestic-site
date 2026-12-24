// Example for src/app/docs/beyond-cozoscript (mnestic 0.22.0). Built as a binary of the
// mnestic-docs doc_check harness crate with the engine's `storage-rocksdb` feature plus
// `miette`, then run as `api_conflict <db-dir>` (add `retry` to use put_with_retry).
// Docs example: retrying tx::conflict on RocksDB with concurrent writers.
use std::collections::BTreeMap;
use std::sync::atomic::{AtomicUsize, Ordering};
use std::sync::Arc;
use std::time::Duration;

use cozo::{is_tx_conflict, DataValue, DbInstance, NamedRows, ScriptMutability};
use miette::Diagnostic;

static FIRST: std::sync::Mutex<Option<String>> = std::sync::Mutex::new(None);
static RETRIES: AtomicUsize = AtomicUsize::new(0);

// ---- page example starts ----
/// Run a write script, retrying it a bounded number of times when it loses a
/// race with a concurrent writer. The engine never retries by itself.
fn put_with_retry(
    db: &DbInstance,
    script: &str,
    params: BTreeMap<String, DataValue>,
) -> miette::Result<NamedRows> {
    let mut backoff = Duration::from_millis(2);
    for _ in 0..5 {
        match db.run_script(script, params.clone(), ScriptMutability::Mutable) {
            Err(err) if is_tx_conflict(&err) => {
                record(&err);
                std::thread::sleep(backoff);
                backoff *= 2;
            }
            other => return other,
        }
    }
    db.run_script(script, params, ScriptMutability::Mutable)
}
// ---- page example ends ----

fn record(err: &miette::Report) {
    RETRIES.fetch_add(1, Ordering::Relaxed);
    let mut f = FIRST.lock().unwrap();
    if f.is_none() {
        let code = err.code().map(|c| c.to_string());
        let help = err.help().map(|c| c.to_string());
        *f = Some(format!("Display: {err}\ncode: {code:?}\nhelp: {help:?}"));
    }
}

fn main() -> miette::Result<()> {
    let path = std::env::args().nth(1).expect("db path");
    let retry = std::env::args().nth(2).as_deref() == Some("retry");
    let db = Arc::new(DbInstance::new("rocksdb", &path, "")?);
    db.run_default(":create obs { id: Int => v: <F32; 8> }")?;
    db.run_default(
        "::hnsw create obs:near { dim: 8, dtype: F32, fields: [v], distance: L2, m: 16, ef_construction: 50 }",
    )?;
    let failures = Arc::new(AtomicUsize::new(0));
    let conflicts = Arc::new(AtomicUsize::new(0));
    let mut hs = vec![];
    for t in 0..8u64 {
        let db = db.clone();
        let failures = failures.clone();
        let conflicts = conflicts.clone();
        hs.push(std::thread::spawn(move || {
            let mut s = t.wrapping_mul(0x9E37_79B9_7F4A_7C15) | 1;
            for _ in 0..200 {
                s ^= s << 13; s ^= s >> 7; s ^= s << 17;
                let key = (s % 256) as i64;
                let v: Vec<DataValue> = (0..8).map(|i| DataValue::from(((s >> i) % 1000) as f64 / 1000.0)).collect();
                let params = BTreeMap::from([
                    ("id".to_string(), DataValue::from(key)),
                    ("v".to_string(), DataValue::List(v)),
                ]);
                let script = "?[id, v] <- [[$id, $v]] :put obs { id => v }";
                let res = if retry {
                    put_with_retry(&db, script, params)
                } else {
                    db.run_script(script, params, ScriptMutability::Mutable)
                };
                if let Err(e) = res {
                    failures.fetch_add(1, Ordering::Relaxed);
                    if is_tx_conflict(&e) {
                        conflicts.fetch_add(1, Ordering::Relaxed);
                        record(&e);
                    } else {
                        eprintln!("other error: {e:?}");
                    }
                }
            }
        }));
    }
    for h in hs { h.join().unwrap(); }
    println!("mode={} failed={} of which tx::conflict={} retries={}",
        if retry {"retry"} else {"plain"},
        failures.load(Ordering::Relaxed), conflicts.load(Ordering::Relaxed), RETRIES.load(Ordering::Relaxed));
    if let Some(f) = FIRST.lock().unwrap().as_ref() { println!("{f}"); }
    let v = db.run_default("::hnsw verify obs:near")?;
    println!("verify: {}", v.into_json()["rows"][0][6]);
    Ok(())
}
