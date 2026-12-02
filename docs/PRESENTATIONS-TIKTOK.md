# Présentation TikTok et pages des villes

**État initial de l’intégration.** La sélection a ensuite été enrichie : huit vidéos, une bibliothèque filtrable et des compléments régionaux sont décrits dans [le bilan actuel HT_Visual](VIDEOS-HT-VISUAL.md). Les limites et résultats ci-dessous correspondent aux premiers essais ; les nouveaux rapports distinguent le résultat de chaque publication.

Intervention du 2 décembre 2026 sur Cameroun Découverte, créé par Frederic Rayan Minlang Ngba.

## Ce qui a été ajouté

Le lien fourni, `https://vt.tiktok.com/ZSs99RMbH/`, redirige vers la [publication de HT_Visual](https://www.tiktok.com/@ht_visual/video/7595490221253332226). Le compte est **@ht_visual**, le film dure **36 secondes** et la date de publication indiquée dans les métadonnées publiques est le **15 janvier 2026**. Les métadonnées et le lien ont été contrôlés le 2 décembre 2026.

Une section « Le Cameroun, en mouvement » a été ajoutée à l’accueil, avec une photographie locale créditée, un bouton pour charger le lecteur, l’auteur, la date et le lien vers la publication. Le film est identifié comme une présentation générale du pays. L’aperçu photographique n’est pas présenté comme une miniature du film.

Les six cartes de villes de l’accueil ouvrent désormais de vraies pages. Les **11 villes du catalogue** possèdent une page : Douala, Yaoundé, Kribi, Ngaoundéré, Bafoussam, Bertoua, Ébolowa, Foumban, Nkongsamba, Buéa et Limbé. Les contenus pratiques, les tarifs et les vidéos YouTube proviennent du catalogue existant, sans inventer de prix ni recopier une deuxième base de lieux. Les pages indiquent les localisations réelles des sites et distinguent la ville de ses environs.

Chaque ville possède ses métadonnées SEO, sa photographie créditée, ses lieux et un accès au catalogue filtré. Les liens entre villes permettent aussi d’atteindre les cinq villes complémentaires.

## Couverture vidéo : la limite actuelle

Le profil public de HT_Visual et son intégration officielle ont permis de consulter une sélection de **11 publications accessibles**, dont des publications épinglées. Cette sélection n’est pas un inventaire exhaustif du compte. Elle présente notamment le Cameroun, des paysages de l’Ouest, le Noun, Tagidor, les monts Manengouba et Rhumsiki. Ces publications ne permettent pas d’établir une présentation spécifique des six villes principales du guide.

**Aucune vidéo TikTok spécifique d’une ville n’est donc actuellement publiée sur ces pages.** Le montage national n’a pas été dupliqué en le renommant Douala, Yaoundé ou Bertoua. Les emplacements indiquent honnêtement l’absence de sélection vérifiée. Les vidéos YouTube existantes sont conservées et proposées sur les pages des villes auxquelles leurs fiches sont rattachées, avec les localisations précisées.

Pour compléter cette sélection, il faut les liens directs des publications montrant effectivement chaque ville, ou identifier d’autres créateurs si ce choix est retenu. La préférence entre HT_Visual seul et d’autres créateurs a été demandée ; en l’absence de réponse, ce travail a privilégié le compte choisi par le propriétaire. Une publication au sujet d’un département ou d’un massif ne devient pas automatiquement une vidéo de sa ville de rattachement.

## Intégration et droits

L’intégration emploie le [lecteur officiel TikTok](https://developers.tiktok.com/docs/en/embed-player), dans une iframe créée après activation volontaire. Aucun script TikTok, lecteur, miniature distante ou préconnexion TikTok n’est demandé avant le clic.

Les vidéos restent hébergées par TikTok ; aucun fichier, découpage, extraction de bande-son ou remontage n’est ajouté au dépôt. L’auteur, les commandes, les crédits du lecteur et le lien externe sont conservés. Une intégration ne constitue pas une autorisation de télécharger ou de republier des extraits. Les photos d’aperçu restent régies par leurs propres licences, accessibles depuis les cartes et les crédits du guide.

Le lecteur ne démarre pas automatiquement. TikTok peut afficher ses propres choix de cookies ; le site ne les accepte pas à la place du visiteur. Une fois le lecteur activé, TikTok gère ses connexions, cookies et restrictions. Fermer le lecteur ne prétend pas effacer les données déjà reçues par TikTok.

Les messages du lecteur ne sont acceptés que si l’origine est exactement `https://www.tiktok.com`, si l’émetteur est la fenêtre de l’iframe active et si le marqueur du protocole est présent. Les textes sont affectés avec `textContent`. La politique de sécurité ajoute uniquement le domaine du lecteur à `frame-src`, sans autoriser de scripts tiers supplémentaires dans la page.

## Résultat réel du test de lecture

Le lecteur officiel affiche le créateur, la publication et les commandes. Après refus des cookies facultatifs et lancement avec les commandes natives, **les serveurs média TikTok refusent la diffusion dans cet environnement** : réponses HTTP **403** de `v16-webapp-prime.tiktok.com` et `v19-webapp-prime.tiktok.com`, puis erreur **3001 / PLAYBACK_ERROR**.

Le même essai sur la vidéo d’exemple de la documentation TikTok échoue aussi, avec des refus média ou `ERR_BLOCKED_BY_ORB`. Cela montre que le problème ne concerne pas uniquement la publication de HT_Visual, mais ne permet pas de conclure que la lecture fonctionne sur tous les autres appareils ou réseaux. Aucun contournement de TikTok ni téléchargement de ses fichiers n’a été tenté.

**La lecture TikTok n’est pas annoncée comme opérationnelle ou validée.** Le site différencie chargement de l’iframe, lecteur prêt, mise en mémoire tampon, lecture effective et erreur. Un délai de chargement ne devient pas un faux succès. Un message, un bouton Réessayer, la fermeture du lecteur et le lien « Voir sur TikTok » restent accessibles.

## Architecture et maintenance

- `data/villes.json` : pages des villes, identifiants des présentations retenues et métadonnées TikTok.
- `scripts/cities.py` : HTML statique de la présentation et des pages de ville.
- `tiktok.js` : activation, commandes, pause hors écran/onglet inactif, erreurs et fermeture.
- `script.js` / `media.js` : réutilisation des vidéos YouTube sur les pages de ville et coordination de la pause entre lecteurs.
- `scripts/build.py` : construction, chemins relatifs, données structurées et sitemap.
- `scripts/validate_presentations.py` : contrôle des liens, des identifiants et des correspondances géographiques.
- `scripts/prepare_site.py` : inclut les villes et le module dans l’artefact statique GitHub Pages.

Pour une nouvelle vidéo de ville, ajouter son entrée dans `videos` avec `scope: "city"`, le véritable `cityId`, un `locationEvidence` explicitant la correspondance, l’auteur, les dates, la durée et une photographie d’aperçu déjà autorisée. Référencer ensuite son identifiant dans `cities[].tiktokIds`. Le validateur refuse qu’une présentation nationale soit utilisée comme vidéo spécifique d’une ville. Toute nouvelle sélection demande aussi un contrôle visuel et un essai du lecteur ; la validation JSON ne prouve pas le contenu du film ni sa lisibilité.

```powershell
python scripts/validate_presentations.py
python scripts/catalogue.py generate
python scripts/build.py
python -m unittest discover -s tests -q
python scripts/prepare_site.py
npm run dev
```

Avec les dépendances de développement installées, dans un autre terminal :

```powershell
npm run test:browser
npm run test:tiktok
```

## Vérifications et captures

Les rapports distinguent les contrats d’interface **simulés** du résultat du lecteur **réel**. Ils conservent `playback: false` lorsque la lecture n’a pas été observée.

- 22 tests Python : données, liens des 37 pages, sources et tarifs, plus rejet d’une vidéo nationale affectée à une ville, de liens non canoniques et de correspondances non documentées.
- 6 comparaisons de calcul de budget Python / JavaScript.
- Tests navigateur des trois formats, recherche et liens, navigation, absence de JavaScript, 11 pages de ville et données SEO.
- Contrôles de la façade TikTok : zéro requête avant activation, fermeture, focus, pause, erreur simulée, nouvelle tentative et rejet de messages étrangers.
- Contrôle réel : lecteur chargé et erreur du fournisseur observée ; lecture non confirmée.
- Sur la nouvelle page de Yaoundé, la présentation YouTube de la Méfou a réellement démarré dans Edge sur téléphone ; rapport `docs/verification-youtube-ville.json`.
- Contrôles axe sur six états accueil/ville, sans violation détectée dans ces états. Ils ne constituent pas une certification complète d’accessibilité.

Rapport : `docs/tests-tiktok.json`. Les tests publics, lorsqu’ils sont présents, sont enregistrés séparément dans `docs/tests-tiktok-public.json`.

- [Accueil sur ordinateur](captures-tiktok/accueil-desktop.jpg)
- [Accueil sur téléphone](captures-tiktok/accueil-mobile.jpg)
- [Page de ville sur téléphone](captures-tiktok/ville-mobile.jpg)
- [Lecteur réel sur téléphone et résultat observé](captures-tiktok/lecteur-reel-mobile.jpg)

## Publication vérifiée

Version publiée sur GitHub Pages pour le commit `adcb8dfef1846b1f046f04dde7b3555de17edd7e` :

- [Accueil et présentation du Cameroun](https://minlangrayan-ship-i.github.io/cameroun-decouverte/#cameroun-video)
- [Exemple de page de ville : Yaoundé](https://minlangrayan-ship-i.github.io/cameroun-decouverte/villes/yaounde.html)

**147 ressources publiques** ont été comparées aux fichiers locaux : pages, données, scripts, styles et photographies. Toutes répondent en HTTPS avec le contenu attendu ; le site s’ouvre sans authentification et HTTPS reste imposé. Rapport : `docs/publication-tiktok.json`.

Les **11 scénarios de présentation et de ville** ont été exécutés à nouveau sur le site public, avec zéro erreur JavaScript liée à l’application et zéro violation axe dans les six états examinés. Les captures ont été actualisées depuis cette version publique. Les scénarios de contrat simulé sont identifiés comme tels.

Le test réel public confirme également la **limite de lecture TikTok** : erreur 3001 et refus média HTTP 403, avec `playback: false`. Les contrôles d’interface réussis ne sont donc pas présentés comme une validation de la lecture vidéo. Les liens directs, l’erreur explicite et la nouvelle tentative restent disponibles.

Les deux éléments restant à compléter sont une lecture TikTok effectivement vérifiée depuis un appareil/réseau accepté par le fournisseur et les liens de présentations spécifiques des villes. Aucun abonnement payant, secret ou compte visiteur n’est nécessaire au fonctionnement du site statique ; les restrictions propres à TikTok ne sont pas levées par cette intégration.
