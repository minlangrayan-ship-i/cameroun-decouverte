"""Pages des villes : les lieux et prix viennent du catalogue, les médias sont référencés.
Les textes et attributs de données sont échappés avant publication.
"""

from html import escape
from urllib.parse import urlencode

esc = lambda value: escape(str(value), quote=True)


def tiktok_card(video, image):
    return f"""<article class="tiktok-card" data-tiktok-post="{esc(video['postId'])}" data-player-state="idle"><h3>{esc(video['title'])}</h3><p class="small"><a href="{esc(video['authorUrl'])}" target="_blank" rel="noopener noreferrer">{esc(video['author'])} · @{esc(video['authorHandle'])}</a> · publiée le {esc(video['publishedAt'])} · {video['durationSeconds']} s</p><div class="tiktok-frame"><div class="tiktok-facade">{image(video['poster'],sizes='(max-width: 600px) 90vw, 360px')}<span>Photographie du guide · pas une miniature de la vidéo</span></div><button class="tiktok-preview" type="button" hidden aria-label="Charger le lecteur TikTok : {esc(video['title'])}">▶ Charger le lecteur TikTok</button></div><p>{esc(video['description'])}</p><p class="tiktok-privacy small">Le lecteur externe TikTok est chargé uniquement après votre clic. Il peut utiliser des cookies et proposer ses propres choix de confidentialité.</p><div class="tiktok-actions"><a href="{esc(video['url'])}" target="_blank" rel="noopener noreferrer">Voir sur TikTok ↗<span class="sr-only"> (nouvel onglet)</span></a><button type="button" class="text-link" data-close-tiktok hidden>Fermer le lecteur</button><button type="button" class="text-link" data-retry-tiktok hidden>Réessayer</button></div><p class="tiktok-state small" role="status">Aucune connexion à TikTok avant activation. Vidéo vérifiée le {esc(video['checkedAt'])}.</p><p class="small"><a href="tarifs.html#photo-{esc(video["poster"])}">Source et licence de la photographie d’aperçu</a></p><noscript><p class="small">Ouvrez le lien TikTok pour voir la vidéo ; le lecteur intégré nécessite JavaScript.</p></noscript></article>"""


def home_presentation(city_data, image):
    videos = {p["id"]: p for p in city_data["videos"]}
    if not city_data["homeVideos"]:
        return ""
    return f"""<section class="wrap section country-presentation" id="cameroun-video" aria-labelledby="country-video-title"><div class="country-presentation-copy"><p class="eyebrow">Un autre regard sur le pays</p><h2 id="country-video-title">Le Cameroun,<br>en mouvement.</h2><p>Un regard de vidéaste sur les paysages du pays, avant de choisir votre prochaine escale.</p><p>Découvrez le film de HT_Visual que Frederic Rayan a sélectionné pour présenter le Cameroun.</p><a class="text-link" href="#villes">Choisir une ville ↓</a><p class="small">La photographie d’aperçu provient de la galerie du guide et reste créditée à son auteur. Les images, le montage et la musique de la vidéo restent chez leurs ayants droit ; aucun extrait n’est téléchargé ou remonté ici.</p></div><div>{''.join(tiktok_card(videos[id],image) for id in city_data['homeVideos'])}</div></section>"""


def city_page(city, data, city_data, image, card, ext, photos):
    places = [p for p in data["places"] if p["city"] == city["name"]]
    video_map = {p["id"]: p for p in city_data["videos"]}
    tiktok = "".join(tiktok_card(video_map[id], image) for id in city["tiktokIds"])
    youtube_places = [p for p in places if p["id"] in city["youtubePlaces"]]
    fallback = "".join(
        f"""<article class="city-youtube-fallback"><h3>{esc(place['name'])}</h3>{''.join('<p>'+ext('https://www.youtube.com/watch?v='+v['youtubeId'],v['title']+' · '+v['author'])+'</p>' for v in place['videos'])}</article>"""
        for place in youtube_places
    )
    media = (
        f'<div class="city-tiktoks">{tiktok}</div>'
        if tiktok
        else '<p class="notice">Aucune vidéo TikTok spécifiquement vérifiée pour cette ville n’est sélectionnée pour le moment. Les photographies et les fiches ci-dessous permettent déjà de préparer votre découverte.</p>'
    )
    if youtube_places:
        media += f'<div data-city-youtube="{esc(city["id"])}">{fallback}</div>'
    related = "".join(
        f'<a href="villes/{c["id"]}.html">{esc(c["name"])} ↗</a>'
        for c in city_data["cities"]
        if c["id"] != city["id"]
    )
    cover = photos[city["image"]]
    return f"""<div class="wrap city-page"><nav class="breadcrumbs" aria-label="Fil d’Ariane"><a href="index.html#villes">Villes du Cameroun</a> / {esc(city['name'])}</nav><header class="city-heading"><div><p class="eyebrow">{esc(city['region'])} · Cameroun</p><h1>{esc(city['name'])}</h1><p class="city-tagline">{esc(city['tagline'])}</p><p>{esc(city['description'])}</p><div class="actions"><a class="button primary" href="destinations.html?{urlencode({'ville':city['name']})}">Explorer les lieux</a><a class="button secondary" href="{'#presentation-ville' if tiktok or youtube_places else '#city-places'}">{'Découvrir en vidéo' if tiktok or youtube_places else 'Voir les découvertes'}</a></div></div><figure>{image(city['image'],eager=True,sizes='(max-width: 800px) 95vw, 50vw')}<figcaption>{esc(cover.get('caption',cover['alt']))} · {esc(cover['author'])} · <a href="tarifs.html#photo-{cover['id']}">Crédits et licence</a></figcaption></figure></header><section class="section city-presentations" id="presentation-ville"><p class="eyebrow">Regards sur la destination</p><h2>Découvrir {esc(city['name'])}<br>et ses environs en vidéo.</h2>{media}</section><section class="section" aria-labelledby="city-places"><div class="section-heading"><div><p class="eyebrow">Des repères pour explorer</p><h2 id="city-places">Les lieux du guide.</h2></div><a class="text-link" href="destinations.html?{urlencode({'ville':city['name']})}">Rechercher et filtrer →</a></div><p class="small">Les localisations distinguent la ville et ses environs. Les prix affichés viennent du catalogue documenté ; les vidéos ne confirment ni les tarifs, ni les conditions d’accès actuelles.</p><div class="featured-grid">{''.join(card(p) for p in places)}</div></section><section class="section"><h2>Continuer le voyage.</h2><nav class="city-links" aria-label="Autres villes du Cameroun">{related}</nav><p><a href="galerie.html">Explorer toutes les photographies →</a></p></section></div>"""
