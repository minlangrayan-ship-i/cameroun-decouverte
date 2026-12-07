# Cameroun Découverte

Un guide visuel indépendant du Cameroun, créé par **Frederic Rayan Minlang Ngba**, avec assistance IA. Site vitrine public, sans compte, sans réservation et sans outil de suivi interne. Le lecteur YouTube, activé volontairement, relève ensuite des conditions de YouTube.

- Site : https://minlangrayan-ship-i.github.io/cameroun-decouverte/
- LinkedIn : https://www.linkedin.com/in/frederic-rayan-minlang-ngba-381938348/
- Dépôt : https://github.com/minlangrayan-ship-i/cameroun-decouverte

## Sélection photographique — 7 décembre 2026

29 photographies sont publiées, sous licence libre documentée ou dans le domaine public, sans personne visible lors de la revue humaine. Les métadonnées des 48 sources Wikimedia initiales et la licence de la couverture vidéo ont été consultées à nouveau le 7 décembre. 19 photographies et leurs variantes ont été retirées : 17 montrent des personnes, une présente un doute visuel et une représente une sculpture dont les droits complémentaires ne sont pas établis. La sauvegarde antérieure et les fichiers retirés restent hors du projet publié, dans le dossier local `local-backups/cameroun-photos-2026-12-07` du propriétaire.

Les 19 lieux et 11 villes restent consultables. Sept fiches et trois couvertures de ville ne possèdent plus de photo ; un emplacement textuel explicite remplace l’image. Pour Grand Batanga et le bois Sainte-Anastasie, une autre photo du même lieu est conservée. La couverture de Kribi présente les chutes de la Lobé, avec sa légende précise. Les prix et leurs conditions sont conservés.

`editorial/photo-publication.json` conserve les décisions, licences et empreintes des fichiers examinés. `python scripts/photo_policy.py` bloque une image nouvelle, modifiée, non libre, non revue ou précédemment retirée. Il ne détecte pas automatiquement les personnes : chaque nouvelle photo doit être examinée humainement et sa décision documentée. La construction et la préparation GitHub Pages exécutent ce contrôle ; seuls les fichiers approuvés sont copiés dans l’artefact public. Les lecteurs externes YouTube/TikTok restent distincts des photos hébergées et peuvent montrer des personnes après activation volontaire.

Vérifications locales du 7 décembre : 33 tests Python réussis, six budgets comparés Python/JavaScript, 30 scénarios de régression navigateur et 14 scénarios de galerie réussis. Après correction d’un recouvrement CSS sur l’accueil, 30 affichages ciblés sur ordinateur et mobile ont été vérifiés sans erreur JavaScript, sans débordement et avec les actions de l’accueil accessibles. Les 38 anciennes URL d’images répondent 404 sur le serveur local. Rapport : `docs/photo-removal-local.json` ; captures finales : `docs/photo-review-2026-12-07/`. Les traces de régression détaillées sont conservées dans `.runtime/photo-review-2026-12-07/regression-outputs/` ; les bilans historiques antérieurs ne sont pas réécrits.

Publication du 7 décembre réussie pour `dbb99a95630b32a9ab0875b9f3fe76265ad848e2` : [exécution GitHub Pages](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/47803396276). Les 30 affichages ciblés passent également sur le site public, sans erreur JavaScript observée ; les 38 anciens fichiers y répondent tous HTTP 404. Preuves : `docs/photo-removal-public.json` et `docs/photo-publication.json`. Le contrôle HTTP a utilisé les certificats système du poste avec `node --use-system-ca`, sans désactiver la validation TLS.

## Utiliser le projet en local

Les pages, styles, photographies et polices sont déjà construits et inclus. **Aucune installation npm n'est nécessaire pour consulter le site.** Node.js 22 ou plus récent permet de lancer le serveur de développement, sans dépendance :

```powershell
cd "C:\Users\maison1\Documents\TP BASE DU WEB\Projet Tourisme Cameroun"
node scripts/serve.mjs
```

Ouvrir **http://127.0.0.1:4189/** dans Edge, Firefox ou Chrome. Le serveur doit rester ouvert. Pour utiliser un autre port sous PowerShell : `$env:PORT='4192'`, puis relancer la commande.

