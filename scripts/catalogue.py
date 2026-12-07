"""Maintenance hors ligne : aucune exécution Python n'est requise sur GitHub Pages.

Le catalogue éditorial reste data/lieux.json. Les propositions de prix ne le modifient
jamais automatiquement. Toutes les commandes utilisent la bibliothèque standard.
"""

import argparse
from datetime import date
import hashlib
import html
import math
import json
from pathlib import Path
import re
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.robotparser import RobotFileParser

ROOT = Path(__file__).resolve().parents[1]
TODAY = date.today().isoformat()
BASES = {"person", "group", "room_night", "activity", None}
STATUSES = {"published", "historical", "reconfirm", "unknown", "quote"}


def read(path):
    return json.loads(Path(path).read_text(encoding="utf8"))


def write(path, value):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


def validate(data, photos, root=ROOT, today=None):
    """Retourne toutes les anomalies, avec chemin et identifiant, sans arrêt prématuré."""
    issues, ids = [], set()
    photo_map = {p.get("id"): p for p in photos if isinstance(p, dict)}
    today = today or date.today()

    def report(place, path, code, message, severity="error"):
        issues.append(
            dict(place=place, path=path, code=code, message=message, severity=severity)
        )

    def check_date(value, pid, path):
        try:
            checked = date.fromisoformat(value)
            age = (today - checked).days
            if age > 180:
                report(
                    pid,
                    path,
                    "stale",
                    f"Dernière vérification il y a {age} jours : contrôle éditorial requis.",
                    "warning",
                )
            if age < 0:
                report(
                    pid,
                    path,
                    "future_date",
                    "La vérification ne peut pas être datée dans le futur.",
                )
        except (ValueError, TypeError):
            report(pid, path, "date", "Date ISO AAAA-MM-JJ requise.")

    def https(value, pid, path):
        parsed = urlparse(str(value))
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username
            or parsed.password
        ):
            report(
                pid, path, "https", "Adresse HTTPS publique sans identifiants requise."
            )

    for i, p in enumerate(data.get("places", [])):
        prefix = f"places[{i}]"
        if not isinstance(p, dict):
            report(str(i), prefix, "type", "Une fiche doit être un objet JSON.")
            continue
        pid = p.get("id")
        if not isinstance(pid, str):
            report(str(i), prefix + ".id", "id", "Identifiant textuel requis.")
            pid = f"ligne-{i}"
        if pid in ids:
            report(pid, prefix + ".id", "duplicate", "Identifiant déjà utilisé.")
        ids.add(pid)
        if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", pid):
            report(
                pid,
                prefix + ".id",
                "id",
                "Identifiant URL attendu : minuscules, chiffres et tirets.",
            )
        for field in (
            "id",
            "name",
            "description",
            "city",
            "region",
            "location",
            "categories",
            "sources",
            "checkedAt",
            "mapQuery",
        ):
            if not p.get(field):
                report(
                    pid,
                    prefix + "." + field,
                    "required",
                    "Champ obligatoire absent ou vide.",
                )
        malformed = False
        for field in ("categories", "gallery", "sources", "videos"):
            if not isinstance(p.get(field), list):
                report(pid, prefix + "." + field, "type", "Liste JSON requise.")
                malformed = True
        if not isinstance(p.get("price"), dict):
            report(pid, prefix + ".price", "type", "Objet tarif requis.")
            malformed = True
        if malformed:
            continue
        for category in p.get("categories", []):
            if category not in data.get("categories", {}):
                report(
                    pid,
                    prefix + ".categories",
                    "category",
                    f"Catégorie inconnue : {category}.",
                )
        # null et une galerie vide désignent explicitement une fiche sans photo.
        if "image" not in p or (p["image"] is None and p["gallery"]):
            report(pid, prefix + ".image", "photo_reference", "Photo principale ou absence explicite requise ; galerie cohérente attendue.")
        for image in set(p.get("gallery", []) + ([p["image"]] if p.get("image") else [])):
            if image not in photo_map:
                report(
                    pid,
                    prefix + ".image",
                    "photo_reference",
                    f"Photo inconnue : {image}.",
                )
        check_date(p.get("checkedAt"), pid, prefix + ".checkedAt")
        for j, source in enumerate(p.get("sources", [])):
            https(source.get("url"), pid, f"{prefix}.sources[{j}].url")
            check_date(source.get("checkedAt"), pid, f"{prefix}.sources[{j}].checkedAt")
        price = p.get("price", {})
        for field in ("status", "currency", "conditions"):
            if not price.get(field):
                report(
                    pid,
                    prefix + ".price." + field,
                    "required",
                    "Champ de tarif obligatoire.",
                )
        amount = price.get("amount")
        if amount is not None and (
            isinstance(amount, bool)
            or not isinstance(amount, (int, float))
            or not math.isfinite(amount)
            or amount < 0
        ):
            report(
                pid,
                prefix + ".price.amount",
                "amount",
                "Montant positif ou nul, ou null si inconnu.",
            )
        if price.get("status") not in STATUSES or price.get("currency") != "XAF":
            report(
                pid,
                prefix + ".price",
                "price_status",
                "Statut reconnu et devise XAF requis.",
            )
        if price.get("basis") not in BASES:
            report(
                pid, prefix + ".price.basis", "basis", "Unité de calcul non reconnue."
            )
        if amount is not None and not price.get("unit"):
            report(
                pid,
                prefix + ".price.unit",
                "unit",
                "Un montant doit avoir une unité explicite.",
            )
        if amount is not None and price.get("sourceUrl") not in [
            s.get("url") for s in p.get("sources", [])
        ]:
            report(
                pid,
                prefix + ".price.sourceUrl",
                "price_source",
                "La source du montant doit figurer dans les sources du lieu.",
            )
        if amount is None or price.get("basis") is None:
            report(
                pid,
                prefix + ".price",
                "incomplete_price",
                "Coût non calculable : montant ou unité à confirmer.",
                "warning",
            )
        minimum = price.get("minimumParticipants", 1)
        if isinstance(minimum, bool) or not isinstance(minimum, int) or minimum < 1:
            report(
                pid,
                prefix + ".price.minimumParticipants",
                "minimum",
                "Minimum de participants supérieur ou égal à 1 requis.",
            )
        if price.get("basis") == "person" and not re.search(
            r"personne|adulte|enfant|étudiant", str(price.get("unit", ""))
        ):
            report(
                pid,
                prefix + ".price.basis",
                "unit_mismatch",
                "Un calcul par personne exige une unité par personne.",
            )
        if price.get("status") in ("unknown", "quote") and amount is not None:
            report(
                pid,
                prefix + ".price.amount",
                "unknown_amount",
                "Un prix inconnu ou sur devis doit rester null.",
            )
        coords = p.get("coordinates")
        if coords:
            try:
                valid = (
                    -90 <= coords["latitude"] <= 90
                    and -180 <= coords["longitude"] <= 180
                )
                if (
                    not valid
                    or not coords.get("sourceUrl")
                    or coords.get("status") != "verified"
                ):
                    raise ValueError()
                https(coords["sourceUrl"], pid, prefix + ".coordinates.sourceUrl")
                check_date(
                    coords.get("checkedAt"), pid, prefix + ".coordinates.checkedAt"
                )
            except (KeyError, TypeError, ValueError):
                report(
                    pid,
                    prefix + ".coordinates",
                    "coordinates",
                    "Coordonnées vérifiées et sourcées requises, sinon null.",
                )
        for video in p.get("videos", []):
            for field in (
                "youtubeId",
                "title",
                "author",
                "place",
                "description",
                "checkedAt",
            ):
                if not video.get(field):
                    report(
                        pid,
                        prefix + ".videos." + field,
                        "video_required",
                        "Métadonnée vidéo manquante.",
                    )
            if not re.fullmatch(r"[\w-]{11}", video.get("youtubeId", "")):
                report(
                    pid,
                    prefix + ".videos.youtubeId",
                    "video_id",
                    "Identifiant YouTube invalide.",
                )
            check_date(video.get("checkedAt"), pid, prefix + ".videos.checkedAt")
            if video.get("place") != p.get("id"):
                report(
                    pid,
                    prefix + ".videos.place",
                    "video_place",
                    "La vidéo doit présenter ce lieu identifié.",
                )
            if video.get("publishedAt"):
                try:
                    date.fromisoformat(video["publishedAt"])
                except (TypeError, ValueError):
                    report(
                        pid,
                        prefix + ".videos.publishedAt",
                        "date",
                        "Date de publication ISO requise ou null.",
                    )
    for p in data.get("places", []):
        if not isinstance(p, dict) or not isinstance(p.get("price"), dict):
            continue
        for ref in p["price"].get("covers", []):
            if ref not in ids:
                report(
                    p.get("id"),
                    "price.covers",
                    "place_reference",
                    f"Lieu couvert inexistant : {ref}.",
                )
    photo_ids = set()
    for photo in photos:
        if photo.get("id") in photo_ids:
            report(
                photo.get("id"),
                "photos.id",
                "duplicate_photo",
                "Identifiant photographique dupliqué.",
            )
        photo_ids.add(photo.get("id"))
        for field in (
            "id",
            "author",
            "sourceUrl",
            "license",
            "licenseUrl",
            "alt",
            "modifications",
        ):
            if not photo.get(field):
                report(
                    photo.get("id"),
                    "photos." + field,
                    "photo_required",
                    "Crédit photographique incomplet.",
                )
        for field in ("fichier", "responsiveFile"):
            rel = photo.get(field, "")
            resolved = (root / rel).resolve()
            if (
                not rel
                or not resolved.is_relative_to(root.resolve())
                or not resolved.is_file()
            ):
                report(
                    photo.get("id"),
                    "photos." + field,
                    "missing_file",
                    f"Fichier local absent ou hors du projet : {rel}.",
                )
        https(photo.get("sourceUrl"), photo.get("id"), "photos.sourceUrl")
        https(photo.get("licenseUrl"), photo.get("id"), "photos.licenseUrl")
        if photo.get("placeId") and photo["placeId"] not in ids:
            report(
                photo.get("id"),
                "photos.placeId",
                "photo_place",
                "Fiche associée inexistante.",
            )
        if photo.get("collection"):
            for field in ("caption", "locality", "region", "dateLabel", "packId"):
                if not photo.get(field):
                    report(
                        photo.get("id"),
                        "photos." + field,
                        "photo_required",
                        "Documentation de la galerie incomplète.",
                    )
            check_date(
                photo.get("rightsVerifiedAt"),
                photo.get("id"),
                "photos.rightsVerifiedAt",
            )
    return issues


