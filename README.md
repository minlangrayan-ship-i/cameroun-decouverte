# Cameroun Découverte

Un guide visuel indépendant du Cameroun, créé par **Frederic Rayan Minlang Ngba**, avec assistance IA. Site vitrine public, sans compte, sans réservation et sans outil de suivi.

- Site : https://minlangrayan-ship-i.github.io/cameroun-decouverte/
- LinkedIn : https://www.linkedin.com/in/frederic-rayan-minlang-ngba-381938348/
- Dépôt : https://github.com/minlangrayan-ship-i/cameroun-decouverte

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
sejour.html                Hôtels, restauration et pauses urbaines
tarifs.html                Tableau, conseils, sources et crédits
lieu.html                  Fiche réutilisable : ?id=lobe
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

- **Accueil** : chutes de la Lobé en grand format, deux aperçus de lieux, recherche par texte/ville/envie, six villes principales, sélection de trois lieux, huit entrées par envie, encart Ekom-Nkam et introduction aux informations pratiques. Les liens de ville et de catégorie préremplissent les filtres.
- **Destinations** : 19 lieux au relevé initial. Recherche insensible aux accents et à la casse ; tous les mots cherchés doivent correspondre. Ville et catégorie se combinent avec le texte. Compteur, réinitialisation et état sans résultat. Les paramètres `q`, `ville`, `categorie` restent dans l'URL pour partager une recherche. Un critère inconnu produit un état sans résultat explicite.
- **Séjour & sorties** : même logique pour les quatre fiches de séjour et de sorties urbaines. Le site oriente vers les sources et les prestataires ; il n'effectue pas de réservation.
- **Lieu** : nom, photo, ville, région, localisation documentée, catégories, présentation, activités, points pratiques, tarif et conditions, sources datées, lien cartographique par nom et trois suggestions. Lobé possède deux photographies ; les autres fiches n'inventent pas de galerie supplémentaire. Agrandissement dans une boîte de dialogue : boutons, flèches du clavier, Échap et retour du focus.
- **Tarifs & sources** : 19 lignes alimentées par les mêmes données que les cartes et les fiches ; tableau défilable sur téléphone, conseils pratiques, 20 photographies créditées et présentation du créateur.

Les fiches inconnues ou incomplètes proposent un retour au catalogue. Une erreur de chargement JSON affiche un message explicite. Sans JavaScript, l'accueil, les cartes, le tableau et les crédits restent lisibles ; les filtres combinés, le menu déroulant mobile et les fiches dynamiques demandent JavaScript. Le pied de page conserve ses liens de navigation.

## Modifier les lieux et les tarifs

1. Modifier **`data/lieux.json`**, pas les prix dans les fichiers HTML générés.
2. Chaque lieu possède un identifiant unique, des catégories définies dans `categories`, un `image` correspondant au manifeste photo et une liste `gallery` de photos réellement disponibles.
3. Renseigner la localisation avec la précision justifiée par une source. Distinguer une ville, ses environs et une étape d'accès. Ne pas inventer de coordonnées GPS.
4. Indiquer `description`, `activities`, `practical`, `sources` avec URL HTTPS et `checkedAt`, ainsi que la date de consultation du lieu. `group: "sejour"` inclut la fiche dans Séjour ; `destination` la laisse dans le catalogue complet.
5. Pour `price`, renseigner `status`, `amount` (ou `null`), `currency: "XAF"`, `unit`, `label`, `conditions` et `sourceUrl`. Le lien de prix doit correspondre à une source du lieu. Utiliser « Tarif à confirmer » ou « Sur devis » lorsque le montant manque.
6. Après relecture des sources, actualiser les dates de consultation dans les données. Les dates éditoriales générales du générateur correspondent au relevé de livraison ; les mettre à jour lors d'un nouveau relevé global.
7. Reconstruire avec Python 3.11 ou plus récent, puis tester :

```powershell
python scripts/build.py
python -m unittest discover -s tests
```

Le générateur emploie la bibliothèque standard de Python ; aucun `pip install` n'est nécessaire. Les pages HTML restent modifiables pour étudier le résultat, mais une reconstruction écrase les modifications manuelles : modifier les gabarits de `scripts/build.py` pour changer durablement leur structure.

**Distinctions conservées** : l'offre ORTOC à partir de 15 000 FCFA/personne concerne un circuit à plusieurs lieux, minimum cinq personnes, pas le seul accès à la Métché. À Nkolandom, 1 500 FCFA/personne concerne les grottes ; l'escalade n'est pas incluse. Le relevé du zoo est historique, daté de 2025. Les 2 500 FCFA à la Lobé désignent une prestation de Kribi Paradise, pas un droit d'entrée officiel. Le prix de Grand Batanga conserve une unité non précisée par le prestataire. L'ancien montant hôtelier non reconfirmé n'est plus présenté comme actuel.

Il n'y a pas de filtre de budget : une nuit, une prestation et une entrée ne sont pas directement comparables. Un montant inconnu ne signifie jamais gratuit.

## Ajouter une photographie

Employer une photographie réelle du lieu, dont la réutilisation est autorisée. Vérifier la page originale et la licence ; télécharger le fichier, le redimensionner sans agrandir artificiellement, puis produire un WebP et une variante de 640 pixels. Conserver un cadrage qui identifie le sujet. Le grand paysage Ekom possède aussi une variante de 1920 pixels.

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

Dans GitHub, **Settings → Pages → Source : GitHub Actions**. Le workflow `Publication Cameroun Découverte` se lance à chaque push sur `main` et manuellement. Il reconstruit les pages, exécute les tests Python et prépare un artefact limité aux cinq pages, au CSS, au JavaScript, aux deux fichiers JSON et aux ressources locales. Les caches privés, documents de travail, dépendances et tests ne sont pas publiés dans cet artefact.

Les autorisations du job de publication sont limitées à `contents: read`, `pages: write`, `id-token: write`. Les identifiants restent gérés par GitHub Actions. Aucun secret n'est nécessaire côté navigateur. Les chemins relatifs fonctionnent dans `/cameroun-decouverte/` et une recherche partageable ressemble à `destinations.html?ville=Kribi&categorie=plage`.

Pour publier sous un autre nom, ajuster l'URL du site dans les métadonnées OG du générateur et dans cette documentation. GitHub Pages n'offre pas d'API de réservation : ne pas ajouter de faux formulaire d'envoi réussi.

## Limites documentées

Le catalogue est une sélection, pas un inventaire exhaustif du Cameroun. Beaucoup de lieux ne publient pas de prix ou d'horaires vérifiables. Certains liens cartographiques sont des recherches par nom, sans point d'entrée confirmé. Les visites, autorisations, disponibilités et conditions de déplacement se vérifient auprès des lieux et des sources actuelles. Les contenus ne sont pas mis à jour automatiquement.

La fiche réutilisable nécessite JavaScript ; son aperçu social reste générique sur un hébergement purement statique. Le site ne propose ni paiement, ni réservation, ni avis inventé, ni partenariat revendiqué.