Passer par HTTP : ouvrir `index.html` par double-clic en `file://` empêche généralement le chargement JSON des fiches et des filtres. Tout autre serveur statique HTTP adapté convient. Le serveur Node fourni utilise HTTP/1.1 ; un serveur Python HTTP/1.0 a produit des réinitialisations de connexions dans Edge pendant les essais de cet environnement.

## Architecture

```text
index.html                 Accueil immersif, villes, envies, sélection
destinations.html          Catalogue complet et filtres combinables
sejour.html                Redirection compatible avec les anciens liens
tarifs.html                Tableau, conseils, sources et crédits
lieu.html                  Ancienne fiche réutilisable : ?id=lobe
lieux/*.html               19 fiches statiques indexables, générées
preparer.html              Visites, adresses pratiques, sélection et budget
data/preparation.json      Sélections préparées en Python, sans copie des prix
data/medias.json           Vidéo de fond : fichiers, auteur, licence et couverture
editorial/source-watch.json Configuration du suivi des sources, hors site publié
scripts/catalogue.py       Validation, génération, sources et décisions éditoriales
scripts/sections.py        Gabarits complémentaires du préparateur et des fiches
planner.js / budget.js     Interface et calcul des unités dans le navigateur
media.js                   Lecteurs au clic et paysage animé conditionnel
galerie.html / gallery.js  Galerie documentaire, filtres et visionneuse partagée
videos.html / video-library.js  Sélection de HT_Visual, recherche et filtres régionaux
villes/*.html              11 pages de ville avec lieux et présentations disponibles
data/villes.json           Villes et sélection éditoriale TikTok, sans copie des prix
tiktok.js                  Lecteur officiel au clic, contrôle des messages et repli
scripts/cities.py          Construction statique des villes et de la présentation d’accueil
scripts/validate_presentations.py  Correspondances géographiques et sources des vidéos
editorial/gallery-import.json  Décisions d’import et exclusions du dossier fourni
style.css                  Design system, composants et responsive
script.js                  Navigation, filtres, URL, fiches et galerie
data/lieux.json            Source unique des informations des lieux
data/photos.json           Photographies, auteurs, licences et provenance
assets/images/             WebP locaux et variantes de 640 pixels
assets/fonts/              Manrope / Bebas Neue et licences SIL OFL
assets/icons/              Icônes Phosphor et licence MIT
scripts/build.py           Générateur HTML en Python standard
scripts/prepare_site.py    Préparation de l'artefact public GitHub Pages
scripts/serve.mjs          Serveur local Node standard, non déployé
tests/                     Contrôles structurels et navigateur
docs/                      Bilan, résultats et captures réelles
.github/workflows/         Vérification puis publication GitHub Pages
```

Le navigateur utilise seulement **HTML, CSS et JavaScript natif**. Python intervient pendant la construction ; il n'y a pas de serveur Python à héberger, de base de données ni de framework frontend. Playwright et axe sont des outils de test uniquement.

## Pages et parcours

- **Villes** : les six cartes de l’accueil ouvrent leurs pages dédiées. Les 11 villes présentes dans le catalogue possèdent une page accessible depuis ces parcours et les liens entre villes. Chaque page reprend ses lieux réels et renvoie vers le catalogue filtré. Les vidéos YouTube disponibles sont réutilisées depuis les fiches ; aucun montage national n’est attribué à une ville sans correspondance vérifiée.
- **Vidéos de découverte** : huit publications de HT_Visual, dont Tagidor à Bangou, les monts Manengouba, Rhumsiki, le Noun et les montagnes de l’Ouest. Recherche et région combinables, liens partageables, lecteur officiel au clic, un seul lecteur actif. Bafoussam, Foumban et Nkongsamba reçoivent des compléments régionaux explicitement localisés. La lecture dépend aussi des restrictions TikTok ; le rapport distingue les lectures observées des erreurs du fournisseur. Voir [la sélection et les vérifications](docs/VIDEOS-HT-VISUAL.md).