def validate_media(media, root=ROOT):
    """Le paysage animé et sa couverture ont aussi des fichiers et des droits vérifiables."""
    issues = []
    video = media.get("background", {})

    def problem(path, code, message):
        issues.append(
            dict(
                place="fond-video",
                path=path,
                code=code,
                message=message,
                severity="error",
            )
        )

    for field in (
        "title",
        "author",
        "sourceUrl",
        "license",
        "licenseUrl",
        "checkedAt",
        "recordedAt",
        "modifications",
    ):
        if not video.get(field):
            problem(
                "background." + field,
                "media_required",
                "Métadonnée du média manquante.",
            )
    for field in ("sourceUrl", "licenseUrl"):
        parsed = urlparse(video.get(field, ""))
        if (
            parsed.scheme != "https"
            or not parsed.hostname
            or parsed.username
            or parsed.password
        ):
            problem("background." + field, "https", "Source et licence HTTPS requises.")
    files = [video.get("poster"), video.get("posterSmall")] + [
        s.get("src") for s in video.get("sources", [])
    ]
    for name in files:
        path = (root / str(name)).resolve()
        if not name or not path.is_relative_to(root.resolve()) or not path.is_file():
            problem(
                str(name),
                "missing_media_file",
                "Fichier média absent ou hors du projet.",
            )
    if not video.get("sources"):
        problem(
            "background.sources",
            "media_required",
            "Au moins un format vidéo local requis.",
        )
    return issues


