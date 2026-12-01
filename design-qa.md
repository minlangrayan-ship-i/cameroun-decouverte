# Vérification visuelle — Cameroun Découverte

## Cible et périmètre

Refonte d'un guide touristique statique. Les références servent à la composition et à la hiérarchie, pas à recopier les paysages étrangers ou à reproduire pixel pour pixel une autre marque. La contrainte prioritaire est de montrer des lieux camerounais réels, documentés et réutilisables.

Sources visuelles réellement ouvertes dans le dossier Téléchargements :

- `Travel Agency Landing Page UI Design – Triplio.jpg` : 736 × 1104 pixels.
- `1032520652057780971.jpg` : 735 × 514 pixels, référence Foxico / Indonesia.
- `Travel Website Design & Development _ VOYAGER Japan.jpg` : 736 × 1317 pixels.

Implémentation exécutée dans Microsoft Edge, captures Playwright, densité `deviceScaleFactor: 1` : desktop 1440 × 1000 CSS pixels, téléphone 390 × 844, tablette 768 × 1024. Les PNG complets ont la largeur correspondante ; leur hauteur varie avec le contenu. Aucun décor de navigateur n'est inclus. Les références desktop n'ont pas de variante mobile ; le mobile est donc évalué contre les exigences fonctionnelles et d'accessibilité du brief.

## Comparaisons effectivement réalisées

Les sources et le rendu ont été réunis **dans les mêmes planches comparatives**, puis ouverts pour examen. Le cadre externe bleu de Triplio et le cadre turquoise de Foxico ont été retirés de la comparaison des interfaces ; les images ont été réduites proportionnellement, sans prétendre à une égalité de pixels entre trois compositions différentes et le nouveau site.

- Vue générale : `.runtime/qa-history/comparaison-references-v5.jpg`, 1440 × 1120. Trois références normalisées en haut, véritable accueil exécuté en dessous.
- Détails : `.runtime/qa-history/comparaison-detail-v5.jpg`, 1440 × 1020. Recherche et cartes Triplio face aux champs et aux six villes du site ; carte et recherche mobiles en taille lisible.
- Les comparaisons v3 et v4 ainsi que les captures initiales restent dans `.runtime/qa-history/` sur la machine. Elles contiennent les maquettes fournies : elles ne sont pas redistribuées dans le dépôt public, faute de licence de redistribution établie.

Preuves finales partageables : [accueil ordinateur](docs/captures/accueil-desktop.png), [accueil mobile](docs/captures/accueil-mobile.png), [recherche](docs/captures/recherche-desktop.png), [carte mobile](docs/captures/carte-mobile.png), [fiche mobile](docs/captures/lieu-mobile.png), [index complet](docs/CAPTURES.md).

## Historique des constats et corrections

1. **P1 — Icônes de villes surdimensionnées.** Le sélecteur d'image de carte appliquait le format de la photographie à l'icône. Correction : dimensions explicites de 20 × 20 pixels pour `.city-card > .icon`. Preuve post-correction : `villes-desktop.png` et `accueil-mobile.png`.
2. **P2 — Sujet d'accueil peu net sur téléphone.** Le choix responsive d'une image de 640 pixels ne tenait pas compte du grand recadrage vertical. Correction : photographie de 1920 pixels dans le hero mobile ; les petites cartes conservent leurs variantes légères. Preuve : accueil mobile final et contrôle `decode()` des images.
3. **P2 — Débordement horizontal sur Tarifs.** Les libellés visuellement masqués des liens du tableau étaient positionnés par rapport au document. Correction à la source : conteneur de tableau positionné, défilement limité à ce conteneur. Mesure : largeur de document 390 pixels pour une fenêtre de 390 pixels, sans masquer arbitrairement l'overflow global.
4. **P2 — Texte de la dernière carte coupé sur mobile.** Une hauteur de photo héritée de la grille tablette occupait toute la carte. Correction : hauteur automatique des photos dans les cartes réorganisées. Ajout d'une assertion navigateur comparant le bas du texte au bas de la carte. Preuve : `carte-mobile.png`, fiche et accueil mobiles finaux.
5. **P2 — Petits textes secondaires.** Relecture visuelle des crédits et légendes : plusieurs tailles étaient sous 12 pixels. Correction : minimum de 12 pixels pour ces textes, descriptions de cartes à 14 pixels. Les titres et paragraphes gardent leur hiérarchie. Captures finales régénérées.
6. **P2 — Déplacement pendant le chargement mobile.** Le chargement de la police faisait changer de rang une action du hero, avec un CLS de laboratoire de 0,143. Correction : deux rangées stables et lisibles pour les actions sur téléphone. Nouveau test identique avec cache vide, réseau et CPU ralentis : aucun déplacement enregistré sur mobile dans la mesure finale. Voir `docs/performance-locale.json`.
7. **P2 — Initialisation des filtres.** Une interaction extrêmement rapide pouvait précéder le chargement JSON et être réinitialisée. Correction : état de chargement annoncé, contrôles temporairement désactivés puis activés après application des paramètres. Test de régression avec réponse JSON retardée et recherche préremplie.

