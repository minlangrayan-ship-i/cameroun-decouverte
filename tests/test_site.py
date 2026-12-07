"""Contrôles structurels : liens locaux, données et distinctions tarifaires sensibles."""

import json
import unittest
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, parse_qs, unquote

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "data/lieux.json").read_text("utf8"))
PHOTOS = json.loads((ROOT / "data/photos.json").read_text("utf8"))


class Links(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids, self.links, self.images = [], [], []
        self.feed(source)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a" and "href" in attrs:
            self.links.append(attrs["href"])
        if tag == "img":
            self.images.append(attrs)


class SiteTests(unittest.TestCase):
    def test_planning_has_one_canonical_entry(self):
        legacy = (ROOT / "sejour.html").read_text("utf8")
        self.assertIn('content="noindex,follow"', legacy)
        self.assertIn('src="sejour-redirect.js"', legacy)
        self.assertIn('href="preparer.html"', legacy)
        self.assertNotIn('sejour.html', (ROOT / 'sitemap.xml').read_text('utf8'))
        for folder in [ROOT, ROOT / "lieux", ROOT / "villes"]:
            for path in folder.glob("*.html"):
                if path.name != 'sejour.html':
                    self.assertNotIn('href="sejour.html', path.read_text('utf8'), str(path))
        planner = Links((ROOT / 'preparer.html').read_text('utf8'))
        for anchor in ['planner', 'adresses', 'budget-panel', 'budget-title']:
            self.assertIn(anchor, planner.ids)

    def test_links_and_anchors(self):
        files = (
            list(ROOT.glob("*.html"))
            + list((ROOT / "lieux").glob("*.html"))
            + list((ROOT / "villes").glob("*.html"))
        )
        pages = {
            p.relative_to(ROOT).as_posix(): Links(p.read_text("utf8")) for p in files
        }
        ids = {p["id"] for p in DATA["places"]}
        self.assertEqual(
            len(pages),
            8
            + len(DATA["places"])
            + len(json.loads((ROOT / "data/villes.json").read_text("utf8"))["cities"]),
        )
        for name, page in pages.items():
            self.assertEqual(len(page.ids), len(set(page.ids)), name)
            for href in page.links:
                url = urlsplit(href)
                if url.scheme:
                    self.assertEqual(url.scheme, "https", href)
                    continue
                target = unquote(url.path) or name
                self.assertFalse(target.startswith("/"), href)
                self.assertTrue((ROOT / target).is_file(), href)
                if url.fragment:
                    self.assertIn(unquote(url.fragment), pages[target].ids, href)
                if url.path == "lieu.html":
                    self.assertIn(parse_qs(url.query)["id"][0], ids)
            for image in page.images:
                self.assertIn("alt", image)
                if "src" in image:
                    self.assertTrue((ROOT / image["src"]).is_file(), image["src"])
                else:
                    self.assertEqual(image.get("id"), "gallery-image")

    def test_data_and_credits(self):
        photos = {p["id"]: p for p in PHOTOS}
        self.assertEqual(len(photos), len(PHOTOS))
        self.assertEqual(len({p["id"] for p in DATA["places"]}), len(DATA["places"]))
        cities = {p["city"] for p in DATA["places"]}
        self.assertTrue(
            {"Douala", "Yaoundé", "Kribi", "Ngaoundéré", "Bafoussam", "Bertoua"}
            <= cities
        )
        represented = {c for p in DATA["places"] for c in p["categories"]}
        self.assertEqual(represented, set(DATA["categories"]))
        for photo in PHOTOS:
            for key in [
                "author",
                "sourceUrl",
                "license",
                "licenseUrl",
                "modifications",
                "alt",
            ]:
                self.assertTrue(photo[key], (photo["id"], key))
            for key in ["fichier", "responsiveFile"]:
                self.assertTrue((ROOT / photo[key]).is_file(), photo[key])
        for place in DATA["places"]:
            self.assertIn("Cameroun", place["mapQuery"])
            if place["image"] is None:
                self.assertEqual(place["gallery"], [])
            else:
                self.assertIn(place["image"], photos)
            self.assertTrue(all(i in photos for i in place["gallery"]))
            self.assertTrue(place["sources"])
            self.assertIn(
                place["price"]["sourceUrl"], [s["url"] for s in place["sources"]]
            )
            self.assertEqual(place["price"]["currency"], "XAF")
            if place["price"]["amount"] is not None:
                self.assertTrue(place["price"]["unit"])

    def test_price_semantics(self):
        places = {p["id"]: p for p in DATA["places"]}
        self.assertIn("Circuit", places["metche"]["price"]["label"])
        self.assertIn("minimum cinq", places["metche"]["price"]["conditions"])
        self.assertIn("Grottes", places["nkolandom"]["price"]["label"])
        self.assertIn("escalade", places["nkolandom"]["price"]["conditions"].lower())
        self.assertIn("2025", places["zoo"]["price"]["label"])
        self.assertIsNone(places["hotel"]["price"]["amount"])
        self.assertIn("sud-est", places["lobeke"]["location"].lower())
        self.assertIn("pas", places["lobe"]["price"]["conditions"])


if __name__ == "__main__":
    unittest.main()