- **Accueil** : Ekom-Nkam en grand format, avec image immédiate et boucle vidéo conditionnelle, deux aperçus de lieux, recherche par texte/ville/envie, six villes principales, sélection de trois lieux, huit entrées par envie, encart Ekom-Nkam et introduction aux informations pratiques. Les liens de ville et de catégorie préremplissent les filtres.
- **Destinations** : 19 lieux au relevé initial. Recherche insensible aux accents et à la casse ; tous les mots cherchés doivent correspondre. Ville et catégorie se combinent avec le texte. Compteur, réinitialisation et état sans résultat. Les paramètres `q`, `ville`, `categorie` restent dans l'URL pour partager une recherche. Un critère inconnu produit un état sans résultat explicite.
- **Préparer mon séjour** : un parcours distinct du catalogue, avec des idées de visites, les quatre adresses pratiques existantes (hôtel, restauration et pauses urbaines), une sélection commune et un calcul des coûts documentés. Les adresses suivent la ville et les envies choisies ; on peut consulter leur fiche ou les ajouter au budget. Aucun service de réservation. `sejour.html` redirige vers cette page et conserve les critères compatibles ; sans JavaScript, un lien explicite reste disponible. L’ancienne URL est exclue du sitemap et porte un canonical vers `preparer.html`.
- **Lieu** : nom, photo, ville, région, localisation documentée, catégories, présentation, activités, points pratiques, tarif et conditions, sources datées, lien cartographique par nom et trois suggestions. Dix fiches ont été enrichies avec les vues du dossier fourni ; la Lobé possède désormais quatre photos. Agrandissement dans une boîte de dialogue : légende, date, auteur, liens de licence/source, flèches du clavier, Échap et retour du focus.
- **Galerie** : 29 photographies, dont 25 sont documentées dans l’import du dossier fourni, sans doublons de sources. Recherche par lieu, ville, auteur ou année, combinée à la région ; critères partageables dans l’URL, affichage progressif par 12, état vide et réinitialisation. Les 29 photos restent accessibles sans JavaScript. Les vues de sites sans fiche ne sont pas assimilées à un autre lieu et n’inventent ni tarif ni accès.
- **Tarifs & sources** : 19 lignes alimentées par les mêmes données que les cartes et les fiches ; tableau défilable sur téléphone, conseils pratiques, 29 photographies créditées et présentation du créateur.

Les fiches inconnues ou incomplètes proposent un retour au catalogue. Une erreur de chargement JSON affiche un message explicite. Sans JavaScript, l'accueil, les cartes, le tableau et les crédits restent lisibles ; les filtres combinés et le menu déroulant mobile demandent JavaScript. Les nouvelles fiches `lieux/*.html` sont entièrement lisibles sans JavaScript ; celui-ci ajoute les interactions de galerie et le lecteur au clic. Le pied de page conserve ses liens de navigation.

## Modifier les lieux et les tarifs

1. Modifier **`data/lieux.json`**, pas les prix dans les fichiers HTML générés.
2. Chaque lieu possède un identifiant unique, des catégories définies dans `categories`, un `image` correspondant au manifeste photo et une liste `gallery` de photos réellement disponibles. Sans photo approuvée, utiliser `image: null` et `gallery: []`, sans inventer de visuel de substitution.
3. Renseigner la localisation avec la précision justifiée par une source. Distinguer une ville, ses environs et une étape d'accès. Ne pas inventer de coordonnées GPS.
4. Indiquer `description`, `activities`, `practical`, `sources` avec URL HTTPS et `checkedAt`, ainsi que la date de consultation du lieu. `group: "sejour"` inclut la fiche dans les adresses pratiques du préparateur ; tous les lieux restent dans Destinations. Ce groupe éditorial ne crée pas un second catalogue.
5. Pour `price`, renseigner `status`, `amount` (ou `null`), `currency: "XAF"`, `unit`, `label`, `conditions` et `sourceUrl`. Le lien de prix doit correspondre à une source du lieu. Utiliser « Tarif à confirmer » ou « Sur devis » lorsque le montant manque.
6. Après relecture des sources, actualiser les dates de consultation dans les données. Les dates éditoriales générales du générateur correspondent au relevé de livraison ; les mettre à jour lors d'un nouveau relevé global.
7. Reconstruire avec Python 3.11 ou plus récent, puis tester :

