"""Bloque les photos non revues. La présence de personnes reste une vérification humaine.

Une empreinte lie la décision aux fichiers examinés : changer une image ne conserve
pas silencieusement l’approbation de l’ancienne. La licence seule ne vaut pas revue.
"""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FREE_LICENSES = {
    'CC BY 2.0', 'CC BY 3.0', 'CC BY 4.0',
    'CC BY-SA 2.0', 'CC BY-SA 2.5', 'CC BY-SA 3.0', 'CC BY-SA 4.0',
    'CC0', 'Public domain',
}


def approved_images(policy):
    entries = policy['approved'] + [policy['background']]
    return {f['path'] for entry in entries for f in entry['files']}


def validate_photo_policy(root=ROOT, photos=None, policy=None, media=None):
    root = Path(root).resolve()
    read = lambda name: json.loads((root / name).read_text('utf8'))
    photos = photos if photos is not None else read('data/photos.json')
    policy = policy if policy is not None else read('editorial/photo-publication.json')
    media = media if media is not None else read('data/medias.json')
    errors = []
    approved = {p['id']: p for p in policy['approved']}
    if len(approved) != len(policy['approved']):
        errors.append('Approbations photographiques dupliquées.')
    if set(approved) != {p['id'] for p in photos}:
        errors.append('Le catalogue et les photos approuvées diffèrent : revue nécessaire.')
    for photo in photos:
        review = approved.get(photo['id'], {})
        for field in ('sourceUrl', 'license', 'licenseUrl'):
            if photo.get(field) != review.get(field):
                errors.append(f"{photo['id']}: {field} différent de la revue.")
        paths = {f['path'] for f in review.get('files', [])}
        if not {photo['fichier'], photo['responsiveFile']} <= paths:
            errors.append(f"{photo['id']}: fichiers non approuvés.")
    background = policy['background']
    for field in ('sourceUrl', 'license', 'licenseUrl'):
        if media['background'].get(field) != background.get(field):
            errors.append('La source ou licence de la couverture vidéo a changé.')
    if not {media['background']['poster'], media['background']['posterSmall']} <= {f['path'] for f in background['files']}:
        errors.append('Couverture vidéo non approuvée.')
    for entry in policy['approved'] + [background]:
        if entry.get('people') != 'none_visible' or not entry.get('reviewedAt'):
            errors.append(f"{entry.get('id', 'couverture')}: examen visuel absent.")
        if entry.get('license') not in FREE_LICENSES:
            errors.append(f"{entry.get('id', 'couverture')}: licence non libre ou inconnue.")
        for item in entry['files']:
            path = (root / item['path']).resolve()
            if not path.is_relative_to(root / 'assets/images') or not path.is_file():
                errors.append(f"Fichier photographique absent ou hors du dossier : {item['path']}")
            elif hashlib.sha256(path.read_bytes()).hexdigest() != item['sha256']:
                errors.append(f"Image modifiée depuis sa revue : {item['path']}")
    for entry in policy['excluded']:
        if entry['id'] in approved:
            errors.append(f"Photo exclue approuvée à nouveau : {entry['id']}")
        for item in entry['files']:
            if (root / item['path']).exists():
                errors.append(f"Photo retirée encore présente : {item['path']}")
    actual = {p.relative_to(root).as_posix() for p in (root / 'assets/images').rglob('*') if p.is_file()}
    if actual != approved_images(policy):
        errors.append('Des images non revues ou manquantes existent dans assets/images.')
    return errors


def require_photo_policy(root=ROOT):
    errors = validate_photo_policy(root)
    if errors:
        raise ValueError('\n'.join(errors))


if __name__ == '__main__':
    require_photo_policy()
    print('Photos : licences et décisions humaines concordantes, fichiers contrôlés.')
