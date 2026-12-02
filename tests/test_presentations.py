"""Éviter de présenter un montage national comme une vidéo spécifique d’une ville."""

from pathlib import Path
import json, sys, unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
from validate_presentations import validate_presentations


class PresentationTests(unittest.TestCase):
    def setUp(self):
        self.registry, self.catalogue, self.photos = [
            json.loads((ROOT / path).read_text("utf8"))
            for path in ["data/villes.json", "data/lieux.json", "data/photos.json"]
        ]

    def test_published_registry(self):
        self.assertEqual(
            validate_presentations(self.registry, self.catalogue, self.photos), []
        )

    def test_country_video_is_not_a_city_video(self):
        self.registry["cities"][0]["tiktokIds"] = [self.registry["homeVideos"][0]]
        self.assertTrue(
            any(
                "non vérifiée pour cette ville" in e
                for e in validate_presentations(
                    self.registry, self.catalogue, self.photos
                )
            )
        )

    def test_untrusted_or_tracking_link_is_rejected(self):
        self.registry["videos"][0]["url"] = "https://example.com/redirect"
        self.assertTrue(
            any(
                "URL canonique" in e
                for e in validate_presentations(
                    self.registry, self.catalogue, self.photos
                )
            )
        )

    def test_missing_city_evidence_is_rejected(self):
        video = self.registry["videos"][0]
        video["scope"] = "city"
        video["cityId"] = self.registry["cities"][0]["id"]
        self.assertTrue(
            any(
                "géographique non documentée" in e
                for e in validate_presentations(
                    self.registry, self.catalogue, self.photos
                )
            )
        )


if __name__ == "__main__":
    unittest.main()