def budget(places, selected, people=1, nights=0, rooms=1):
    """Calcul documentaire : un sous-total n'est jamais présenté comme budget complet."""
    if any(
        isinstance(v, bool) or not isinstance(v, int) for v in (people, nights, rooms)
    ) or not (1 <= people <= 100 and 0 <= nights <= 365 and 1 <= rooms <= 100):
        raise ValueError("Personnes 1–100, nuits 0–365 et chambres 1–100 attendues.")
    by_id = {p["id"]: p for p in places}
    if any(i not in by_id for i in selected):
        raise ValueError("Un lieu sélectionné est absent du catalogue.")
    chosen = [by_id[i] for i in dict.fromkeys(selected) if i in by_id]
    covered = {
        ref
        for p in chosen
        if p["price"].get("kind") == "circuit"
        and p["price"]["status"] == "published"
        and p["price"].get("amount") is not None
        and p["price"].get("basis") in BASES - {None}
        and people >= p["price"].get("minimumParticipants", 1)
        for ref in p["price"].get("covers", [])
        if ref != p["id"]
    }
    lines, total, historical = [], 0, 0
    for p in chosen:
        price = p["price"]
        line = dict(
            id=p["id"],
            name=p["name"],
            conditions=price["conditions"],
            sourceUrl=price.get("sourceUrl"),
            status="missing",
            amount=None,
        )
        if p["id"] in covered:
            line.update(
                status="included",
                explanation="Visite déjà incluse dans le circuit sélectionné ; aucun double comptage.",
            )
        elif people < price.get("minimumParticipants", 1):
            line["explanation"] = (
                f"Minimum de {price['minimumParticipants']} participants ; demander un devis pour ce groupe."
            )
        elif (
            price.get("amount") is None
            or price.get("basis") is None
            or price["status"] in ("reconfirm", "unknown", "quote")
        ):
            line["explanation"] = (
                "Montant ou unité non établis : demander confirmation au prestataire."
            )
        elif price["basis"] == "room_night" and nights == 0:
            line["explanation"] = "Renseigner le nombre de nuits et de chambres."
        else:
            multiplier = {
                "person": people,
                "group": 1,
                "activity": 1,
                "room_night": nights * rooms,
            }[price["basis"]]
            amount = price["amount"] * multiplier
            line.update(
                amount=amount,
                status=(
                    "historical" if price["status"] == "historical" else "documented"
                ),
                explanation=f"{price['amount']:,} XAF × {multiplier} ({price['unit']}).",
            )
            if price["status"] == "historical":
                historical += amount
            else:
                total += amount
        lines.append(line)
    return dict(
        currency="XAF",
        documentedSubtotal=total,
        historicalReference=historical,
        lines=lines,
        complete=False,
        excluded=[
            "Transport non chiffré",
            "Restauration non chiffrée",
            "Suppléments et dépenses sans tarif confirmé",
        ],
        warning="Sous-total documentaire, à reconfirmer. Le budget total et les temps d'accès ne sont pas établis.",
    )