```powershell
python scripts/catalogue.py generate
python scripts/build.py
python -m unittest discover -s tests
```

Le générateur emploie la bibliothèque standard de Python ; aucun `pip install` n'est nécessaire. Les pages HTML restent modifiables pour étudier le résultat, mais une reconstruction écrase les modifications manuelles : modifier les gabarits de `scripts/build.py` pour changer durablement leur structure.

**Distinctions conservées** : l'offre ORTOC à partir de 15 000 FCFA/personne concerne un circuit à plusieurs lieux, minimum cinq personnes, pas le seul accès à la Métché. À Nkolandom, 1 500 FCFA/personne concerne les grottes ; l'escalade n'est pas incluse. Le relevé du zoo est historique, daté de 2025. Les 2 500 FCFA à la Lobé désignent une prestation de Kribi Paradise, pas un droit d'entrée officiel. Le prix de Grand Batanga conserve une unité non précisée par le prestataire. L'ancien montant hôtelier non reconfirmé n'est plus présenté comme actuel.

Le préparateur compare le budget à un **sous-total documentaire** calculé selon les unités ; il ne filtre pas les cartes du catalogue à partir de montants incomparables. Un montant inconnu ne signifie jamais gratuit. Une proposition sous le budget peut encore nécessiter des dépenses non chiffrées.

## Ajouter une photographie

L’import du dossier fourni, les exclusions de droits, les archives et les captures sont détaillés dans [le bilan Galeries Photos Cameroun](docs/GALERIES-PHOTOS-CAMEROUN.md). Les 75 images d’établissements sans autorisation et quatre nouvelles vues architecturales en attente ne sont pas publiées. La licence du photographe ne suffit pas à autoriser tous les usages des bâtiments et œuvres représentés ; le guide conserve son périmètre non commercial.

Employer une photographie réelle du lieu, sans personne visible et sous licence libre documentée ou dans le domaine public. Vérifier la page originale, la licence et les éventuels droits complémentaires ; télécharger le fichier, le redimensionner sans agrandir artificiellement, puis produire un WebP et une variante de 640 pixels. Examiner aussi les détails et arrière-plans, puis consigner les sources, la décision et les empreintes dans `editorial/photo-publication.json`. Une source citée seule ne vaut pas autorisation. Conserver un cadrage qui identifie le sujet. Le grand paysage Ekom possède aussi une variante de 1920 pixels.

Ajouter dans `data/photos.json` : `id`, `fichier`, `responsiveFile`, `width`, `height`, `alt`, `lieu`, `author`, `sourceUrl`, `license`, `licenseUrl`, `modifications`, `checkedAt` et les URL de téléchargement d'origine. Le texte alternatif décrit la photo ; il ne décrit pas une activité absente de l'image. Le générateur produit ensuite les crédits accessibles sur `tarifs.html#credits`.

Les photographies restent régies par leurs licences respectives, y compris les obligations d'attribution et de partage à l'identique lorsqu'elles s'appliquent. Les polices et icônes possèdent leurs licences dans leur dossier. Les maquettes de référence ne sont pas des photographies camerounaises et ne sont pas distribuées avec le site public. Le code est publié sous le nom de son créateur ; aucune licence supplémentaire n'est accordée implicitement aux documents ou maquettes de tiers.

Le champ `mapQuery` conserve un nom cartographique concis pour chaque lieu. Les liens externes emploient la [syntaxe officielle Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started), sans clé API et sans carte intégrée qui chargerait automatiquement un service tiers. Le lieu visé est recherché par son nom ; le point d'entrée précis reste à confirmer. Pour Lobéké, la requête cible le parc et ne place pas celui-ci à Bertoua.

## Vérification dans un navigateur

Pour installer les **outils de développement seulement** :

```powershell
npm ci
npm run dev
```

Dans un second terminal :

```powershell
npm run test:browser
```

Le test utilise Edge installé sous Windows ; sur Linux, installer Chromium avec `npx playwright install --with-deps chromium`. `TEST_URL` permet de viser un déploiement. Captures et rapport JSON sont produits dans `docs/`. Ces tests incluent les pages aux dimensions desktop/tablette/mobile, toutes les fiches, les filtres, le cas vide, le clavier, la galerie, les tarifs communs, le mode animations réduites, les erreurs JSON et le contenu sans JavaScript.

