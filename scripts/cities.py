"""Pages des villes : les lieux et prix viennent du catalogue, les médias sont référencés.
Les textes et attributs de données sont échappés avant publication.
"""

from html import escape
from urllib.parse import urlencode

esc = lambda value: escape(str(value), quote=True)


def tiktok_card(video, image):
    # Sans photographie autorisée du lieu, une couverture typographique évite
    # d’attribuer l’image d’une cascade ou d’une ville à une autre destination.
    if video.get("poster"):
        facade = (
            image(video["poster"], sizes="(max-width: 600px) 90vw, 360px")
            + "<span>Photographie du guide · pas une miniature de la vidéo</span>"
        )
        credit = f'<p class="small"><a href="tarifs.html#photo-{esc(video["poster"])}">Source et licence de la photographie d’aperçu</a></p>'
    else:
        facade = f'<div class="video-cover"><span class="eyebrow">HT_Visual · Cameroun</span><strong>{esc(video["locationLabel"])}</strong><span>Présentation sur TikTok</span></div>'
        credit = '<p class="small">Couverture typographique ; les images de la vidéo se chargent dans le lecteur officiel.</p>'
    sources = "".join(
        f'<p class="small"><a href="{esc(s["url"])}" target="_blank" rel="noopener noreferrer">{esc(s["label"])}</a> · consulté le {esc(s["checkedAt"])}</p>'
        for s in video.get("locationSources", [])
    )
    search = " ".join(
        [
            video["title"],
            video["description"],
            video.get("locationLabel", ""),
            video.get("region", ""),
        ]
    )
    return f"""<article id="video-{esc(video['id'])}" class="tiktok-card {'video-typographic' if not video.get('poster') else ''}" data-tiktok-post="{esc(video['postId'])}" data-video-region="{esc(video.get('region','Cameroun'))}" data-video-search="{esc(search)}" data-player-state="idle">
<p class="eyebrow video-location">{esc(video.get('region','Cameroun'))} · {esc(video.get('locationLabel','Cameroun'))}</p><h3>{esc(video['title'])}</h3>
<p class="small"><a href="{esc(video['authorUrl'])}" target="_blank" rel="noopener noreferrer">{esc(video['author'])} · @{esc(video['authorHandle'])}</a> · publiée le {esc(video['publishedAt'])} · {video['durationSeconds']} s</p>
<div class="tiktok-frame"><div class="tiktok-facade">{facade}</div><button class="tiktok-preview" type="button" hidden aria-label="Charger le lecteur TikTok : {esc(video['title'])}">▶ Charger le lecteur TikTok</button></div>
<p>{esc(video['description'])}</p>{sources}<p class="tiktok-privacy small">Le lecteur externe TikTok est chargé uniquement après votre clic. Il peut utiliser des cookies et proposer ses propres choix de confidentialité.</p>
<div class="tiktok-actions"><a href="{esc(video['url'])}" target="_blank" rel="noopener noreferrer">Voir sur TikTok ↗<span class="sr-only"> (nouvel onglet)</span></a><button type="button" class="text-link" data-close-tiktok hidden>Fermer le lecteur</button><button type="button" class="text-link" data-retry-tiktok hidden>Réessayer</button></div>
<p class="tiktok-state small" role="status">Aucune connexion à TikTok avant activation. Lien et métadonnées contrôlés le {esc(video['checkedAt'])}.</p>{credit}<noscript><p class="small">Ouvrez le lien TikTok pour voir la vidéo ; le lecteur intégré nécessite JavaScript.</p></noscript></article>"""


