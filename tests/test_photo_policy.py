"""La publication doit refuser une photo non revue, remplacée ou retirée."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from photo_policy import validate_photo_policy
import catalogue


class PhotoPolicyTests(unittest.TestCase):
    def setUp(self):
        self.photos = json.loads((ROOT / 'data/photos.json').read_text('utf8'))
        self.policy = json.loads((ROOT / 'editorial/photo-publication.json').read_text('utf8'))

    def test_published_selection_and_files_pass_review(self):
        self.assertEqual(validate_photo_policy(ROOT), [])
        self.assertEqual(len(self.photos), 29)
        self.assertEqual(len(self.policy['excluded']), 19)

    def test_unreviewed_photo_is_rejected(self):
        added = copy.deepcopy(self.photos[0])
        added['id'] = 'non-revue'
        errors = validate_photo_policy(ROOT, photos=self.photos + [added])
        self.assertTrue(any('revue' in e for e in errors))

    def test_changed_image_and_people_decision_are_rejected(self):
        self.policy['approved'][0]['files'][0]['sha256'] = '0' * 64
        self.policy['approved'][0]['people'] = 'visible'
        errors = validate_photo_policy(ROOT, policy=self.policy)
        self.assertTrue(any('modifiée' in e for e in errors))
        self.assertTrue(any('visuel absent' in e for e in errors))

    def test_credit_does_not_authorize_nonfree_license(self):
        self.photos[0]['license'] = 'Tous droits réservés'
        self.policy['approved'][0]['license'] = 'Tous droits réservés'
        errors = validate_photo_policy(ROOT, photos=self.photos, policy=self.policy)
        self.assertTrue(any('licence non libre' in e for e in errors))

    def test_places_without_photos_are_valid_and_remain_in_catalogue(self):
        data = json.loads((ROOT / 'data/lieux.json').read_text('utf8'))
        self.assertEqual(len(data['places']), 19)
        missing = {p['id'] for p in data['places'] if p['image'] is None}
        self.assertEqual(missing, {'zoo', 'bertoua', 'hotel', 'restaurant', 'mall', 'foumban', 'phare'})
        self.assertFalse(any(e['severity'] == 'error' for e in catalogue.validate(data, self.photos)))

    def test_removed_files_are_not_referenced_by_public_sources(self):
        files = list(ROOT.glob('*.html')) + list((ROOT / 'lieux').glob('*.html')) + list((ROOT / 'villes').glob('*.html')) + list((ROOT / 'data').glob('*.json')) + list(ROOT.glob('*.js')) + [ROOT / 'style.css']
        public_text = '\n'.join(p.read_text('utf8') for p in files)
        for entry in self.policy['excluded']:
            for item in entry['files']:
                self.assertNotIn(item['path'], public_text, entry['id'])

    def test_missing_photo_has_no_unrelated_social_image(self):
        data = json.loads((ROOT / 'data/lieux.json').read_text('utf8'))
        for place in data['places']:
            if place['image'] is None:
                source = (ROOT / 'lieux' / (place['id'] + '.html')).read_text('utf8')
                self.assertIn('Sans photographie publiée', source)
                self.assertNotIn('property="og:image"', source)


if __name__ == '__main__':
    unittest.main()