Les images incomplètes observées dans les premières prévisualisations étaient également liées à des connexions réinitialisées avec le serveur Python HTTP/1.0 de cet environnement. Les ressources existaient. Le serveur local fourni utilise HTTP/1.1 ; toutes les images ont ensuite été décodées avec succès. Ce constat n'est pas présenté comme une panne GitHub Pages.

## Surfaces de fidélité examinées

- **Typographie** : Bebas Neue pour les grands titres, inspirée de la force condensée de Voyager ; Manrope pour les textes et contrôles. Le nom CAMEROUN domine comme chez Triplio. Pas de texte principal aplati dans une image. Retours à la ligne contrôlés aux trois largeurs ; polices locales et graisses vérifiées.
- **Rythme et disposition** : grande photo d'arrivée, navigation discrète, texte à gauche et aperçus décalés à droite comme chez Foxico ; recherche flottante ; six cartes de ville ; sélection, entrées compactes et paysage éditorial. L'alternance clair/nuit remplace volontairement une page entièrement sombre afin de lire les informations pratiques.
- **Couleurs** : bleu nuit `#101f2a`, papier `#f8f7f3`, accent chaud `#f0b879`. L'accent identifie surtout les actions. Overlays renforcés sur les photos pour rendre les textes lisibles ; focus visible et états actifs distincts. Axe ne sait pas conclure automatiquement tous les contrastes sur image : ces zones ont aussi été examinées visuellement, sans revendication de certification.
- **Images** : sujets réels, photographies locales, cadrages vérifiés dans la grille et les vues principales. Pas d'Indonésie, du Japon ou de montagne étrangère présentés comme Cameroun. Sources, auteurs, licences et modifications accessibles. La vue panoramique du mont Ngaoundéré se recadre davantage dans une carte verticale ; la fiche donne accès à l'image complète.
- **Contenu** : aucun avis, chiffre de fréquentation, remise ou partenariat inventé. Libellés de prix avec unités et réserves, sources différentes pour patrimoine et prestation lorsque nécessaire. Aucune commande ou réservation simulée. La signature du créateur et la navigation restent du texte accessible.

## Interactions et limites vérifiées

Les 30 scénarios navigateur ont réussi : cinq types de page aux trois formats, recherche combinée et URL, menu, état vide, fiches, clavier, galerie, sources de prix, animations réduites, échec de chargement et contenu sans JavaScript. Les essais tactiles supplémentaires valident le menu et la galerie dans un contexte mobile à écran tactile émulé. Aucune erreur JavaScript du site dans les parcours normaux ; aucune ressource locale en erreur.

Les 15 audits axe ne remontent aucune violation dans les états testés. Les contrôles automatisés ne remplacent ni un test exhaustif avec lecteur d'écran, ni des essais sur tous les téléphones. Les états sur fond photographique comportent des vérifications automatiques incomplètes, signalées dans le rapport JSON.

## Checklist de livraison

- [x] Sources et rendu comparés ensemble ; différences intentionnelles expliquées.
- [x] Constats P1/P2 corrigés et rendus recapturés.
- [x] Titres, boutons, filtres et liens réels, utilisables au clavier.
- [x] Photos téléchargées, optimisées, identifiées et créditées.
- [x] Rendu ordinateur, tablette et téléphone vérifié dans Edge.
- [x] Aucun P0/P1/P2 visuel encore ouvert dans le périmètre testé.

final result: passed
