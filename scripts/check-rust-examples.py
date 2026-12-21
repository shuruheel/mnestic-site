"""Compile the landing page and hybrid retrieval snippets as downstream crate consumers."""
import os
from pathlib import Path
import re
import subprocess
import tempfile

docs = Path(__file__).resolve().parents[1] / "src/app/docs"
with tempfile.TemporaryDirectory(prefix="mnestic-examples-") as tmp:
    root = Path(tmp)
    (root / "Cargo.toml").write_text("""[package]
name = "mnestic-site-examples"
version = "0.1.0"
edition = "2021"
[dependencies]
mnestic = "=0.21.0"
""")
    (root / "src").mkdir()
    landing = (docs.parent / "page.tsx").read_text()
    main, = re.findall(r"`(use cozo::DbInstance;[^`]+)`", landing)
    (root / "src/main.rs").write_text(main)
    modules = []
    for path in ["fork/hybrid-retrieval", "beyond-cozoscript"]:
        text = (docs / path / "page.mdx").read_text()
        snippet, = [code for code in re.findall(r"```rust\n(.*?)\n```", text, re.S)
                    if "HybridSearch::default()" in code]
        modules.append(f"pub mod example{len(modules)} {{\n{snippet}\n}}")
    (root / "src/lib.rs").write_text("\n".join(modules))
    wrapper = os.environ.get("REMOTE_CARGO")
    cargo = [str(Path(wrapper).resolve()), str(root)] if wrapper else ["cargo"]
    subprocess.run([*cargo, "check", "-j", "2"], cwd=root, check=True)
