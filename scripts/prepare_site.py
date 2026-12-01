"""Prépare un artefact public à partir d'une liste explicite de fichiers autorisés.
Le dossier .runtime n'est ni versionné ni accessible dans l'artefact GitHub Pages.
"""
from pathlib import Path
from shutil import copy2, copytree

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / '.runtime' / 'site'
OUTPUT.mkdir(parents=True, exist_ok=True)
for name in ['index.html', 'destinations.html', 'sejour.html', 'tarifs.html', 'lieu.html', 'style.css', 'script.js']:
    copy2(ROOT / name, OUTPUT / name)
(OUTPUT / 'data').mkdir(exist_ok=True)
for name in ['lieux.json', 'photos.json']:
    copy2(ROOT / 'data' / name, OUTPUT / 'data' / name)
copytree(ROOT / 'assets', OUTPUT / 'assets', dirs_exist_ok=True)
(OUTPUT / '.nojekyll').write_text('', 'utf8')
print('Artefact public préparé dans .runtime/site ; aucune donnée de travail ajoutée.')