def video_library(city_data, image):
    videos = {v["id"]: v for v in city_data["videos"]}
    selected = [videos[id] for id in city_data["libraryVideos"]]
    regions = sorted({v["region"] for v in selected})
    return f"""<div class="page-heading wrap"><p class="eyebrow">Les regards de HT_Visual</p><h1>Le Cameroun,<br>en vidéo.</h1><p>Des lieux nommés, des paysages régionaux et des invitations au voyage. Choisissez une destination et retrouvez le regard du créateur, avec ses publications originales.</p></div>
<nav class="wrap media-library-tabs" aria-label="Galeries du Cameroun"><a href="galerie.html">Photographies</a><a href="videos.html" aria-current="page">Vidéos de découverte</a></nav>
<section class="wrap video-library" data-video-library aria-label="Sélection vidéo"><form id="video-filters" action="videos.html" role="search"><fieldset disabled><legend class="sr-only">Trouver une vidéo</legend><label>Lieu ou mot-clé<input type="search" name="q" maxlength="120" placeholder="Rhumsiki, Tagidor, montagne…"></label><label>Région ou portée<select name="region"><option value="">Toutes les régions</option>{''.join('<option>'+esc(r)+'</option>' for r in regions)}</select></label><button class="button primary" type="submit">Rechercher</button><button class="button secondary" type="reset">Réinitialiser</button></fieldset></form>
<h2 class="sr-only">Les vidéos sélectionnées</h2><p id="video-count" role="status">{len(selected)} vidéos sélectionnées</p><div class="video-library-grid">{''.join(tiktok_card(v,image) for v in selected)}</div><p id="video-empty" class="notice" hidden>Aucune vidéo pour ces critères. Essayez un autre lieu ou retirez le filtre de région.</p><button id="video-more" class="button secondary" type="button" hidden>Voir les autres vidéos</button>
<aside class="notice video-editorial-note"><h2>Un regard sur les lieux.</h2><p>La localisation reprend ce que le créateur nomme et les sources indiquées. Lorsqu’un site précis manque dans sa légende, il reste présenté à l’échelle de sa région. Les publications ne confirment ni les tarifs, ni l’accès actuel aux lieux.</p><p>Cette sélection ne représente pas l’ensemble du compte. <a href="https://www.tiktok.com/@ht_visual" target="_blank" rel="noopener noreferrer">Voir toutes les publications chez HT_Visual ↗</a></p><p>Chaque lecteur reste facultatif. En cas de restriction TikTok, le lien vers la publication reste disponible.</p></aside><noscript><p class="notice">Toutes les vidéos sélectionnées et leurs liens sont affichés. Les filtres et lecteurs intégrés nécessitent JavaScript.</p></noscript></section>"""


def home_presentation(city_data, image):
    videos = {p["id"]: p for p in city_data["videos"]}
    if not city_data["homeVideos"]:
        return ""
    previews = "".join(
        f'<a href="videos.html#video-{id}"><span class="eyebrow">{esc(videos[id]["region"])}</span><strong>{esc(videos[id]["title"])}</strong><span>{videos[id]["durationSeconds"]} secondes · découvrir ↗</span></a>'
        for id in city_data.get("homeDiscoveryVideos", [])
    )
    initial_id = city_data["homeVideos"][0]
    choices = city_data["homeVideos"] + [
        id for id in city_data["libraryVideos"] if id != initial_id
    ]
    picker = f"""<div class="home-video-picker" hidden>
<label class="home-video-select-label">Choisir parmi les {len(choices)} vidéos<select id="home-video-select">{''.join('<option value="'+esc(id)+'">'+esc(videos[id]['title'])+' · '+str(videos[id]['durationSeconds'])+' s</option>' for id in choices)}</select></label>
<div class="home-video-choices" role="group" aria-label="Choisir une vidéo du créateur">{''.join('<button type="button" class="home-video-choice" data-home-video="'+esc(id)+'" aria-pressed="'+('true' if id == initial_id else 'false')+'"><strong>'+esc(videos[id]['title'])+'</strong><span>'+esc(videos[id]['region'])+' · '+str(videos[id]['durationSeconds'])+' s</span></button>' for id in choices)}</div>
<p id="home-video-status" class="small" role="status">{len(choices)} vidéos à parcourir. Choisissez une présentation, puis chargez son lecteur.</p></div>"""
    templates = "".join(
        f'<template data-home-video-template="{esc(id)}">{tiktok_card(videos[id],image)}</template>'
        for id in choices
        if id != initial_id
    )
    return f"""<section class="wrap section country-presentation" id="cameroun-video" aria-labelledby="country-video-title"><div class="country-presentation-copy"><p class="eyebrow">Les regards de HT_Visual</p><h2 id="country-video-title">Le Cameroun,<br>en mouvement.</h2><p>Tagidor, Manengouba, Rhumsiki, le Noun… Parcourez les lieux et les paysages du créateur directement ici.</p>{picker}<a class="button secondary" href="videos.html">Explorer les {len(videos)} vidéos dans la galerie →</a><p class="small">Les images, le montage et la musique restent chez leurs ayants droit. Les lecteurs officiels se chargent au clic ; aucun extrait n’est téléchargé ou remonté ici.</p></div><div id="home-video-player">{tiktok_card(videos[initial_id],image)}</div>{templates}</section><section class="wrap video-discoveries" aria-labelledby="more-video-title"><h2 id="more-video-title">D’autres escales du créateur.</h2><div class="video-discovery-links">{previews}</div></section>"""


