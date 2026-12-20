import argparse
import os
import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
PUBLIC_DIR = ROOT / "public"
SRC_DIR = ROOT / "src"
BACKUP_DIR = ROOT.parent / "backup-assets-paulao"
MIN_KB = 500
MAX_DIM = 2048
WEBP_QUALITY = 82


def load_src_corpus() -> str:
    chunks = []
    for ext in ("*.ts", "*.tsx", "*.js", "*.jsx", "*.css", "*.html", "*.json"):
        for f in SRC_DIR.rglob(ext):
            try:
                chunks.append(f.read_text(encoding="utf-8", errors="ignore"))
            except OSError:
                pass
    index_html = ROOT / "index.html"
    if index_html.exists():
        chunks.append(index_html.read_text(encoding="utf-8", errors="ignore"))
    return "\n".join(chunks)


def audit_public():
    corpus = load_src_corpus()
    heavy = []
    unused = []
    total_mb = 0.0

    for f in PUBLIC_DIR.rglob("*"):
        if not f.is_file():
            continue
        size_mb = f.stat().st_size / (1024 * 1024)
        total_mb += size_mb
        rel = f.relative_to(PUBLIC_DIR).as_posix()
        name = f.name

        if size_mb * 1024 >= MIN_KB:
            heavy.append((size_mb, rel))
        if name not in corpus and rel not in corpus:
            unused.append((size_mb, rel))

    heavy.sort(reverse=True)
    unused.sort(reverse=True)

    print(f"\n=== AUDITORIA DE public/ (Total: {total_mb:.2f} MB) ===")
    print(f"\nArquivos >= {MIN_KB} KB ({len(heavy)} encontrados):")
    for mb, rel in heavy[:25]:
        print(f"  {mb:6.2f} MB  public/{rel}")

    unused_mb = sum(x[0] for x in unused)
    print(f"\nPossiveis arquivos NAO referenciados em src/ ({len(unused)} arquivos | {unused_mb:.2f} MB):")
    for mb, rel in unused[:25]:
        print(f"  {mb:6.2f} MB  public/{rel}")


def convert_pngs():
    converted = []
    saved_bytes = 0

    for png in PUBLIC_DIR.rglob("*.png"):
        size = png.stat().st_size
        if size < MIN_KB * 1024:
            continue

        rel = png.relative_to(PUBLIC_DIR)
        backup_target = BACKUP_DIR / rel
        backup_target.parent.mkdir(parents=True, exist_ok=True)
        if not backup_target.exists():
            shutil.copy2(png, backup_target)

        webp_path = png.with_suffix(".webp")
        with Image.open(png) as im:
            im.thumbnail((MAX_DIM, MAX_DIM), Image.Resampling.LANCZOS)
            im.save(webp_path, "WEBP", quality=WEBP_QUALITY, method=6)

        new_size = webp_path.stat().st_size
        saved_bytes += max(0, size - new_size)
        png.unlink()
        converted.append((rel.as_posix(), webp_path.relative_to(PUBLIC_DIR).as_posix(), size, new_size))

    print(f"\n=== CONVERSAO CONCLUIDA ({len(converted)} PNGs -> WebP) ===")
    for old_rel, new_rel, old_b, new_b in converted:
        print(f"  {old_rel} ({old_b/1024/1024:.2f} MB) -> {new_rel} ({new_b/1024:.0f} KB)")
    print(f"\nEconomia total: {saved_bytes / (1024 * 1024):.2f} MB")
    print(f"Backups preservados em: {BACKUP_DIR}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--audit", action="store_true", help="Apenas lista arquivos pesados e sem uso")
    parser.add_argument("--convert", action="store_true", help="Converte PNGs >= 500 KB para WebP com backup")
    args = parser.parse_args()

    if args.convert:
        convert_pngs()
    else:
        audit_public()