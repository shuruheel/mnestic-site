"""Find everything a failing service takes down. Requires mnestic 0.21.0."""
from mnestic import CozoDbPy

db = CozoDbPy("mem", "", "{}")


def run(script, **params):
    return db.run_script(script, params, False)["rows"]


run(":create depends_on {service: String, needs: String}")
run("?[service, needs] <- $rows :put depends_on {service, needs}", rows=[
    ["auth", "postgres"],
    ["billing", "auth"],
    ["checkout", "billing"],
    ["storefront", "checkout"],
    ["search", "opensearch"],
])

affected = run("""
affected[service] := *depends_on{service, needs: $failed}
affected[service] := affected[broken], *depends_on{service, needs: broken}
?[service] := affected[service]
""", failed="postgres")

for (service,) in affected:
    print(service)
assert affected == [["auth"], ["billing"], ["checkout"], ["storefront"]]
