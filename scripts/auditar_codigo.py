import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC_DIR = ROOT / "src"

ALLOC_PATTERN = re.compile(
    r"\bnew\s+THREE\.(Vector2|Vector3|Vector4|Matrix4|Quaternion|Color|Raycaster|Box3|Euler)\b"
)
REMOVE_PATTERN = re.compile(r"\.remove\s*\(")
CONSOLE_PATTERN = re.compile(r"\bconsole\.(log|debug|warn)\s*\(")


def audit():
    ts_files = list(SRC_DIR.rglob("*.ts")) + list(SRC_DIR.rglob("*.tsx"))
    full_corpus = ""
    contents = {}

    for f in ts_files:
        txt = f.read_text(encoding="utf-8", errors="ignore")
        contents[f] = txt
        full_corpus += f"\n{txt}"

    print(f"=== AUDITORIA DE CODIGO ({len(ts_files)} arquivos em src/) ===\n")

    orphans = []
    entry_names = {"main", "index", "App", "vite-env.d"}
    for f in ts_files:
        stem = f.stem
        if stem in entry_names or f.name.endswith(".d.ts"):
            continue
        matches = re.findall(rf"['\"].*/{re.escape(stem)}(?:\.tsx?|\.js)?['\"]|['\"]\./{re.escape(stem)}['\"]", full_corpus)
        if not matches:
            orphans.append((f.stat().st_size / 1024, f.relative_to(ROOT).as_posix()))

    orphans.sort(reverse=True)
    print(f"[1] Possiveis arquivos NAO importados ({len(orphans)}):")
    for kb, rel in orphans[:20]:
        print(f"    {kb:7.1f} KB  {rel}")

    print("\n[2] Ocorrencias de new THREE.* em src/scene/ (revisar se estao dentro de update/loop):")
    alloc_hits = []
    for f, txt in contents.items():
        if "scene" not in f.parts:
            continue
        count = len(ALLOC_PATTERN.findall(txt))
        if count > 0:
            alloc_hits.append((count, f.relative_to(ROOT).as_posix()))
    alloc_hits.sort(reverse=True)
    for count, rel in alloc_hits[:15]:
        print(f"    {count:4d}x  {rel}")

    print("\n[3] Ocorrencias de .remove( em src/scene/:")
    for f, txt in contents.items():
        if "scene" not in f.parts:
            continue
        lines = [i + 1 for i, line in enumerate(txt.splitlines()) if REMOVE_PATTERN.search(line)]
        if lines:
            print(f"    {f.relative_to(ROOT).as_posix()}: linhas {lines[:10]}")

    total_logs = sum(len(CONSOLE_PATTERN.findall(txt)) for txt in contents.values())
    print(f"\n[4] Total de console.log/debug/warn em src/: {total_logs}")


if __name__ == "__main__":
    audit()
