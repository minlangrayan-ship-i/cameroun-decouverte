# Bilan de la refonte — 1 décembre 2026

## Projet et conservation

Projet repris dans `Documents/TP BASE DU WEB/Projet Tourisme Cameroun`. Une sauvegarde complète de la version initiale est conservée à côté du projet dans `Sauvegarde Tourisme Cameroun 20261201-160018`. Le commit initial `8c8013d` conserve les cinq fichiers d'origine avant la refonte.

L'examen initial a trouvé une page Destinations absente : son HTML avait été ajouté après la fermeture d'`index.html`, avec des délimiteurs Markdown. Les images référencées n'existaient pas dans le dossier. La refonte remet en place des pages séparées et des ressources réelles.

## Modifications livrées

- Accueil immersif : chutes de la Lobé, grand titre CAMEROUN, navigation intégrée, deux aperçus décalés, recherche flottante, six villes, sélection de lieux, huit envies et grand paysage Ekom-Nkam.
- Catalogue et Séjour : recherches combinées, compteur, état vide, réinitialisation et critères partageables dans l'URL.
- Fiche réutilisable `lieu.html?id=...` : présentation, photo, localisation, activités, points pratiques, tarif, source, carte et suggestions. Cas absent/inconnu traité.
- Galerie native avec agrandissement, commandes clavier et tactiles, fermeture et restitution du focus.
- Tableau de tarifs, sources datées, crédits photographiques et présentation du créateur.
- Responsive ordinateur/tablette/téléphone, menu mobile, focus visibles, liens d'évitement, labels, réduction des animations et polices locales.
- Architecture statique compatible avec un sous-dossier GitHub Pages. HTML généré depuis les données centrales ; CSS et JavaScript séparés, sans framework runtime ni Bootstrap.
- Documentation, tests, serveur local sans dépendance, préparation d'un artefact public et workflow de déploiement.

Fichiers principaux : `index.html`, `destinations.html`, `sejour.html`, `tarifs.html`, `lieu.html`, `style.css`, `script.js`, `data/lieux.json`, `data/photos.json`, `assets/`, `scripts/`, `tests/`, `.github/workflows/deploy.yml`, `README.md`, `design-qa.md` et `docs/`.

## Contenu

**19 lieux, 20 photographies identifiées et créditées**, six villes principales conservées et 13 catégories représentées. Les villes environnantes sont nommées réellement, sans déplacer leurs sites dans les six villes d'entrée.

Sept ajouts à la sélection initiale : lac Baleng, palais royal de Foumban, chutes d'Ekom-Nkam, mont Cameroun, phare de Kribi, jardin botanique de Limbé et bois Sainte-Anastasie.

Les anciennes fiches utiles sont conservées : Lobé, Grand Batanga, Méfou, Mvog-Betsi, mont Ngaoundéré, Métché, Lobéké, cathédrale de Bertoua, Nkolandom, Akwa Palace, restauration à Kribi et Douala Grand Mall.

Les sources permettent selon les cas de confirmer une offre commerciale, une caractéristique patrimoniale ou seulement l'identification du lieu photographié. Elles ne constituent pas une visite sur place. Les horaires, accès et services non vérifiés ne sont pas inventés. Les tables de Kribi sont une entrée documentaire sur des restaurants photographiés, sans nom commercial ou adresse de réservation inventés.

## Tarifs et localisations sensibles

| Sujet | Traitement |
|---|---|
| Lobé | 2 500 FCFA/personne : prestation de Kribi Paradise, pas un billet officiel. Source tarifaire distincte de l'UNESCO. |
| Grand Batanga | 6 000 FCFA : unité et inclusions insuffisamment détaillées par le prestataire ; réserve visible. |
| Métché | Circuit ORTOC dès 15 000 FCFA/personne, minimum cinq personnes, visites et guide ; transport à confirmer. Ce n'est pas le billet des seules chutes. |
| Nkolandom | Grottes à 1 500 FCFA/personne, étudiants/élèves à 1 000 FCFA ; escalade non comprise dans ce relevé. |
| Mvog-Betsi | 500 FCFA/adulte, repère d'un article d'août 2025, à reconfirmer. |
| Akwa Palace | Ancien montant de 75 000 FCFA/nuit non reconfirmé dans l'offre actuelle consultable : « Tarif à confirmer ». L'historique original reste conservé. |
| Lobéké | Sud-est, Boumba-et-Ngoko ; Bertoua est une étape d'accès. Séjour sur devis. |
| Autres lieux | Montant inconnu indiqué comme tel ; pas d'équivalence avec gratuité. |

Les recommandations de déplacement sont reliées à leur source actuelle dans les fiches concernées, notamment pour l'Adamaoua, les accès vers Lobéké, le Sud-Ouest et Ekom-Nkam. Aucun départ ou encadrement n'est commercialisé par le guide.

## Photographies et droits

Les 20 images proviennent de Wikimedia Commons avec auteur, page source, licence, date de consultation, URL de téléchargement et modifications conservés dans le manifeste. WebP et variantes de 640 pixels ; paysages d'accueil et Ekom disponibles en 1920 pixels. Certaines images ont été téléchargées depuis un rendu officiel Commons autorisé, lorsque le fichier original renvoyait une limitation d'accès. Cette provenance est conservée dans les métadonnées.