Les résultats détaillés figurent dans [le bilan](docs/BILAN.md), [le rapport navigateur](docs/tests-navigateur.json) et [l'index des captures](docs/CAPTURES.md). Axe est une vérification automatique partielle, pas une certification WCAG ni un test exhaustif avec lecteur d'écran.

## Publication GitHub Pages

Le dépôt public contient les sources lisibles, sans identifiant de déploiement ni clé API. La première version a été conservée dans un commit initial avant la refonte ; une copie séparée est également conservée sur la machine.

Dans GitHub, **Settings → Pages → Source : GitHub Actions**. Le workflow `Publication Cameroun Découverte` se lance à chaque push sur `main` et manuellement. Il reconstruit les pages, exécute les tests Python et prépare un artefact limité aux six pages principales, aux 19 fiches, au CSS, aux modules JavaScript, aux quatre JSON publics, au sitemap, à robots.txt et aux ressources locales. Les caches privés, documents de travail, dépendances et tests ne sont pas publiés dans cet artefact.

Les autorisations du job de publication sont limitées à `contents: read`, `pages: write`, `id-token: write`. Les identifiants restent gérés par GitHub Actions. Aucun secret n'est nécessaire côté navigateur. Les chemins relatifs fonctionnent dans `/cameroun-decouverte/` et une recherche partageable ressemble à `destinations.html?ville=Kribi&categorie=plage`.

Pour publier sous un autre nom, ajuster `SITE` dans le générateur, l’URL canonique des anciennes fiches dans `script.js` et cette documentation. GitHub Pages n'offre pas d'API de réservation : ne pas ajouter de faux formulaire d'envoi réussi.

## Limites documentées

Le catalogue est une sélection, pas un inventaire exhaustif du Cameroun. Beaucoup de lieux ne publient pas de prix ou d'horaires vérifiables. Certains liens cartographiques sont des recherches par nom, sans point d'entrée confirmé. Les visites, autorisations, disponibilités et conditions de déplacement se vérifient auprès des lieux et des sources actuelles. Les contenus ne sont pas mis à jour automatiquement.

L’ancienne route `lieu.html?id=...` nécessite JavaScript et désigne la fiche statique correspondante comme canonique. Les nouveaux liens utilisent les fiches `lieux/*.html`, avec descriptions, sources, métadonnées sociales et données structurées produites avant publication. Le site ne propose ni paiement, ni réservation, ni avis inventé, ni partenariat revendiqué.


## Maintenance Python et contrôle éditorial

Python 3.11+ et sa bibliothèque standard suffisent ; aucun serveur Python ne tourne sur GitHub Pages.

```powershell
python scripts/catalogue.py validate
python scripts/catalogue.py sources
python scripts/catalogue.py generate
python scripts/build.py
python -m unittest discover -s tests -v
node tests/budget.mjs
python scripts/prepare_site.py
```

- `validate` contrôle les identifiants, champs, catégories, références, chemins locaux, crédits, dates, coordonnées et unités. Rapport : `.runtime/reports/validation.json`. Une vérification de plus de 180 jours produit un avertissement ; une date future ou une anomalie structurelle bloque la génération.
- `sources` consulte les sources configurées et autorisées par leurs règles robots. Trois pages disposent d’une extraction textuelle bornée ; les seize autres restent en contrôle manuel, faute d’API de prix documentée ou de structure suffisamment fiable. Les états `accessible`, `price_detected`, `potential_change`, `manual_review`, `unavailable` sont distincts. **HTTP 200 ne valide jamais un prix.** Les propositions conservent l’ancien montant, l’unité, les conditions, l’extrait détecté et la date. Historique horodaté dans `.runtime/reports/history/` ; aucune modification automatique du catalogue.
- `generate` valide puis produit `data/preparation.json` : références des lieux, ville, catégories, ordre indicatif, raisons et limites. Pas de second catalogue de prix. `catalogueHash` identifie la version source.
- `build` génère les pages statiques et le sitemap depuis les données centrales ; les textes et attributs HTML sont échappés.

Pour examiner une proposition :

```powershell
python scripts/catalogue.py review --place batanga --decision approve_for_manual_edit --note "Montant, unité et inclusions vérifiés auprès du prestataire"
```

Cette commande **enregistre une décision**, sans changer le prix publié ni prétendre avoir effectué la vérification à votre place. Relire la source, documenter le contrôle puis modifier explicitement `data/lieux.json` si justifié. `reject` conserve une proposition refusée dans le rapport. La prochaine collecte archive d’abord son propre instantané ; conserver également les rapports de décisions utiles avant de remplacer le rapport courant.

Ajouter une source : l’inscrire dans `sources` du lieu avec URL HTTPS et date de consultation, puis dans `editorial/source-watch.json` si un suivi est souhaité. Préférer une API publique ou des données structurées lorsqu’elles deviennent disponibles ; conserver `method: manual` sinon. Une extraction bornée exige `anchor`, `amountPattern` avec capture du montant, `expectedUnit` et éventuellement `unitPattern`. Une unité non détectée demande un examen humain. Les prestations incluses ne sont pas certifiées par une expression régulière.

Le workflow manuel **Contrôle éditorial du catalogue** fournit les rapports en artefact GitHub Actions pendant 30 jours. Il n’écrit pas de commit et ne publie aucun nouveau prix. Son jeton n’a que la permission `contents: read`.

## Préparer une sortie et calculer un budget

« Séjour & sorties » est regroupé avec **Préparer mon séjour** : un seul point d’entrée pour les visites, les adresses pratiques et la sélection budgétaire. Les anciens liens continuent à fonctionner. Voir [le détail du regroupement et des vérifications](docs/PREPARER-MON-SEJOUR.md). Test ciblé : `npm run test:sejour` (serveur local démarré).

Accès par **Préparer mon séjour**, l’accueil ou « Ajouter à mon budget » sur une fiche. Critères : ville, envies, temps disponible, personnes, nuits, chambres et budget facultatif. Les sélections préparées par Python sont filtrées en JavaScript. Une idée côtière ordonne le phare, la Lobé et Grand Batanga du centre de Kribi vers le sud ; les autres idées sont des escales individuelles. Les lieux portant une alerte de déplacement ne sont pas automatiquement recommandés ; ils restent consultables et sélectionnables explicitement.

Les coordonnées GPS et temps routiers ne sont actuellement pas suffisamment établis dans le catalogue. **La durée choisie est un objectif, pas une compatibilité garantie** : cette limite reste affichée sur chaque idée. Aucun kilométrage à vol d’oiseau n’est converti en temps de route.

Calcul : `person` × personnes ; `group` une fois ; `activity` une fois par activité sélectionnée ; `room_night` × nuits × chambres. La capacité des chambres n’est pas supposée. Un circuit valide et éligible exclut les visites qu’il couvre pour éviter de les compter deux fois. Sous le minimum de participants, le montant reste non calculable. Les valeurs historiques sont séparées ; les montants inconnus, unités ambiguës et devis restent inconnus. Transport, restauration et suppléments sans données adaptées sont exclus, avec explication visible. Actuellement aucun coût hôtelier actuel n’est assez fiable pour produire un sous-total de nuits.

## Ajouter une vidéo de présentation

Dans `videos` de la fiche de `data/lieux.json`, ajouter :

```json
{
  "youtubeId": "ovpmUgT0lhg",
  "title": "KRIBI : DÉCOUVERTE DES CHUTES DE LA LOBÉ",
  "author": "INFOS 237 NEWS",
  "place": "lobe",
  "publishedAt": "2024-05-31",
  "description": "Présentation du paysage des chutes de la Lobé.",
  "checkedAt": "2026-12-01"
}
```

Vérifier le lieu réellement présenté, le titre et la chaîne auprès de YouTube ; `publishedAt` peut rester absent si inconnu. Le titre n’est pas repris comme une affirmation touristique du guide. Cinq vidéos sont intégrées : la Lobé (2024), Ekom-Nkam (2021), le palais de Foumban (2025), la Méfou (TourCMR, 2021) et Grand Batanga (Hope Fully, format court de 2024). Leurs dates et leur caractère d’archives restent visibles.

Avant le clic, seule une photographie locale créditée du lieu apparaît ; elle est explicitement distinguée d’une miniature extraite de la vidéo. Au clic : chargement unique de l’API officielle, lecteur `youtube-nocookie.com`, commandes natives, plein écran, titre accessible, sans lecture automatique. Le lien YouTube est toujours disponible. Les erreurs et refus d’intégration rétablissent l’aperçu avec un message et possibilité de réessayer. Aucun fichier YouTube n’est téléchargé ni redistribué.

Référence : [API officielle du lecteur YouTube](https://developers.google.com/youtube/iframe_api_reference). Le mode d’intégration amélioré ne supprime pas les échanges avec YouTube après activation.

## Paysage animé, performance et droits

Le manifeste `data/medias.json` décrit le plan réel d’Ekom-Nkam filmé par **GuillaumeG le 18 septembre 2013**, [fichier source Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Ekom_Nkam_01.webm), sous [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). Le plan original dure **8,292 secondes** ; il n’a pas été artificiellement prolongé pour atteindre 10 à 20 secondes. Image extraite, son retiré, redimensionnement 1280 × 720 et compression ; adaptations sous la même licence. Crédits sur `tarifs.html#credits-video`.

WebM : 410 283 octets ; MP4 H.264 : 614 166 octets. L’image WebP est immédiate. Aucun attribut `src` n’est placé sur `<video>` au chargement initial. JavaScript choisit un seul format après le chargement de la page, uniquement sur grand écran sans réduction des animations ni économie de données déclarée. Sur mobile, une activation volontaire reste possible. Pause/reprise, pause hors écran et onglet masqué ; modification des préférences : retour à l’image fixe et retrait de la source. Une erreur de lecture conserve l’image.

Pour remplacer la vidéo, vérifier d’abord le lieu et la licence, conserver le fichier original et ses crédits, produire les variantes optimisées et leur image de couverture, puis mettre à jour le manifeste. Le transcodage n’est pas nécessaire à la construction du site ; FFmpeg n’est qu’un outil ponctuel de préparation des médias.

## SEO et sécurité

19 fiches préconstruites lisibles sans JavaScript, titres et descriptions propres, URL canoniques HTTPS, Open Graph, carte sociale, JSON-LD `WebPage`, `TouristAttraction` et fil d’Ariane. Aucun faux avis, prix garanti ou classement. `sitemap.xml` comporte 36 URL canoniques. Le `robots.txt` du projet est fourni ; sur GitHub Pages sous un sous-dossier, seuls les réglages robots à la racine du domaine ont autorité. Soumettre le sitemap dans une propriété Search Console autorisée est une action de suivi possible ; aucune indexation ou position n’est promise.

La CSP restreint les ressources à l’origine du site et aux hôtes indispensables au lecteur officiel après activation. Le JSON-LD reçoit un hachage CSP. Pas de clé API, mot de passe ou identifiant de déploiement dans l’artefact public. Données dynamiques affichées par `textContent`, HTML généré échappé, URL externes HTTPS. Les originaux et outils privés restent dans `.runtime`, ignoré par Git et exclu de l’artefact. Le dépôt étant public, son code reste consultable et copiable.

Références : [HTTPS GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/securing-your-github-pages-site-with-https), [prévention DOM XSS OWASP](https://cheatsheetseries.owasp.org/cheatsheets/DOM_based_XSS_Prevention_Cheat_Sheet.html).

## Vérifier les ajouts

Avec le serveur local lancé :

```powershell
npm run test:budget
npm run test:ajouts
npm run test:galerie
npm run test:tiktok
npm run test:videos
npm run test:videos-accueil
```

Les budgets Python et JavaScript sont comparés sur six cas communs, dont forfait, chambre, données inconnues, ancien tarif et circuit. Les tests navigateur vérifient les trois dimensions, le préparateur, les chargements vidéo conditionnels, les lecteurs officiels et le refus d’intégration simulé. Les captures réelles et limites sont répertoriées dans [le bilan des ajouts](docs/AJOUTS-PYTHON-VIDEOS.md).
