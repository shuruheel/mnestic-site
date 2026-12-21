"""Run with python recall.py after installing mnestic 0.21.0."""
from mnestic import CozoDbPy

db = CozoDbPy("mem", "", "{}")


def run(script, **params):
    return db.run_script(script, params, False)["rows"]


run(":create notes {id: String => text: String, emb: <F32;2>}")
run(":create links {from: String, to: String}")
run("::hnsw create notes:vec {dim: 2, fields: [emb], distance: L2, m: 8, ef_construction: 64}")
run("::fts create notes:fts {extractor: text, tokenizer: Simple, filters: [Lowercase]}")

# Small fixed vectors keep the example offline and reproducible.
run("?[id, text, emb] <- $rows :put notes {id => text, emb}", rows=[
    ["policy", "Retry policy", [1.0, 0.0]],
    ["fix", "Retry timeout patch", [0.8, 0.2]],
    ["logs", "Timeout logs", [0.6, 0.4]],
])
run("?[from,to] <- [['incident','fix']] :put links {from,to}")

query = {
    "relation": "notes",
    "vector_index": "vec",
    "query_vector": [1.0, 0.0],
    "fts_index": "fts",
    "query_text": "retry",
    "detailed": True,
}


def ranking():
    rows = db.hybrid_search(query)["rows"]
    matched = {}
    for key, score, signal, rank, value in rows:
        matched.setdefault(key, []).append(signal)
    results = [(key, sorted(signals)) for key, signals in matched.items()]
    for key, signals in results:
        print(key, "+".join(signals))
    return results


print("Vector and keyword")
baseline = ranking()
assert baseline == [
    ("policy", ["semantic", "text"]),
    ("fix", ["semantic", "text"]),
    ("logs", ["semantic"]),
]
query["graph_legs"] = [{
    "edge_relation": "links",
    "seeds": ["incident"],
    "max_hops": 1,
}]
print("With the incident link")
linked = ranking()
assert linked == [
    ("fix", ["graph", "semantic", "text"]),
    baseline[0],
    baseline[2],
]