Les maquettes de référence ne sont pas distribuées avec le site public. Les planches de comparaison les utilisant restent dans le dossier de travail privé. Les polices SIL OFL et icônes MIT sont locales et accompagnées de leurs licences.

## Vérifications réellement exécutées

- `python scripts/build.py` : cinq pages construites.
- `python -m unittest discover -s tests` : trois groupes de tests réussis, comprenant les liens/ancres, fichiers, crédits, catégories, unicité et distinctions de tarifs.
- `node tests/browser.mjs` : **30 scénarios réussis** dans Edge. Cinq types de page aux largeurs 1440, 768 et 390 pixels ; décodage de toutes les images, absence de débordement global et de texte coupé dans les cartes.
- Tests fonctionnels : filtres combinés, accents, partage d'URL, rechargement, six villes/huit envies, zéro résultat, réinitialisation, Séjour, 19 fiches, trois variantes d'identifiant absent/invalide, tentatives de HTML traitées comme données, galerie, clavier, focus, prix communs aux vues, réduction des animations, JSON indisponible et contenu statique sans JavaScript.
- **15 analyses axe**, sans violation détectée dans ces états. Les contrastes sur photographies comportent des contrôles incomplets et ont aussi été examinés visuellement ; aucune certification WCAG exhaustive revendiquée.
- Émulation tactile mobile : ouverture du menu, galerie, passage à la seconde photographie, capture de l'état réel.
- **38 URL externes contrôlées : réponse HTTP 200 pour les 38**, au moment du contrôle. Cela ne garantit pas leur disponibilité future ni tous les renseignements absents de ces pages.
- Aucune erreur JavaScript ni ressource locale en erreur dans les parcours normaux. Les erreurs 503 sont injectées volontairement pour vérifier le message de repli.
- Portfolio : TypeScript et build Next.js réussis ; carte, aperçu, dialogue, liens, affichage mobile, thèmes clair et sombre vérifiés.

Mesure locale à cache vide, réseau simulé de 4 Mbps et latence 150 ms, processeur ralenti 4× : affichage principal LCP d'environ **1,52 s sur ordinateur et 1,74 s sur téléphone**. CLS 0,005 sur ordinateur et 0 sur téléphone dans la mesure finale. Aucun appel externe lors du chargement. Ce sont des mesures de laboratoire sur cet appareil, pas des statistiques de visiteurs ou une garantie de temps partout.

Rapports : [navigateur](tests-navigateur.json), [liens externes](liens-externes.json), [performance locale](performance-locale.json), [portfolio](tests-portfolio.json), [captures](CAPTURES.md), [revue visuelle](../design-qa.md).

## Publication

Le [dépôt public](https://github.com/minlangrayan-ship-i/cameroun-decouverte) conserve les sources et l'historique initial. [Cameroun Découverte](https://minlangrayan-ship-i.github.io/cameroun-decouverte/) est publié par GitHub Pages via Actions, en HTTPS, sans connexion.

Le contrôle navigateur sur l'adresse publique a vérifié les cinq pages aux largeurs 1440 et 390 pixels : HTTP 200, images décodées, aucun débordement global, recherche combinée et ouverture de la fiche Lobé. Les chemins `.runtime/github_api.py`, `.env`, `node_modules/package.json` et `scripts/serve.mjs` renvoient 404 sur le site hébergé. Rapport : [publication vérifiée](publication-verifiee.json). Les sources destinées au public restent naturellement consultables dans le dépôt GitHub.

Le projet a été ajouté au [portfolio existant](https://minlangrayan-ship-i.github.io/rayan-minlang-portfolio/#projets) : carte avec aperçu réel, fonctionnalités, technologies, contribution, bouton vers le site et lien du dépôt. Trois fichiers du portfolio ont changé : `data/portfolio.ts`, `components/project-gallery.tsx`, `public/assets/images/cameroun-decouverte-apercu.webp`. Le build, les essais locaux et le contrôle public sont validés : carte et dialogue, thèmes clair/sombre, ordinateur/téléphone, puis ouverture réelle du site depuis le bouton du portfolio. Rapport : [portfolio public vérifié](portfolio-public-verifie.json).

Déploiements GitHub Actions réussis : [Cameroun Découverte](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/46686894622), [portfolio](https://github.com/minlangrayan-ship-i/rayan-minlang-portfolio/actions/runs/46686610588). Les 19 fiches publiques et leurs requêtes cartographiques ont également été contrôlées après le dernier déploiement : [rapport](cartes-publiees-verifiees.json). Une recherche par nom ne garantit pas un point d'entrée précis ; aucun point GPS n'est inventé.

## Limites restantes

- Sélection de lieux non exhaustive ; aucun tarif ou horaire inventé pour compléter une fiche.
- Conditions de visite et de déplacement à reconfirmer ; les informations ne sont pas actualisées automatiquement.
- Cartographie par recherche de nom : points d'entrée et coordonnées exactes non établis pour tous les lieux.
- Une seule image disponible pour la plupart des fiches ; pas de fausse galerie.
- Fiches et filtres nécessitant JavaScript ; catalogue, tarifs et crédits disponibles statiquement.
- Tests mobiles effectués par émulation dans Edge, sans prétendre couvrir tous les appareils physiques, Firefox, Safari ou les lecteurs d'écran.
- Aucun système de réservation, de paiement, de compte ou d'envoi de formulaire. Le code public reste consultable ; aucun secret n'est nécessaire au fonctionnement du site.
