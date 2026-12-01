"""Cas limites métier : aucune donnée fictive n'est intégrée au catalogue public."""

import copy
from datetime import date
import importlib.util
import json
from pathlib import Path
import unittest
from unittest.mock import patch
from tempfile import TemporaryDirectory

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location(
    "catalogue", ROOT / "scripts/catalogue.py"
)
c = importlib.util.module_from_spec(spec)
spec.loader.exec_module(c)
DATA, PHOTOS = c.read(ROOT / "data/lieux.json"), c.read(ROOT / "data/photos.json")


class CatalogueTests(unittest.TestCase):
    def test_background_files_and_rights(self):
        media = c.read(ROOT / "data/medias.json")
        self.assertEqual(c.validate_media(media), [])
        media["background"]["sources"][0]["src"] = "../outside.webm"
        media["background"]["license"] = ""
        self.assertTrue(
            {"missing_media_file", "media_required"}
            <= {i["code"] for i in c.validate_media(media)}
        )

    def test_published_catalogue(self):
        self.assertFalse(
            [i for i in c.validate(DATA, PHOTOS) if i["severity"] == "error"]
        )

    def test_validation_reports_all_defects(self):
        data = copy.deepcopy(DATA)
        data["places"].append(copy.deepcopy(data["places"][0]))
        p = data["places"][0]
        p.update(name="", image="absent", checkedAt="2020-01-01")
        p["price"].update(amount=-5, unit=None, covers=["inexistant"])
        codes = {i["code"] for i in c.validate(data, PHOTOS, today=date(2026, 12, 1))}
        self.assertTrue(
            {
                "duplicate",
                "required",
                "photo_reference",
                "stale",
                "amount",
                "unit",
                "place_reference",
            }
            <= codes
        )
        photos = copy.deepcopy(PHOTOS)
        photos[0]["fichier"] = "../absent.webp"
        self.assertIn("missing_file", {i["code"] for i in c.validate(DATA, photos)})

    def test_unknown_stays_unknown(self):
        result = c.budget(DATA["places"], ["hotel", "batanga"], 2, 3)
        self.assertEqual(result["documentedSubtotal"], 0)
        self.assertTrue(all(l["amount"] is None for l in result["lines"]))
        self.assertFalse(result["complete"])

    def test_documented_person_and_historical_separated(self):
        result = c.budget(DATA["places"], ["lobe", "lobe", "nkolandom", "zoo"], 2)
        self.assertEqual(result["documentedSubtotal"], 8000)
        self.assertEqual(result["historicalReference"], 1000)
        self.assertEqual(len(result["lines"]), 3)

    def test_circuit_minimum_and_coverage(self):
        below = c.budget(DATA["places"], ["metche", "baleng"], 2)
        self.assertEqual(below["documentedSubtotal"], 0)
        self.assertEqual(below["lines"][1]["status"], "missing")
        eligible = c.budget(DATA["places"], ["metche", "baleng"], 5)
        self.assertEqual(eligible["documentedSubtotal"], 75000)
        self.assertEqual(eligible["lines"][1]["status"], "included")

    def test_group_rooms_activity_units(self):
        fixtures = []
        for pid, basis, amount in [
            ("group", "group", 3000),
            ("room", "room_night", 10000),
            ("activity", "activity", 1500),
        ]:
            fixtures.append(
                dict(
                    id=pid,
                    name=pid,
                    price=dict(
                        status="published",
                        amount=amount,
                        basis=basis,
                        unit=basis,
                        conditions="fixture",
                        kind="service",
                    ),
                )
            )
        result = c.budget(
            fixtures, ["group", "room", "activity"], people=4, nights=3, rooms=2
        )
        self.assertEqual(result["documentedSubtotal"], 64500)
        self.assertEqual(
            c.budget(fixtures, ["room"], nights=0)["lines"][0]["status"], "missing"
        )
        with self.assertRaises(ValueError):
            c.budget(fixtures, [], people=0)

    def test_preparation_does_not_duplicate_prices(self):
        prep = c.preparation(DATA)
        ids = {p["id"] for p in DATA["places"]}
        blocked = {p["id"] for p in DATA["places"] if p.get("notice")}
        for idea in prep["ideas"]:
            self.assertTrue(set(idea["placeIds"]) <= ids)
            self.assertFalse(set(idea["placeIds"]) & blocked)
            self.assertFalse(idea["durationVerified"])
            self.assertIn("accès", idea["accessWarning"])
        self.assertNotIn("amount", json.dumps(prep))

    def test_price_extraction_is_not_editorial_approval(self):
        config = dict(
            anchor="Chutes de la Lobé",
            amountPattern=r"([\d ]+) FCFA",
            expectedUnit="personne",
            unitPattern=r"/ pers",
        )
        candidate = c.detect_price(
            "<h2>Chutes de la Lobé</h2> 3 000 FCFA / pers", config
        )
        self.assertEqual(candidate["amount"], 3000)
        self.assertNotIn("verified", candidate)
        self.assertIsNone(c.detect_price("Autre activité 1000 FCFA", config))

    def test_bad_types_and_non_finite_prices(self):
        data = copy.deepcopy(DATA)
        data["places"][0].update(id=None, categories=None)
        data["places"][1]["price"].update(
            amount=float("inf"), minimumParticipants="cinq"
        )
        codes = {i["code"] for i in c.validate(data, PHOTOS)}
        self.assertTrue({"id", "type", "amount", "minimum"} <= codes)
        for value in (1.5, True):
            with self.assertRaises(ValueError):
                c.budget(DATA["places"], [], people=value)
        with self.assertRaises(ValueError):
            c.budget(DATA["places"], ["absent"])

    def test_unpriced_circuit_never_hides_another_cost(self):
        data = copy.deepcopy(DATA)
        next(p for p in data["places"] if p["id"] == "metche")["price"]["amount"] = None
        result = c.budget(data["places"], ["metche", "baleng"], people=5)
        self.assertEqual(result["lines"][1]["status"], "missing")

    def test_source_change_preserves_published_value_and_history(self):
        class Response:
            status = 200
            url = "https://example.org/prices"

            def __init__(self, value):
                self.value = value.encode()

            def __enter__(self):
                return self

            def __exit__(self, *args):
                pass

            def read(self, size):
                return self.value

            class headers:
                @staticmethod
                def get_content_charset():
                    return "utf8"

        responses = [
            Response("User-agent: *\nAllow: /"),
            Response("Chutes de la Lobé 3000 FCFA / pers"),
        ]
        watch = [
            dict(
                placeId="lobe",
                url="https://example.org/prices",
                anchor="Chutes de la Lobé",
                amountPattern=r"(\d+) FCFA",
                expectedUnit="personne",
                unitPattern="/ pers",
            )
        ]
        original = copy.deepcopy(DATA)
        with TemporaryDirectory() as folder, patch.object(
            c, "urlopen", side_effect=responses
        ):
            result = c.check_sources(DATA, watch, Path(folder) / "sources.json")[
                "results"
            ][0]
            self.assertEqual(result["state"], "potential_change")
            self.assertEqual(result["publishedPrice"]["amount"], 2500)
            self.assertEqual(result["candidate"]["amount"], 3000)
            self.assertFalse(result["editoriallyVerified"])
            self.assertEqual(result["reviewStatus"], "pending")
            self.assertEqual(len(list((Path(folder) / "history").glob("*.json"))), 1)
        self.assertEqual(DATA, original)


if __name__ == "__main__":
    unittest.main()