def preparation(data):
    """Sélections explicables, sans inventer des coordonnées ou temps de trajet."""
    ideas = []
    for p in data["places"]:
        if p.get("notice") or p["group"] == "sejour":
            continue
        ideas.append(
            dict(
                id=p["id"],
                city=p["city"],
                placeIds=[p["id"]],
                title=p["name"],
                categories=p["categories"],
                duration="flexible",
                durationVerified=False,
                reasons=[
                    "Lieu rattaché à la ville choisie.",
                    "Les catégories correspondent aux envies sélectionnées.",
                ],
                accessWarning="Durée de visite et temps d'accès à confirmer. Cette idée ne constitue pas un itinéraire garanti.",
            )
        )
    ideas.append(
        dict(
            id="cote-kribi",
            city="Kribi",
            placeIds=["phare", "lobe", "batanga"],
            title="Du phare aux paysages du littoral",
            categories=["patrimoine", "cascade", "plage", "nature"],
            duration="journee",
            durationVerified=False,
            reasons=[
                "Un même littoral, du centre de Kribi vers le sud.",
                "Ordre géographique indicatif ; vérifier les accès localement.",
            ],
            accessWarning="Temps d'accès routiers et durée des visites non établis. Prévoir transport et organisation avec un prestataire.",
        )
    )
    canonical = json.dumps(data, sort_keys=True, ensure_ascii=False).encode()
    return dict(
        schemaVersion=1,
        catalogueHash=hashlib.sha256(canonical).hexdigest(),
        generatedAt=TODAY,
        ideas=ideas,
        methodology="Correspondance de ville et catégories ; coûts issus du catalogue. Aucune durée routière déduite d'une distance à vol d'oiseau.",
    )


