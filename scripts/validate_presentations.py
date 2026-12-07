"""Contrôle des correspondances éditoriales et des URL, sans appeler TikTok à la construction."""

from datetime import date
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def validate_presentations(registry, catalogue, photos):
    errors = []
    cities = {c["id"]: c for c in registry["cities"]}
    videos = {v["id"]: v for v in registry["videos"]}
    places = {p["id"]: p for p in catalogue["places"]}
    photo_ids = {p["id"] for p in photos}
    if len(cities) != len(registry["cities"]):
        errors.append("Identifiants de ville dupliqués.")
    if len(videos) != len(registry["videos"]):
        errors.append("Identifiants vidéo dupliqués.")
    if {c["name"] for c in cities.values()} != {p["city"] for p in places.values()}:
        errors.append(
            "Les pages de ville doivent correspondre aux villes du catalogue."
        )
    for city in cities.values():
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", city["id"]):
            errors.append(city["id"] + ": identifiant de ville invalide.")
        if "image" not in city or (city["image"] is not None and city["image"] not in photo_ids):
            errors.append(city["id"] + ": photographie absente.")
        for id in city["youtubePlaces"]:
            if (
                id not in places
                or places[id]["city"] != city["name"]
                or not places[id]["videos"]
            ):
                errors.append(city["id"] + ": fiche YouTube sans correspondance.")
        for id in city["tiktokIds"]:
            if (
                id not in videos
                or videos[id].get("scope") != "city"
                or videos[id].get("cityId") != city["id"]
            ):
                errors.append(
                    city["id"]
                    + ": vidéo non vérifiée pour cette ville ; une présentation générale ne suffit pas."
                )
        for id in city.get("relatedTiktokIds", []):
            if (
                id not in videos
                or videos[id].get("scope") not in {"place", "region"}
                or city["id"] not in videos[id].get("relatedCityIds", [])
            ):
                errors.append(city["id"] + ": contexte régional non documenté.")
    post_ids = set()
    for video in videos.values():
        prefix = video["id"] + ": "
        for field in [
            "postId",
            "title",
            "author",
            "authorHandle",
            "authorUrl",
            "publishedAt",
            "checkedAt",
            "description",
            "durationSeconds",
            "scope",
            "locationLabel",
            "region",
        ]:
            if not video.get(field):
                errors.append(prefix + "champ manquant " + field)
        if not re.fullmatch(r"\d{18,20}", str(video.get("postId", ""))):
            errors.append(prefix + "identifiant TikTok invalide.")
        if video.get("postId") in post_ids:
            errors.append(prefix + "publication TikTok dupliquée.")
        post_ids.add(video.get("postId"))
        handle = video.get("authorHandle", "")
        if not re.fullmatch(r"[A-Za-z0-9_.]{1,30}", handle):
            errors.append(prefix + "identifiant auteur invalide.")
        if (
            video.get("url")
            != f'https://www.tiktok.com/@{handle}/video/{video.get("postId")}'
        ):
            errors.append(prefix + "URL canonique TikTok incorrecte.")
        if video.get("authorUrl") != f"https://www.tiktok.com/@{handle}":
            errors.append(prefix + "profil auteur incorrect.")
        if video.get("poster") is not None and video.get("poster") not in photo_ids:
            errors.append(prefix + "aperçu local absent.")
        for field in ["publishedAt", "checkedAt"]:
            try:
                if date.fromisoformat(video[field]) > date.today():
                    errors.append(prefix + field + " dans le futur.")
            except (KeyError, TypeError, ValueError):
                errors.append(prefix + field + " incorrecte.")
        if video.get("scope") == "city" and (
            video.get("cityId") not in cities or not video.get("locationEvidence")
        ):
            errors.append(prefix + "correspondance géographique non documentée.")
        if video.get("scope") == "country" and video.get("cityId") is not None:
            errors.append(prefix + "une vidéo nationale ne désigne pas une ville.")
        if video.get("scope") not in {"country", "city", "region", "place"}:
            errors.append(prefix + "portée géographique inconnue.")
        if video.get("scope") in {"place", "region"} and (
            video.get("cityId") is not None or not video.get("locationEvidence")
        ):
            errors.append(prefix + "lieu ou région insuffisamment documenté.")
        if (
            not isinstance(video.get("durationSeconds"), int)
            or video["durationSeconds"] <= 0
        ):
            errors.append(prefix + "durée incorrecte.")
        for source in video.get("locationSources", []):
            if not source.get("url", "").startswith("https://") or not source.get(
                "label"
            ):
                errors.append(prefix + "source géographique incorrecte.")
            try:
                date.fromisoformat(source["checkedAt"])
            except (KeyError, ValueError, TypeError):
                errors.append(prefix + "date de source incorrecte.")
        for city_id in video.get("relatedCityIds", []):
            if (
                video.get("scope") not in {"place", "region"}
                or city_id not in cities
                or video["id"] not in cities[city_id].get("relatedTiktokIds", [])
            ):
                errors.append(prefix + "rattachement régional incohérent.")
    for id in registry["homeVideos"]:
        if id not in videos or videos[id].get("scope") != "country":
            errors.append("Accueil : présentation nationale manquante ou incorrecte.")
    library = registry.get("libraryVideos", [])
    if len(library) != len(set(library)) or set(library) != set(videos):
        errors.append("Bibliothèque vidéo : références manquantes ou dupliquées.")
    for id in registry.get("homeDiscoveryVideos", []):
        if id not in videos or videos[id].get("scope") != "place":
            errors.append("Accueil : escale vidéo sans lieu identifié.")
    return errors


if __name__ == "__main__":
    errors = validate_presentations(
        *(
            json.loads((ROOT / path).read_text("utf8"))
            for path in ["data/villes.json", "data/lieux.json", "data/photos.json"]
        )
    )
    for error in errors:
        print(error)
    print(f"{len(errors)} erreur(s) de correspondance des présentations.")
    raise SystemExit(bool(errors))