def city_page(city, data, city_data, image, card, ext, photos):
    places = [p for p in data["places"] if p["city"] == city["name"]]
    video_map = {p["id"]: p for p in city_data["videos"]}
    tiktok = "".join(tiktok_card(video_map[id], image) for id in city["tiktokIds"])
    youtube_places = [p for p in places if p["id"] in city["youtubePlaces"]]
    fallback = "".join(
        f"""<article class="city-youtube-fallback"><h3>{esc(place['name'])}</h3>{''.join('<p>'+ext('https://www.youtube.com/watch?v='+v['youtubeId'],v['title']+' · '+v['author'])+'</p>' for v in place['videos'])}</article>"""
        for place in youtube_places
    )
    has_media = bool(tiktok or youtube_places or city.get("relatedTiktokIds"))
    media = (
        f'<div class="city-tiktoks">{tiktok}</div>'
        if tiktok
        else '<p class="notice">Aucune vidéo TikTok spécifiquement vérifiée pour cette ville n’est sélectionnée pour le moment. Les photographies et les fiches ci-dessous permettent déjà de préparer votre découverte.</p>'
    )
    if youtube_places:
        media += f'<div data-city-youtube="{esc(city["id"])}">{fallback}</div>'
    regional = [video_map[id] for id in city.get("relatedTiktokIds", [])]
    if regional:
        if not tiktok and not youtube_places:
            media = '<p class="small">Les publications suivantes présentent des lieux et paysages de la région. Chaque carte précise sa localisation.</p>'
        media += (
            '<section class="regional-videos"><p class="eyebrow">Prolonger la découverte</p><h3>Autres lieux et paysages de la région</h3><p>Les localisations ci-dessous distinguent la ville, les autres communes et les paysages régionaux.</p><div class="city-tiktoks">'
            + "".join(tiktok_card(v, image) for v in regional)
            + "</div></section>"
        )
    media += '<p class="city-video-library-link"><a class="text-link" href="videos.html">Explorer toutes les vidéos de HT_Visual →</a></p>'
    related = "".join(
        f'<a href="villes/{c["id"]}.html">{esc(c["name"])} ↗</a>'
        for c in city_data["cities"]
        if c["id"] != city["id"]
    )
    cover = photos.get(city["image"])
    caption = (f'{esc(cover.get("caption",cover["alt"]))} · {esc(cover["author"])} · <a href="tarifs.html#photo-{cover["id"]}">Crédits et licence</a>'
               if cover else 'Aucune photographie publiée pour cette ville. Explorez ses lieux et les informations du guide.')
    return f"""<div class="wrap city-page"><nav class="breadcrumbs" aria-label="Fil d’Ariane"><a href="index.html#villes">Villes du Cameroun</a> / {esc(city['name'])}</nav><header class="city-heading"><div><p class="eyebrow">{esc(city['region'])} · Cameroun</p><h1>{esc(city['name'])}</h1><p class="city-tagline">{esc(city['tagline'])}</p><p>{esc(city['description'])}</p><div class="actions"><a class="button primary" href="destinations.html?{urlencode({'ville':city['name']})}">Explorer les lieux</a><a class="button secondary" href="{'#presentation-ville' if has_media else '#city-places'}">{'Découvrir en vidéo' if has_media else 'Voir les découvertes'}</a></div></div><figure>{image(city['image'],eager=True,sizes='(max-width: 800px) 95vw, 50vw')}<figcaption>{caption}</figcaption></figure></header><section class="section city-presentations" id="presentation-ville"><p class="eyebrow">Regards sur la destination</p><h2>Découvrir {esc(city['name'])}<br>et ses environs en vidéo.</h2>{media}</section><section class="section" aria-labelledby="city-places"><div class="section-heading"><div><p class="eyebrow">Des repères pour explorer</p><h2 id="city-places">Les lieux du guide.</h2></div><a class="text-link" href="destinations.html?{urlencode({'ville':city['name']})}">Rechercher et filtrer →</a></div><p class="small">Les localisations distinguent la ville et ses environs. Les prix affichés viennent du catalogue documenté ; les vidéos ne confirment ni les tarifs, ni les conditions d’accès actuelles.</p><div class="featured-grid">{''.join(card(p) for p in places)}</div></section><section class="section"><h2>Continuer le voyage.</h2><nav class="city-links" aria-label="Autres villes du Cameroun">{related}</nav><p><a href="galerie.html">Explorer toutes les photographies →</a></p></section></div>"""
