# HT_Visual : une sélection plus large et localisée

Mise à jour du 2 décembre 2026 pour Cameroun Découverte.

## Sélection réalisée

Le travail initial avait retenu uniquement une présentation nationale. Il avait écarté trop largement les vidéos qui nommaient un lieu ou une région sans correspondre exactement à une ville du catalogue.

Huit publications sont désormais accessibles dans [Vidéos de découverte](https://minlangrayan-ship-i.github.io/cameroun-decouverte/videos.html), depuis l’accueil, la galerie et le pied de page.

| Présentation | Portée conservée | Durée | Publication |
| --- | --- | --- | --- |
| Tagidor | Bangou, Ouest | 35 s | 10 avril 2026 |
| Monts Manengouba et lacs | Massif, Littoral / Sud-Ouest | 28 s | 13 février 2026 |
| Rhumsiki | Lieu nommé, Extrême-Nord | 51 s | 16 janvier 2026 |
| Une escale dans le Noun | Département ; site non précisé | 39 s | 16 avril 2026 |
| Montagnes de l’Ouest | Région ; site non précisé | 46 s | 20 février 2026 |
| Invitation à visiter le Cameroun | Présentation nationale | 58 s | 2 mai 2026 |
| Voyage à travers le Cameroun | Présentation nationale | 34 s | 13 janvier 2026 |
| Film choisi pour l’accueil | Présentation nationale | 36 s | 15 janvier 2026 |

Les URL originales, auteurs, dates, durées et justifications sont conservés dans `data/villes.json`. Les métadonnées des nouvelles publications ont été contrôlées directement sur leurs pages TikTok : identifiant, auteur `ht_visual`, légende, date et durée. Une légende attestant un lieu ne constitue pas un visionnage intégral de tous ses plans.

## Pages concernées

- **Accueil** : les huit présentations peuvent être choisies directement sur la page, par boutons sur ordinateur ou liste déroulante sur mobile. Le lecteur précédent est fermé au changement ; aucune connexion TikTok ne démarre avant le clic de lecture. Le film national est sélectionné initialement. L’accès à la galerie complète et les trois escales restent disponibles.
- **Galerie** : accès aux deux bibliothèques, photographies et vidéos.
- **Vidéos de découverte** : recherche par lieu ou texte, filtre régional, compteur, état vide, réinitialisation et affichage progressif. Les critères sont conservés dans l’URL. Un lien direct vers une carte initialement masquée la révèle.
- **Bafoussam** : compléments de découverte dans l’Ouest, avec Tagidor explicitement situé à Bangou et une publication régionale dont le site exact manque.
- **Foumban** : une publication sur le Noun, distincte du palais de Foumban et sans inventer le nom du site filmé.
- **Nkongsamba** : le Manengouba est présenté comme une autre destination ; sa vidéo ne devient pas une présentation des chutes d’Ekom-Nkam.
- **Rhumsiki** : accessible dans la bibliothèque et depuis l’accueil ; aucune attribution à Bertoua ou Ngaoundéré.

Les prix, les 19 fiches de lieux, les 48 photographies, le préparateur de séjour et les vidéos YouTube sont conservés.

## Sources et limites de l’inventaire

L’intégration publique du créateur a rendu accessibles **11 publications**, dont des publications épinglées. Le profil normal affichait son en-tête mais n’a pas chargé les publications malgré le défilement. Ce relevé n’est donc pas un inventaire exhaustif du compte et ne permet pas de prétendre avoir examiné toutes ses vidéos.

Trois publications restent exclues : un bilan professionnel du vidéaste, un montage dont les destinations ne sont pas suffisamment établies et des chutes non nommées dans la légende. Les décisions figurent dans `editorial/video-review.json`. Les chutes non identifiées ne sont pas attribuées arbitrairement à la Lobé, la Métché ou Ekom-Nkam.

La localisation de Tagidor est recoupée avec [l’adresse officielle de l’établissement](https://tagidorresort.com/contact/). Les accès au Manengouba sont documentés dans [Le Cameroun en un regard, page 91](https://www.prc.cm/files/13/5a/7b/62e5904d72cace17d867b8a5cd52e031.pdf#page=91). Le [MINTOUL répertorie le pic de Rhumsiki](https://mintoul.gov.cm/cameroun-en-decouverte/sites-touristiques/). Ces sources ne fournissent pas de tarifs publiés dans cette intervention et ne garantissent pas les conditions actuelles de déplacement.

## Lecteurs, confidentialité et droits

Chaque lecteur TikTok est créé après un clic, avec ses commandes natives, ses crédits, son plein écran et son lien original. Aucune connexion TikTok ne précède l’activation. Les filtres fonctionnent avec le HTML local et ne demandent rien à TikTok. Un seul lecteur est conservé à la fois ; filtrer une carte active retire son iframe.

Les nouveaux lieux ne disposant pas de photographie déjà autorisée dans le guide, leurs couvertures sont typographiques. Aucune photo d’un autre site n’est présentée comme celle du lieu. Aucun fichier vidéo, miniature distante, extrait sonore ou remontage n’est redistribué. Les captures des essais de lecture restent dans `.runtime/`, hors dépôt et hors publication ; les captures publiques montrent les interfaces et les couvertures du site.

Le chargement d’une iframe, le signal « prêt » et une lecture observée sont distingués. Le rapport réel conserve pour chaque vidéo son état, les refus réseau éventuels et, si la lecture démarre, l’avancement temporel de l’élément vidéo. Une erreur conserve les actions Réessayer, Fermer et Voir sur TikTok.

## Maintenance et commandes

1. Ajouter une publication dans `data/villes.json`, avec un identifiant unique, l’URL canonique, les métadonnées vérifiées et la portée `country`, `place`, `region` ou `city`.
2. Préciser `locationLabel`, `region`, `locationEvidence` et les sources utiles. Utiliser `poster: null` lorsqu’aucune photo autorisée du lieu n’est disponible.
3. Ajouter son identifiant à `libraryVideos`. Pour un complément régional, renseigner `relatedCityIds` dans la vidéo et `relatedTiktokIds` dans la ville. Les vidéos nationales ne sont pas acceptées comme compléments locaux.
4. Réserver `cities[].tiktokIds` aux véritables vidéos de cette ville, avec preuve géographique. Documenter les exclusions dans le registre éditorial.

```powershell
python scripts/build.py
python scripts/validate_presentations.py
python -m unittest discover -s tests -q
node tests/budget.mjs
node tests/video-library.mjs
node tests/home-videos.mjs
python scripts/prepare_site.py
```

Fichiers principaux : `scripts/cities.py`, `scripts/build.py`, `scripts/validate_presentations.py`, `data/villes.json`, `video-library.js`, `tiktok.js`, `script.js`, `style.css`, `scripts/prepare_site.py`, tests et pages HTML générées. `video-library.js` ne dépend d’aucun framework.

Les résultats sont enregistrés séparément dans `tests-videos.json` et `tests-videos-public.json`. Les captures réelles de l’interface se trouvent dans `captures-videos/`. Les analyses axe ciblées ne constituent pas une certification complète d’accessibilité.

## Résultats locaux

- 26 tests Python réussis : liens et images des 38 pages, registre vidéo, rejet d’attributions géographiques incorrectes et contrôles existants des données.
- 6 comparaisons des calculs de budget Python / JavaScript réussies.
- 8 scénarios navigateur ciblés réussis, avec filtres, régions, état vide, rechargement, liens directs, pages de ville, lecture sans JavaScript et retrait d’un lecteur filtré.
- Aucune erreur JavaScript liée à l’application ; zéro violation axe dans les trois états de bibliothèque testés.
- Les huit lecteurs ont été essayés dans Edge. **Sept vidéos ont réellement avancé au-delà de deux secondes**, avec un élément vidéo chargé et sans erreur média. Tagidor échoue avec des refus HTTP 403 et l’erreur TikTok 3001 ; son lien externe et les commandes de secours restent présents.

Ce résultat actualise les premiers essais, où la vidéo nationale ne démarrait pas non plus. Les restrictions peuvent varier selon la publication, la session ou le réseau. Une lecture observée pendant ce contrôle ne garantit pas une disponibilité permanente chez TikTok.

## Publication et vérification en ligne

La version `d583dc3af5ff71e234a508c5999d15653f9b4574` est publiée sur GitHub Pages ; [le déploiement s’est terminé avec succès](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/46871569981).

Les **47 pages et ressources contrôlées** répondent en HTTPS sans connexion et correspondent aux fichiers locaux : [rapport de publication](publication-videos.json).

Les **huit scénarios** ont été exécutés à nouveau sur le site public. Les trois formats de bibliothèque passent les contrôles de filtres et d’accessibilité ciblée ; aucune erreur JavaScript liée à l’application n’a été observée. Le contrôle réel retrouve **sept lectures avec un avancement au-delà de deux secondes**, contre un refus média pour Tagidor (HTTP 403 / erreur 3001). Le résultat par publication figure dans [tests-videos-public.json](tests-videos-public.json).

Captures réelles de l’interface publique, sans republication de plans du créateur :

| Interface | Ordinateur | Téléphone | Tablette |
| --- | --- | --- | --- |
| Bibliothèque | [Capture](captures-videos/bibliotheque-desktop.jpg) | [Capture](captures-videos/bibliotheque-mobile.jpg) | [Capture](captures-videos/bibliotheque-tablette.jpg) |
| Façade Tagidor | [Capture](captures-videos/tagidor-desktop.jpg) | [Capture](captures-videos/tagidor-mobile.jpg) | [Capture](captures-videos/tagidor-tablette.jpg) |
| Escales de l’accueil | [Capture](captures-videos/escales-accueil-desktop.jpg) | [Capture](captures-videos/escales-accueil-mobile.jpg) | [Capture](captures-videos/escales-accueil-tablette.jpg) |

[Complément régional sur Nkongsamba, téléphone](captures-videos/nkongsamba-mobile.jpg).

## Huit vidéos directement sur l’accueil

Le sélecteur corrige la visibilité de la sélection : les autres publications peuvent être consultées sans quitter l’accueil. Les cartes inactives sont conservées dans des gabarits HTML inertes, puis une seule carte est affichée. Les mêmes objets sont réutilisés et l’initialisation des lecteurs est protégée contre les doublons. Les boutons conservent le focus, le choix actif est annoncé et les vidéos ne se lancent pas au changement de sélection.

Sans JavaScript, le film initial et le lien vers les huit publications de la galerie restent accessibles. Les essais spécifiques sont consignés dans `tests-videos-accueil.json` et, après contrôle en ligne, `tests-videos-accueil-public.json`. Les captures se trouvent dans `captures-videos-accueil/`.

Le contrôle local couvre les huit choix sur trois formats, l’usage au clavier, le maintien du focus, l’absence de demandes TikTok avant lecture, la fermeture du lecteur précédent et l’absence de doubles gestionnaires. Les trois analyses axe ne détectent pas de violation. L’essai réel depuis l’accueil a rencontré une erreur TikTok 3001 pour Manengouba lors de cette session ; il n’est pas présenté comme une lecture réussie. Cette vidéo avait avancé pendant les essais précédents de la galerie, ce qui confirme la variabilité déjà documentée sans garantir la lecture dans une nouvelle session.

Le sélecteur est publié avec le commit `549fc4e65064be13ea6c7eb75598e2e3ad6d955c` : [déploiement réussi](https://github.com/minlangrayan-ship-i/cameroun-decouverte/actions/runs/46873101839). Les [47 ressources publiques contrôlées](publication-videos-accueil.json) correspondent aux fichiers locaux. Les [six scénarios sur le site public](tests-videos-accueil-public.json) confirment les interactions et trois états sans violation axe détectée. Dans cet essai réel public, Manengouba renvoie aussi une erreur TikTok 3001 ; `playback` reste donc `false` pour ce scénario. Les attentes du test sont bornées même si aucun élément vidéo ne devient disponible.

- [Sélecteur sur ordinateur](captures-videos-accueil/desktop.jpg)
- [Sélecteur sur téléphone](captures-videos-accueil/mobile.jpg)
- [Sélecteur sur tablette](captures-videos-accueil/tablette.jpg)
