"""Read a belief at two transaction times. Requires mnestic 0.21.0."""
from mnestic import CozoDbPy

db = CozoDbPy("mem", "", "{}")


def run(script):
    return db.run_script(script, {}, False)["rows"]


run(":create beliefs {claim, vld: Validity, tt: TxTime => conf: Float}")
run("""
?[claim, vld, conf] <- [
    ['q3 pipeline is healthy', '2026-09-01T00:00:00Z', 0.35]
]
:put beliefs {claim, vld => conf}
""")

# The record was committed after June 2026 in this example.
before = run("""
?[conf] := *beliefs{claim: 'q3 pipeline is healthy', conf
                    @ (vt: '2026-09-01', tt: '2026-06-30')}
""")
current = run("""
?[conf] := *beliefs{claim: 'q3 pipeline is healthy', conf
                    @ (vt: '2026-09-01', tt: 'NOW')}
""")
print(before, current)
assert before == [] and current == [[0.35]]
print(run("::history beliefs [['q3 pipeline is healthy']]"))
