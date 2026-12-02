# Un parcours pour préparer son séjour

## Rôle de chaque page

- **Destinations** conserve les 19 lieux du catalogue et ses filtres combinés. Elle sert à découvrir et à ouvrir les fiches détaillées.
- **Préparer mon séjour** rassemble les idées de visites, les adresses pratiques et une sélection commune pour comprendre les coûts. Un parcours en trois étapes permet de rejoindre directement les visites, les adresses ou le budget.
- **Séjour & sorties** ne constitue plus un deuxième catalogue. `sejour.html` redirige avec `location.replace` vers `preparer.html#adresses`. La ville est conservée, `categorie` devient `envie`, `q` devient `adresse`, les sélections et quantités compatibles sont préservées. Sans JavaScript, un lien explicite mène à la nouvelle page. Il s’agit d’une redirection dans le navigateur, pas d’une réponse HTTP 301 de GitHub Pages.

La navigation commune, l’accueil et le pied de page pointent directement sur la nouvelle page. L’ancienne adresse est `noindex,follow`, son canonical pointe sur le préparateur, et elle est retirée du sitemap.

## Ce qui fonctionne

Le catalogue unique `data/lieux.json` reste la source des adresses et des tarifs. Les quatre fiches autrefois présentées dans Séjour sont conservées : Akwa Palace, tables de Kribi, Douala Grand Mall et bois Sainte-Anastasie.

Les adresses sont filtrées par ville, envies et texte (insensible aux accents et à la casse). Chaque adresse ouvre sa fiche et peut être ajoutée à la même sélection que les visites. Ajout, retrait, compteur, état vide, réinitialisation et rechargement d’un lien partagé sont testés. Un changement de critères ne supprime pas les lieux déjà sélectionnés.

Sans ville choisie, trois idées sont affichées initialement ; un bouton permet de consulter les autres. Choisir une ville affiche ses idées. Les adresses suivent les critères du séjour ; elles ne sont pas filtrées par un prix inconnu. Les frais non établis restent explicitement à confirmer. Sans prestation calculable, le budget indique « Montants à confirmer », plutôt qu’un montant nul qui pourrait suggérer la gratuité.

Le calcul conserve les règles existantes : personnes, nuits, chambres, minimum de participants, circuits inclus et absence de double comptage. Le préparateur ne réserve rien et ne garantit ni un budget complet ni les temps de trajet.

## Fichiers principaux

- `scripts/build.py` : navigation, catalogue unique, redirection et métadonnées.
- `scripts/sections.py` : structure du préparateur et adresses générées.
- `planner.js` : critères, sélection partagée, affichage progressif et budget.
- `sejour-redirect.js` : conservation des anciens liens.
- `script.js` : retrait de la branche destinée à l’ancien catalogue.
- `style.css` : étapes de préparation et liste d’adresses adaptables.
- `scripts/prepare_site.py` : inclusion du script de redirection dans l’artefact public.
- Les pages HTML et `sitemap.xml` sont régénérés ; les données et photographies sont conservées.

## Vérification

```powershell
python scripts/build.py
python -m unittest discover -s tests -q
node tests/budget.mjs
node tests/browser.mjs
node tests/planning.mjs
python scripts/validate_presentations.py
python scripts/prepare_site.py
```

Les tests navigateur utilisent Microsoft Edge sur cet ordinateur. Les résultats se trouvent dans `tests-sejour.json` (local) et `tests-sejour-public.json` (site publié), et les captures réelles dans `captures-sejour/`. Trois dimensions sont couvertes : 1440 × 1000, 768 × 1024 et 390 × 844. L’analyse axe est un contrôle automatisé ciblé et ne vaut pas certification complète d’accessibilité.

Les essais vérifient également le catalogue complet, le menu mobile, la consultation sans JavaScript et une indisponibilité JSON simulée avec maintien des liens d’adresses.

## Résultats du 2 décembre 2026

- 23 tests Python réussis et 6 cas de budget comparés entre Python et JavaScript.
- 30 scénarios de régression dans Edge ; aucune erreur JavaScript, aucune ressource locale manquante et aucune violation axe dans les 15 états contrôlés.
- 8 scénarios ciblés réussis en local, puis les mêmes 8 sur le site public. Les trois dimensions passent l’analyse axe sans violation détectée.
- 43 pages et ressources publiques contrôlées en HTTPS, sans connexion : contenus identiques à la version locale. Résultats dans [publication-sejour.json](publication-sejour.json).
- Déploiement GitHub Pages terminé avec succès pour le commit `9a87813fe467290505cdb87cf8ad4fd32c67c12f` : [exécution de publication](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/46865782142).

Accès : [Destinations](https://minlangrayan-ship-i.github.io/cameroun-decouverte/destinations.html) et [Préparer mon séjour](https://minlangrayan-ship-i.github.io/cameroun-decouverte/preparer.html).

Captures réelles de la version publique :

| Vue | Ordinateur | Téléphone | Tablette |
| --- | --- | --- | --- |
| Introduction | [Capture](captures-sejour/introduction-desktop.jpg) | [Capture](captures-sejour/introduction-mobile.jpg) | [Capture](captures-sejour/introduction-tablette.jpg) |
| Adresse ajoutée | [Capture](captures-sejour/adresses-desktop.jpg) | [Capture](captures-sejour/adresses-mobile.jpg) | [Capture](captures-sejour/adresses-tablette.jpg) |
| Page entière | [Capture](captures-sejour/preparer-desktop.jpg) | [Capture](captures-sejour/preparer-mobile.jpg) | [Capture](captures-sejour/preparer-tablette.jpg) |
