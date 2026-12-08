"""Package existing source and real browser-test artifacts; never runs a server."""
from pathlib import Path
import hashlib
import json
import re
import zipfile

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "public" / "downloads"
OUTPUT.mkdir(parents=True, exist_ok=True)

source = OUTPUT / "skyforge-source.zip"
entries = []
for name in ["src", "scripts", "public/assets", "public/uploads"]:
    entries.extend(p for p in (ROOT / name).rglob("*") if p.is_file())
for name in ["package.json", "pnpm-lock.yaml", "tsconfig.json", "index.html", "README.md"]:
    path = ROOT / name
    if path.exists():
        entries.append(path)
with zipfile.ZipFile(source, "w", zipfile.ZIP_DEFLATED) as archive:
    for path in sorted(set(entries)):
        target = "skyforge/" + path.relative_to(ROOT).as_posix()
        if path.name == "index.html" and path.parent == ROOT:
            content = re.sub(r'\s*', "", path.read_text())
            archive.writestr(target, content)
        else:
            archive.write(path, target)
    # The sandbox wraps this file. Package the original config, not its wrapper.
    config = ROOT / "next.config.__siteglade_preview_base__.mjs"
    if not config.exists():
        config = ROOT / "next.config.mjs"
    if config.exists():
        archive.write(config, "skyforge/next.config.mjs")
    report = ROOT / "public" / "results" / "PRUEFBERICHT.md"
    if report.exists():
        archive.write(report, "skyforge/PRUEFBERICHT.md")

results = ROOT / "public" / "results"
artifacts = OUTPUT / "skyforge-screenshots-und-tests.zip"
with zipfile.ZipFile(artifacts, "w", zipfile.ZIP_DEFLATED) as archive:
    if results.exists():
        for path in sorted(results.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(results))

manifest = []
for path in [source, artifacts]:
    with zipfile.ZipFile(path) as archive:
        bad = archive.testzip()
        if bad:
            raise RuntimeError(f"Defekter Archiveintrag: {bad}")
        count = len(archive.namelist())
    manifest.append({
        "file": path.name, "bytes": path.stat().st_size,
        "files": count, "sha256": hashlib.sha256(path.read_bytes()).hexdigest()
    })
(OUTPUT / "manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")
print(json.dumps(manifest, indent=2))
