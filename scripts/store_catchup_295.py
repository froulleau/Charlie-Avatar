"""One-time, exact 2.9.5 exception, including the approved tooltip correction."""
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from zipfile import ZipFile

from scripts import store

VERSION = "2.9.5"
ITEM = "lbcdgacadlnghcoihdogfgeblgakjcba"
OLD = "fcbde7c3a5b87758828805010b9a2c7726099ab5307792f78dbe5344bd617946"
NEW = "2404e623a46268c2c77f010c25f1b23f218733d6bb22eabca1a9f83d166a9bb9"
RELEASE = "45c0d11036dd1596b1c39e5117d16f9e112f944e304e737ec2ea4cfe15cbb038"


def canonical(value):
    return json.dumps(value, sort_keys=True, separators=(",", ":")).encode()


def payload(archive, *, public=False):
    with ZipFile(archive) as bundle:
        names = bundle.namelist()
        if len(set(names)) != len(names):
            raise ValueError("Entrées ZIP dupliquées.")
        result = {name: bundle.read(name) for name in names
                  if not (public and name.startswith("_metadata/"))}
    manifest = json.loads(result["manifest.json"])
    if public:
        manifest.pop("update_url", None)
    result["manifest.json"] = canonical(manifest)
    return result


def digest(files):
    return hashlib.sha256(canonical({name: hashlib.sha256(data).hexdigest()
                                    for name, data in files.items()})).hexdigest()


def verify(public, manual, candidate):
    if hashlib.sha256(Path(manual).read_bytes()).hexdigest() != RELEASE:
        raise ValueError("Release GitHub modifiée.")
    store.check_bundle(VERSION, manual, candidate)
    before, after = payload(public, public=True), payload(candidate)
    if digest(before) != OLD or digest(after) != NEW:
        raise ValueError("Empreintes du contenu public ou candidat inattendues.")
    if before.keys() != after.keys():
        raise ValueError("Fichiers ajoutés ou supprimés.")
    changed = {name for name in before if before[name] != after[name]}
    if changed != {"behavior.js", "manifest.json", "tab-mode.js"}:
        raise ValueError("Périmètre du rattrapage inattendu.")
    old_manifest, new_manifest = map(json.loads, (before["manifest.json"], after["manifest.json"]))
    if old_manifest.pop("version") != "2.9.4" or new_manifest.pop("version") != VERSION or old_manifest != new_manifest:
        raise ValueError("Manifeste modifié au-delà du numéro.")
    print("Rattrapage 2.9.5 : contenu public et candidat vérifiés.")


def check_status(status):
    live = status.get("publishedItemRevisionStatus") or {}
    channels = live.get("distributionChannels") or []
    if (status.get("itemId") != ITEM or status.get("takenDown") or status.get("warned")
            or status.get("submittedItemRevisionStatus") is not None
            or status.get("lastAsyncUploadState") not in (None, "SUCCEEDED", "UPLOAD_SUCCEEDED")
            or live.get("state") != "PUBLISHED" or not channels
            or {ch.get("crxVersion") for ch in channels} != {"2.9.4"}):
        raise RuntimeError("État Google inattendu : aucun envoi.")


def submit(archive, call):
    # Validate the exact baseline on the same initial read used by the regular submit guard.
    def guarded(method, *args):
        reply = call(method, *args)
        if method == "fetchStatus" and not guarded.checked:
            check_status(reply)
            guarded.checked = True
        return reply
    guarded.checked = False
    store.submit(VERSION, archive, guarded, automatic=True, item_id=ITEM)


def main():
    if len(sys.argv) != 2 or os.environ.get("APPROVAL") != VERSION:
        raise ValueError("Rattrapage réservé à 2.9.5.")
    publisher = os.environ["CWS_PUBLISHER_ID"]
    if os.environ.get("CWS_ITEM_ID") != ITEM or not re.fullmatch(r"[0-9a-fA-F-]{36}", publisher):
        raise ValueError("Fiche Chrome Web Store inattendue.")
    root = store.ROOT
    candidate = root / "dist/Charlie-2.9.5-Chrome-Web-Store.zip"
    verify(sys.argv[1], root / "validated/Charlie-2.9.5.zip", candidate)
    item = f"publishers/{publisher}/items/{ITEM}"
    submit(candidate.read_bytes(), lambda *args: store.request(item, *args))


if __name__ == "__main__":
    main()
