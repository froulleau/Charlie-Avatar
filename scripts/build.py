"""Check the extension and build a reproducible installation archive."""

import hashlib
import json
import re
import subprocess
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "extension"
DIST = ROOT / "dist"


def package_files():
    files = []
    for path in sorted(SOURCE.rglob("*")):
        if path.is_symlink():
            raise ValueError(f"Unexpected symlink: {path}")
        if path.is_dir() or path.name == ".DS_Store":
            continue
        if path.suffix not in {".js", ".css", ".json", ".html", ".txt", ".webp", ".png", ".woff"}:
            raise ValueError(f"Unexpected file: {path}")
        files.append(path)
    return files


def main():
    manifest = json.loads((SOURCE / "manifest.json").read_text(encoding="utf-8"))
    version = manifest["version"]
    if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
        raise ValueError("Expected version X.Y.Z")
    if manifest["manifest_version"] != 3:
        raise ValueError("Expected Manifest V3")
    files = package_files()
    required = [manifest["background"]["service_worker"], *manifest["icons"].values()]
    for group in manifest["content_scripts"]:
        required.extend(group["js"])
        required.extend(group.get("css", []))
    for relative in required:
        if SOURCE / relative not in files:
            raise FileNotFoundError(relative)
    for path in files:
        if path.suffix == ".js":
            subprocess.run(["node", "--check", str(path)], check=True)
    subprocess.run(["node", "--test"], cwd=ROOT, check=True)

    DIST.mkdir(exist_ok=True)
    name = f"Charlie-{version}"
    for store in (False, True):
        # The manual install has a containing directory. The store reads
        # manifest.json at the archive root and needs no install guide.
        archive = DIST / (f"{name}-Chrome-Web-Store.zip" if store else f"{name}.zip")
        with ZipFile(archive, "w") as bundle:
            for path in files:
                relative = path.relative_to(SOURCE).as_posix()
                if store and relative == "LIRE-MOI.txt":
                    continue
                entry = ZipInfo(relative if store else f"{name}/{relative}")
                entry.external_attr = 0o100644 << 16
                bundle.writestr(entry, path.read_bytes(), compress_type=ZIP_DEFLATED)
        with ZipFile(archive) as bundle:
            key = "manifest.json" if store else f"{name}/manifest.json"
            if bundle.testzip() or json.loads(bundle.read(key)) != manifest:
                raise RuntimeError("Invalid archive")
            count = len(bundle.namelist())
        digest = hashlib.sha256(archive.read_bytes()).hexdigest()
        archive.with_suffix(".zip.sha256").write_text(f"{digest}  {archive.name}\n", encoding="ascii")
        print(f"{archive.name} ({count} files)  {digest}")


if __name__ == "__main__":
    main()
