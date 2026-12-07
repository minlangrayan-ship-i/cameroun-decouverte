"""La sélection éditoriale ne doit ni perdre ses droits ni publier le repérage non autorisé."""

import json
import unittest
from pathlib import Path
import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import catalogue


class GalleryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.photos = json.loads((ROOT / "data/photos.json").read_text("utf8"))
        cls.data = json.loads((ROOT / "data/lieux.json").read_text("utf8"))
        cls.review = json.loads(
            (ROOT / "editorial/gallery-import.json").read_text("utf8")
        )

    def test_import_dispositions_and_excluded_files(self):
        decisions = self.review["items"]
        self.assertEqual(len(decisions), 45)
        self.assertEqual(self.review["officialPhotosNotPublished"], 75)
        selected = {p["photoId"] for p in decisions if p["status"] in {"added", "reused"}}
        actual = {
            p["id"]
            for p in self.photos
            if p.get("collection") == "Galeries_Photos_Cameroun"
        }
        self.assertEqual(actual, selected)
        excluded = {p["id"] for p in decisions if p["status"] == "deferred"}
        self.assertEqual(len(excluded), 4)
        removed = {p["photoId"] for p in decisions if p["status"] == "removed"}
        self.assertTrue(removed)
        self.assertFalse(removed & {p["id"] for p in self.photos})
        for photo in self.photos:
            self.assertNotIn(photo.get("packId"), excluded)
            self.assertNotIn("reperage_officiel", photo["fichier"])
        self.assertFalse(
            any("Apercu_Galeries" in str(p) for p in (ROOT / "assets").rglob("*"))
        )

    def test_archives_and_real_locations(self):
        photos = {p["id"]: p for p in self.photos}
        self.assertEqual(photos["waza-girafes"]["capturedYear"], 1992)
        self.assertEqual(photos["baleng-vue-3"]["capturedYear"], 1973)
        self.assertIn("sud-est", photos["lobeke-buffle"]["locality"].lower())
        self.assertIn("Végétation", photos["ekom-vue-2"]["caption"])
        self.assertIsNone(photos["kribi-lobe-vue-3"]["capturedYear"])
        # La plage avec baigneurs a été retirée, sans substitution par un autre lieu.
        self.assertNotIn("kribi-plage", photos)
        places = {p['id']: p for p in self.data['places']}
        self.assertEqual(places['batanga']['image'], 'kribi-batanga-vue-2')

    def test_missing_rights_or_wrong_place_is_detected(self):
        from copy import deepcopy

        photos = deepcopy(self.photos)
        photo = next(p for p in photos if p.get("collection"))
        photo["rightsVerifiedAt"] = "incorrect"
        photo["placeId"] = "lieu-invente"
        errors = catalogue.validate(self.data, photos)
        self.assertTrue(any(p["code"] == "photo_place" for p in errors))
        self.assertTrue(any(p["path"] == "photos.rightsVerifiedAt" for p in errors))


if __name__ == "__main__":
    unittest.main()