def detect_price(text, config):
    """Extraction bornée à un passage éditorial identifié, jamais à toute la page."""
    plain = html.unescape(re.sub(r"<[^>]+>", " ", text))
    plain = re.sub(r"\s+", " ", plain)
    anchor = config.get("anchor", "")
    start = plain.casefold().find(anchor.casefold()) if anchor else -1
    if start < 0:
        return None
    excerpt = plain[start : start + 400]
    match = re.search(config.get("amountPattern", r"(?!)"), excerpt, re.I)
    if not match:
        return dict(excerpt=excerpt, amount=None, unitDetected=None)
    digits = re.sub(r"[^0-9]", "", match.group(1))
    return dict(
        amount=int(digits) if digits else None,
        excerpt=excerpt,
        unitDetected=(
            config.get("expectedUnit")
            if config.get("unitPattern")
            and re.search(config["unitPattern"], excerpt, re.I)
            else None
        ),
    )


def check_sources(data, watch, output):
    """HTTP et extraction sont des indices. Aucune consultation automatique n'est une validation éditoriale."""
    results = []
    by_id = {p["id"]: p for p in data["places"]}
    for config in watch:
        p = by_id[config["placeId"]]
        url = config["url"]
        entry = dict(
            placeId=p["id"],
            url=url,
            checkedAt=TODAY,
            publishedPrice=dict(p["price"]),
            editoriallyVerified=False,
            serviceVerification="manual",
            state="manual_review",
            accessible=None,
        )
        if not config.get("anchor"):
            entry["reason"] = (
                "Contrôle manuel : page sans extraction fiable configurée."
            )
            results.append(entry)
            continue
        try:
            parsed = urlparse(url)
            if parsed.scheme != "https" or parsed.username or parsed.password:
                raise ValueError("HTTPS public requis")
            robots = RobotFileParser()
            robots_url = f"https://{parsed.netloc}/robots.txt"
            try:
                with urlopen(
                    Request(
                        robots_url,
                        headers={"User-Agent": "CamerounDecouverteSourceCheck/1.0"},
                    ),
                    timeout=12,
                ) as res:
                    robots.parse(
                        res.read(512_000).decode("utf8", errors="replace").splitlines()
                    )
                if not robots.can_fetch("CamerounDecouverteSourceCheck", url):
                    entry["reason"] = (
                        "Contrôle manuel : robots.txt interdit cette consultation."
                    )
                    results.append(entry)
                    continue
            except Exception as error:
                # Un refus 404 signifie absence de règles ; les autres échecs restent manuels.
                if getattr(error, "code", None) != 404:
                    entry["reason"] = (
                        "Contrôle manuel : règles robots.txt non consultables."
                    )
                    results.append(entry)
                    continue
            with urlopen(
                Request(
                    url, headers={"User-Agent": "CamerounDecouverteSourceCheck/1.0"}
                ),
                timeout=18,
            ) as res:
                if urlparse(res.url).scheme != "https":
                    raise ValueError("Redirection non HTTPS refusée")
                raw = res.read(2_000_001)
                if len(raw) > 2_000_000:
                    raise ValueError("Page trop volumineuse pour ce contrôle")
                entry.update(
                    accessible=True,
                    httpStatus=res.status,
                    finalUrl=res.url,
                    state="accessible",
                )
                candidate = detect_price(
                    raw.decode(
                        res.headers.get_content_charset() or "utf8", errors="replace"
                    ),
                    config,
                )
            if candidate:
                entry["candidate"] = candidate
                entry["state"] = (
                    "price_detected"
                    if candidate["amount"] is not None
                    else "accessible"
                )
                entry["unitOrServiceReviewRequired"] = candidate.get(
                    "unitDetected"
                ) != p["price"].get("unit")
                # Une inclusion disparue peut changer la prestation même si le
                # nombre reste identique ; configuration explicite, puis relecture.
                service_pattern = config.get("expectedServicePattern")
                entry["serviceChangeSuspected"] = bool(
                    service_pattern
                    and not re.search(service_pattern, candidate["excerpt"], re.I)
                )
                entry["unitOrServiceReviewRequired"] |= entry["serviceChangeSuspected"]
                if candidate["amount"] is not None and (
                    candidate["amount"] != p["price"]["amount"]
                    or entry["unitOrServiceReviewRequired"]
                ):
                    entry.update(
                        state="potential_change",
                        reviewStatus="pending",
                        reason="Comparer montant, unité et prestations ; validation éditoriale obligatoire avant toute modification.",
                    )
        except Exception as error:
            entry.update(
                state="unavailable",
                accessible=False,
                reason=f"{type(error).__name__} : {str(error)[:180]}",
            )
        results.append(entry)
    report = dict(
        checkedAt=TODAY,
        notice="Accessibilité et détection ne prouvent pas l'exactitude actuelle d'un tarif.",
        results=results,
    )
    # Chaque contrôle conserve un instantané : une nouvelle collecte ne remplace
    # ni la valeur publiée, ni les propositions et décisions précédentes.
    from datetime import datetime, timezone

    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
    if Path(output).is_file():
        write(Path(output).parent / "history" / f"previous-{stamp}.json", read(output))
    write(Path(output).parent / "history" / f"sources-{stamp}.json", report)
    write(output, report)
    return report


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "command", choices=["validate", "generate", "sources", "review"]
    )
    parser.add_argument("--report", default=str(ROOT / ".runtime/reports/sources.json"))
    parser.add_argument("--place")
    parser.add_argument("--decision", choices=["approve_for_manual_edit", "reject"])
    parser.add_argument("--note")
    args = parser.parse_args()
    data = read(ROOT / "data/lieux.json")
    if args.command in ("validate", "generate"):
        issues = validate(data, read(ROOT / "data/photos.json"))
        issues.extend(validate_media(read(ROOT / "data/medias.json")))
        write(
            ROOT / ".runtime/reports/validation.json",
            dict(checkedAt=TODAY, issues=issues),
        )
        errors = [i for i in issues if i["severity"] == "error"]
        for i in issues:
            print(f"{i['severity']} | {i['place']} | {i['path']} | {i['message']}")
        print(
            f"{len(errors)} erreur(s), {len(issues) - len(errors)} point(s) de suivi."
        )
        if errors:
            raise SystemExit(1)
        if args.command == "generate":
            write(ROOT / "data/preparation.json", preparation(data))
            print("data/preparation.json généré ; aucun tarif dupliqué ou modifié.")
    elif args.command == "sources":
        report = check_sources(
            data, read(ROOT / "editorial/source-watch.json"), args.report
        )
        for row in report["results"]:
            print(row["placeId"], row["state"], row.get("reason", ""))
        print(args.report)
    else:
        if not all((args.place, args.decision, args.note)):
            parser.error("review exige --place, --decision et --note")
        report = read(args.report)
        matches = [
            r
            for r in report["results"]
            if r["placeId"] == args.place and r.get("candidate")
        ]
        if not matches:
            parser.error("Aucune proposition à examiner pour ce lieu")
        for row in matches:
            row.update(
                reviewStatus=args.decision, editorialNote=args.note, reviewedAt=TODAY
            )
        write(args.report, report)
        from datetime import datetime, timezone

        stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
        write(
            Path(args.report).parent / "history" / f"review-{args.place}-{stamp}.json",
            report,
        )
        print(
            "Décision enregistrée. Le catalogue reste inchangé : modifier la fiche explicitement après vérification de la prestation et de son unité."
        )


if __name__ == "__main__":
    main()
