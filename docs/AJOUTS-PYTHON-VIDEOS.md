# Cameroun Découverte — Python, vidéos et SEO

Livraison du 1 décembre 2026. Créateur : **Frederic Rayan Minlang Ngba**.

- [Site public](https://minlangrayan-ship-i.github.io/cameroun-decouverte/)
- [Préparer une sortie](https://minlangrayan-ship-i.github.io/cameroun-decouverte/preparer.html)
- [Fiche avec vidéo : la Lobé](https://minlangrayan-ship-i.github.io/cameroun-decouverte/lieux/lobe.html)
- [Commandes et maintenance](../README.md)

## Fonctionnalités livrées

Le catalogue central conserve ses **19 lieux et 20 photographies**. Les prix, sources et conditions ne sont pas dupliqués dans un second catalogue. Les nouveaux champs décrivent l’unité de calcul, les inclusions, suppléments, minimum de participants, couverture des circuits, coordonnées éventuellement vérifiées et vidéos.

**Python s’exécute avant publication**, avec sa bibliothèque standard : validation, rapport des anomalies, préparation de 11 idées de sorties, contrôle documenté de sources, archivage des propositions et décisions. GitHub Pages sert uniquement les fichiers statiques produits. Aucun serveur Python, base de données ou clé API côté visiteur.

Le préparateur combine ville, centres d’intérêt et budget partiel. Il accepte personnes, nuits et chambres ; la durée disponible reste un objectif affiché, car aucune durée de visite ou d’accès routier n’est suffisamment établie. Les étapes du parcours de Kribi suivent un ordre géographique indicatif ; aucune heure d’arrivée n’est inventée. Les critères et lieux sélectionnés sont conservés dans l’URL, y compris après actualisation.

Les calculs distinguent tarif par personne, forfait de groupe, activité et chambre-nuit. Le circuit ORTOC n’est calculé qu’à partir de cinq personnes ; ses visites incluses ne sont pas facturées deux fois. Les prix historiques restent séparés du sous-total actuel. Transport, restauration et dépenses non documentées restent explicitement exclus. Un budget total ne peut pas être garanti avec les données actuelles.

**Trois présentations YouTube** : Lobé / INFOS 237 NEWS, 31 mai 2024 ; Ekom-Nkam / Saintiche, 15 août 2021 ; palais de Foumban / TRAVEL YOURSELF AU TOUR DU MONDE, 6 mai 2025. Les métadonnées ont été contrôlées auprès de YouTube et les dates restent visibles. L’aperçu est une photo locale du lieu, clairement signalée, afin de ne contacter YouTube qu’au clic. Lecteur officiel, commandes, titre accessible, plein écran et lien externe. Le refus d’intégration de la première sélection Ekom-Nkam a été constaté réellement : la vidéo a été remplacée par une présentation dont la lecture a été vérifiée.

**Accueil animé** : véritable plan fixe d’Ekom-Nkam filmé par GuillaumeG en septembre 2013, pas une image générée ni un téléchargement YouTube. L’original sous CC BY-SA 3.0 dure 8,292 secondes ; la boucle conserve cette durée. WebM 410 Ko, MP4 614 Ko, image immédiate. Un seul format est chargé. Image fixe par défaut sur téléphone, avec réduction des animations ou économie de données déclarée ; activation volontaire possible. Pause/reprise, pause hors écran et onglet masqué, remplacement par l’image si le chargement échoue. [Source et licence](https://commons.wikimedia.org/wiki/File:Ekom_Nkam_01.webm), [crédits affichés sur le site](https://minlangrayan-ship-i.github.io/cameroun-decouverte/tarifs.html#credits-video).

**SEO** : 19 fiches statiques lisibles sans JavaScript, 24 URL dans le sitemap, titres/descriptions et aperçus sociaux spécifiques, canoniques HTTPS, données structurées et fil d’Ariane. L’ancienne route `lieu.html?id=...` fonctionne toujours. Les localisations structurées reprennent la localisation réelle ; Bertoua n’est pas déclarée comme l’adresse du parc Lobéké. L’indexation et le classement restent à la décision des moteurs.

## Contrôle des sources et limites éditoriales

Le contrôle réel a distingué trois pages accessibles avec montant détecté, dont deux propositions à examiner pour une unité non confirmée, et seize contrôles manuels. Les nombres relevés ne sont pas devenus de nouveaux prix publiés. Le rapport enregistre `editoriallyVerified: false`, la valeur publiée, la proposition et sa source. Une unité absente ou une prestation différente demande une relecture. Le suivi peut détecter une inclusion attendue disparue avec `expectedServicePattern`, mais une expression régulière ne certifie pas les prestations.

Le catalogue passe la validation sans erreur ; **15 points de suivi** signalent des montants ou unités incomplets. Les coordonnées restent `null` lorsqu’elles ne sont pas vérifiées. Il n’existe pas actuellement d’API de prix documentée pour les sources exploitées : trois extractions publiques bornées sont configurées, les autres sources restent en contrôle manuel. Aucun temps routier ni devis n’a été inventé pour compléter les données.

## Vérifications réellement exécutées

| Vérification | Résultat et périmètre |
|---|---|
| Tests Python | 15 tests : anomalies, doublons, champs manquants, dates, images, références, unités, budgets, coûts inconnus, circuit et proposition de changement sans écraser l’ancien prix |
| Concordance des calculs | Six cas comparés Python / JavaScript ; forfait de groupe, chambre-nuit, activité, tarifs historiques et circuit |
| Régression navigateur Edge | 30 scénarios existants : pages, filtres, recherche vide, 19 anciennes routes de détail, galerie, clavier, erreurs JSON, sans JavaScript et navigation mobile |
| Nouveaux parcours Edge | Préparateur et aperçu vidéo sur 1440 × 1000, 768 × 1024 et 390 × 844 ; calculs, filtres, état vide, actualisation, unités et absence de débordement |
| Accessibilité automatique | Axe sur les états desktop/tablette/mobile des pages existantes et nouvelles ; aucune violation dans ces états. Cela ne remplace pas un audit humain ou avec lecteur d’écran |
| Confidentialité vidéo | Aucune requête YouTube avant le clic ; aucun téléchargement MP4/WebM au démarrage sur mobile ou avec animations réduites |
| Fond vidéo | Lecture silencieuse réelle, pause/reprise et pause hors écran ; échec réseau simulé avec image conservée |
| YouTube | Lecteurs officiels des trois vidéos chargés ; lecture effective vérifiée pour les trois. Plein écran autorisé dans les attributs du lecteur. Refus 101 simulé : message, aperçu et lien conservés ; refus 150 réellement rencontré sur la vidéo écartée |
| SEO et chemins | 19 fiches visitées sans JavaScript ; noms, prix, JSON-LD et canoniques contrôlés. Les chemins relatifs restent compatibles avec le sous-dossier GitHub Pages |

Rapports : [régression](tests-navigateur.json), [nouveaux parcours](tests-ajouts.json), [mesures de chargement](performance-ajouts.json).

### Vérification après publication

Le [déploiement GitHub Pages](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/46718148189) a réussi pour la version applicative `4b09926`. **31 pages et fichiers de données** ont été lus sans authentification : HTTP 200, HTTPS, contenu identique à la version construite. Les deux formats vidéo et la couverture possèdent les bons types MIME et tailles ; HTTPS est imposé dans les réglages Pages. [Rapport HTTP](publication-ajouts.json).

Les **14 scénarios ciblés ont aussi réussi sur le domaine public**, dont le calcul du budget, la lecture YouTube de la Lobé, les trois lecteurs officiels disponibles, l’affichage du lecteur sur téléphone, l’activation volontaire du fond et les 19 fiches sans JavaScript. [Rapport navigateur public](tests-ajouts-public.json). Les captures des nouveaux parcours proviennent de cette vérification en ligne.

Des requêtes publicitaires internes à YouTube ont produit des erreurs CORS dans son lecteur tiers, sans empêcher la lecture finalement vérifiée. Elles sont distinguées des erreurs de l’application, qui restent absentes dans les scénarios testés. Un premier délai de test de 20 secondes était insuffisant pendant une publicité ; le contrôle a été repris avec une attente adaptée. Aucun identifiant de publicité ni URL de suivi n’est conservé dans le rapport. Le site ne contourne ni les annonces ni les commandes du lecteur officiel.

### Mesures locales de chargement

Essai dans Edge, cache neuf, débit 4 Mbit/s, latence 150 ms et processeur ralenti ×4. Accueil : LCP **1,56 s sur ordinateur**, **1,32 s sur mobile** ; CLS **0,0036** et **0,0007**. Événement de chargement : environ 2,69 s et 2,09 s. Aucun fichier vidéo téléchargé sur mobile. Ce sont des mesures locales simulées, pas des statistiques de visiteurs ni une garantie de performance réseau.

## Captures réelles

Les fichiers suivants montrent le site exécuté dans Edge, pas des maquettes générées.

| Interface | Ordinateur | Téléphone |
|---|---|---|
| Accueil | [Paysage animé](captures-ajouts/accueil-video-desktop.png) | [Accueil](captures-ajouts/accueil-mobile.png) |
| Préparateur et budget | [Ordinateur](captures-ajouts/preparer-desktop.png) | [Téléphone](captures-ajouts/preparer-mobile.png) |
| Fiche avec aperçu vidéo | [Ordinateur](captures-ajouts/video-desktop.png) | [Téléphone](captures-ajouts/video-mobile.png) |
| Lecteur officiel chargé | [Ordinateur](captures-ajouts/youtube-charge-desktop.png) | [Téléphone](captures-ajouts/youtube-charge-mobile.png) |

Les captures tablette se trouvent dans le même dossier avec le suffixe `-tablette` ; les cinq types de pages initiaux restent couverts dans [l’index existant](CAPTURES.md).

## Fichiers et exécution

Principaux changements : `scripts/catalogue.py`, `scripts/build.py`, `scripts/sections.py`, `scripts/prepare_site.py`, `scripts/serve.mjs`, `data/lieux.json`, `data/preparation.json`, `data/medias.json`, `editorial/source-watch.json`, `planner.js`, `budget.js`, `media.js`, `script.js`, `style.css`, `preparer.html`, `lieux/*.html`, les pages principales régénérées, `sitemap.xml`, `robots.txt`, les workflows, tests et README. Les photographies existantes et les sources éditoriales restent conservées ; les fichiers vidéo originaux de travail restent hors du dépôt public.

```powershell
python scripts/catalogue.py validate
python scripts/catalogue.py sources
python scripts/catalogue.py generate
python scripts/build.py
node scripts/serve.mjs
```

Ouvrir http://127.0.0.1:4189/. Les commandes d’ajout de sources, de vidéos et de décision éditoriale sont décrites dans le README. Les rapports de travail sont ignorés par Git. La publication reconstruit un artefact vide avant copie d’une liste autorisée de fichiers ; aucun cache, secret ou outil privé n’y est ajouté.

## Limites restantes

Les durées et coûts incomplets empêchent une planification horaire et un budget global fiables. Aucun nouveau tarif n’a été approuvé à la place du propriétaire. La disponibilité YouTube peut évoluer selon la vidéo, le pays ou les protections du navigateur ; le lien externe reste accessible. Les pages de villes restent des recherches filtrées existantes, sans nouvelle page autonome. Le seul arrière-plan animé est celui de l’accueil ; les pages d’informations et de tarifs restent fixes et lisibles. Un fichier `robots.txt` dans un sous-dossier GitHub Pages n’a pas l’autorité de celui situé à la racine du domaine ; le sitemap peut être soumis via une propriété Search Console autorisée.
