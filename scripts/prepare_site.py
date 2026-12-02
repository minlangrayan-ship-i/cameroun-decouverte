"""Prépare un artefact public à partir d'une liste explicite de fichiers autorisés.
Le dossier .runtime n'est ni versionné ni accessible dans l'artefact GitHub Pages.
"""

from pathlib import Path
from shutil import copy2, copytree, rmtree

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / ".runtime" / "site"
# Repartir d'un artefact vide empêche la republication d'un ancien fichier retiré.
if OUTPUT.resolve().parent != (ROOT / ".runtime").resolve() or OUTPUT.is_symlink():
    raise RuntimeError("Le dossier de publication doit rester dans .runtime/site.")
if OUTPUT.exists():
    rmtree(OUTPUT)
OUTPUT.mkdir(parents=True, exist_ok=True)
for name in [
    "index.html",
    "destinations.html",
    "sejour.html",
    "sejour-redirect.js",
    "tarifs.html",
    "lieu.html",
    "preparer.html",
    "galerie.html",
    "videos.html",
    "sitemap.xml",
    "robots.txt",
    "style.css",
    "script.js",
    "media.js",
    "gallery.js",
    "tiktok.js",
    "video-library.js",
    "planner.js",
    "budget.js",
]:
    copy2(ROOT / name, OUTPUT / name)
(OUTPUT / "data").mkdir(exist_ok=True)
for name in ["lieux.json", "photos.json", "preparation.json", "medias.json", "villes.json"]:
    copy2(ROOT / "data" / name, OUTPUT / "data" / name)
copytree(ROOT / "assets", OUTPUT / "assets", dirs_exist_ok=True)
copytree(ROOT / "lieux", OUTPUT / "lieux", dirs_exist_ok=True)
copytree(ROOT / "villes", OUTPUT / "villes", dirs_exist_ok=True)
(OUTPUT / ".nojekyll").write_text("", "utf8")
print("Artefact public préparé dans .runtime/site ; aucune donnée de travail ajoutée.")
