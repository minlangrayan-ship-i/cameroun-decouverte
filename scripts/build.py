"""Construit les pages statiques à partir des mêmes données. Python standard, sans framework.
Les textes et attributs sont échappés : une donnée ne devient jamais du code HTML.
"""

import json, html, hashlib, base64
from sections import planner, static_detail
from cities import home_presentation, city_page, video_library
from photo_policy import require_photo_policy
from pathlib import Path
from urllib.parse import urlencode

ROOT = Path(__file__).resolve().parents[1]
require_photo_policy(ROOT)
DATA = json.loads((ROOT / "data/lieux.json").read_text("utf8"))
PHOTOS = json.loads((ROOT / "data/photos.json").read_text("utf8"))
P = {p["id"]: p for p in PHOTOS}
L = {p["id"]: p for p in DATA["places"]}
C = DATA["categories"]
SITE = "https://minlangrayan-ship-i.github.io/cameroun-decouverte/"
MEDIA = json.loads((ROOT / "data/medias.json").read_text("utf8"))["background"]
CITY_DATA = json.loads((ROOT / "data/villes.json").read_text("utf8"))
CITY_BY_NAME = {c["name"]: c for c in CITY_DATA["cities"]}
VIDEO_BY_ID = {v["id"]: v for v in CITY_DATA["videos"]}


def esc(value):
    return html.escape(str(value), quote=True)


def icon(name):
    return f'<img class="icon" src="assets/icons/{name}.svg" width="20" height="20" alt="" aria-hidden="true">'


def image(id, cls="", eager=False, sizes="(max-width: 700px) 100vw, 40vw"):
    if id is None:
        # Une absence est explicite : aucune photo d’un autre lieu ne la remplace.
        return f'<div class="photo-unavailable {esc(cls)}"><span>Sans photographie publiée</span></div>'
    p = P[id]
    small = p.get("responsiveFile", p["fichier"])
    src = p["fichier"]
    if cls == "hero-photo":
        sizes = "(max-width: 540px) 1700px, 100vw"
    extra = (
        ", assets/images/ekom-1920.webp 1920w"
        if id == "ekom" and cls == "experience-photo"
        else ""
    )
    return (
        f'<img class="{cls}" src="{src}" srcset="{small} 640w, {src} {p["width"]}w{extra}" sizes="{sizes}" width="{p["width"]}" height="{p["height"]}" alt="{esc(p["alt"])}" '
        + ('fetchpriority="high" loading="eager"' if eager else 'loading="lazy"')
        + ' decoding="async">'
    )


def link(id):
    return "lieux/" + id + ".html"


def ext(url, label):
    return f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer">{esc(label)}{icon("arrow-up-right")}<span class="sr-only"> (nouvel onglet)</span></a>'


def card(p):
    return f"""<article class="place-card" data-id="{p['id']}"><a class="photo-link" href="{link(p['id'])}" tabindex="-1" aria-hidden="true">{image(p['image'])}<span class="photo-tag">{esc(C[p['categories'][0]])}</span></a><div class="card-body"><p class="eyebrow">{esc(p['city'])} · {esc(p['region'])}</p><h3><a href="{link(p['id'])}">{esc(p['name'])}</a></h3><p class="card-description">{esc(p['description'].split('. ')[0])}.</p><div class="card-bottom"><p class="price">{esc(p['price']['label'])}</p><a class="round-link" href="{link(p['id'])}" aria-label="Découvrir {esc(p['name'])}">{icon('arrow-up-right')}</a></div>{'<p class="access-label">Conditions de déplacement à vérifier</p>' if p.get('notice') else ''}</div></article>"""


def header(active, immersive=False):
    if active.startswith(("lieux/", "villes/")):
        active = "destinations.html"
    if active == "videos.html":
        active = "galerie.html"
    items = [
        ("index.html", "Accueil"),
        ("destinations.html", "Destinations"),
        ("preparer.html", "Préparer mon séjour"),
        ("galerie.html", "Galerie"),
        ("tarifs.html", "Tarifs & sources"),
    ]
    links = "".join(
        f'<a href="{url}"'
        + (' aria-current="page"' if active == url else "")
        + f">{label}</a>"
        for url, label in items
    )
    return f"""<a class="skip-link" href="#contenu">Aller au contenu</a><header class="site-header {'immersive-header' if immersive else ''}"><div class="wrap header-inner"><a class="brand" href="index.html"><strong>Cameroun<span>Découverte.</span></strong></a><button class="menu-toggle" aria-expanded="false" aria-controls="main-nav">{icon('list')}<span>Menu</span></button><nav id="main-nav" aria-label="Navigation principale">{links}</nav><a class="header-cta" href="destinations.html">Trouver une escapade {icon('arrow-up-right')}</a></div></header>"""


def footer():
    return """<footer class="site-footer"><div class="wrap footer-top"><div><a class="brand" href="index.html"><strong>Cameroun<span>Découverte.</span></strong></a><p>Des paysages qui restent.<br>Des repères pour partir informé.</p></div><div><h2>Explorer</h2><a href="destinations.html">Destinations</a><a href="preparer.html">Préparer mon séjour</a><a href="galerie.html">Galerie photo</a><a href="videos.html">Vidéos de découverte</a><a href="tarifs.html">Tarifs & sources</a></div><div><h2>Le guide</h2><a href="tarifs.html#projet">À propos du projet</a><a href="tarifs.html#credits">Photographies & crédits</a><a href="tarifs.html#pratique">Préparer sa visite</a></div><div><h2>Imaginé et réalisé par</h2><p>Frederic Rayan<br><strong>Minlang Ngba</strong></p><a href="https://www.linkedin.com/in/frederic-rayan-minlang-ngba-381938348/" target="_blank" rel="noopener noreferrer">Voir mon profil LinkedIn</a></div></div><div class="wrap footer-bottom"><p>© 2026 Cameroun Découverte · Guide indépendant, sans réservation ni affiliation commerciale.</p><p>Dates de vérification indiquées sur les fiches et les médias.</p></div></footer>"""


def shell(filename, title, description, body, immersive=False, place=None, city=None):
    canonical = SITE + filename
    structured = {
        "@context": "https://schema.org",
        "@type": "WebPage",
        "name": title,
        "description": description,
        "url": canonical,
        "inLanguage": "fr",
        "isPartOf": {"@type": "WebSite", "name": "Cameroun Découverte", "url": SITE},
        "author": {
            "@type": "Person",
            "name": "Frederic Rayan Minlang Ngba",
            "url": "https://www.linkedin.com/in/frederic-rayan-minlang-ngba-381938348/",
        },
    }
    photo_record = P.get(place["image"]) if place else None
    photo = photo_record["fichier"] if photo_record else (None if place else MEDIA["poster"])
    photo_alt = photo_record["alt"] if photo_record else MEDIA["title"]
    if city:
        photo_record = P.get(city["image"])
        photo = photo_record["fichier"] if photo_record else None
        photo_alt = photo_record["alt"] if photo_record else ""
        structured["mainEntity"] = {
            "@type": "City",
            "name": city["name"],
            "url": canonical,
            **({"image": SITE + photo} if photo else {}),
            "containedInPlace": {"@type": "Country", "name": "Cameroun"},
        }
    if filename == "videos.html":
        structured["@type"] = "CollectionPage"
        structured["mainEntity"] = {
            "@type": "ItemList",
            "itemListElement": [
                {"@type": "ListItem", "position": i, "name": VIDEO_BY_ID[id]["title"], "url": SITE + "videos.html#video-" + id}
                for i, id in enumerate(CITY_DATA["libraryVideos"], 1)
            ],
        }
    if filename == "galerie.html":
        structured["mainEntity"] = {
            "@type": "ImageGallery",
            "name": "Galerie photographique du Cameroun",
            "associatedMedia": [
                {
                    "@type": "ImageObject",
                    "name": p["lieu"],
                    "caption": p.get("caption", p["alt"]),
                    "contentUrl": SITE + p["fichier"],
                    "license": p["licenseUrl"],
                    "creditText": p["author"],
                    "acquireLicensePage": p["sourceUrl"],
                }
                for p in PHOTOS
            ],
        }
    if place:
        structured["mainEntity"] = {
            "@type": "TouristAttraction",
            "name": place["name"],
            "description": place["description"],
            **({"image": SITE + photo} if photo else {}),
            "address": {
                "@type": "PostalAddress",
                "description": place["location"],
                "addressRegion": place["region"],
                "addressCountry": "CM",
            },
        }
        structured["breadcrumb"] = {
            "@type": "BreadcrumbList",
            "itemListElement": [
                {"@type": "ListItem", "position": 1, "name": "Accueil", "item": SITE},
                {
                    "@type": "ListItem",
                    "position": 2,
                    "name": "Destinations",
                    "item": SITE + "destinations.html",
                },
                {
                    "@type": "ListItem",
                    "position": 3,
                    "name": place["name"],
                    "item": canonical,
                },
            ],
        }
    ld = json.dumps(structured, ensure_ascii=False).replace("<", "\\u003c")
    digest = base64.b64encode(hashlib.sha256(ld.encode()).digest()).decode()
    csp = f"default-src 'self'; script-src 'self' https://www.youtube.com https://s.ytimg.com 'sha256-{digest}'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://www.youtube-nocookie.com https://www.youtube.com https://www.tiktok.com; media-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"
    base = '<base href="../">' if filename.startswith(("lieux/", "villes/")) else ""
    social_image = f'<meta property="og:image" content="{SITE+photo}"><meta property="og:image:alt" content="{esc(photo_alt)}">' if photo else ""
    page = f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">{base}<meta name="description" content="{esc(description)}"><meta name="author" content="Frederic Rayan Minlang Ngba"><meta name="theme-color" content="#101f2a"><meta http-equiv="Content-Security-Policy" content="{csp}"><meta name="referrer" content="strict-origin-when-cross-origin"><meta name="robots" content="{'noindex,follow' if filename=='lieu.html' else 'index,follow'}"><link rel="canonical" href="{canonical}"><meta property="og:locale" content="fr_FR"><meta property="og:site_name" content="Cameroun Découverte"><meta property="og:url" content="{canonical}"><meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(description)}"><meta property="og:type" content="website">{social_image}<meta name="twitter:card" content="{'summary_large_image' if photo else 'summary'}"><title>{esc(title)} | Cameroun Découverte</title><link rel="icon" href="assets/icons/compass.svg" type="image/svg+xml"><link rel="preload" href="assets/fonts/manrope.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="style.css"><script type="application/ld+json">{ld}</script><script type="module" src="script.js"></script></head><body>{header(filename,immersive)}<main id="contenu" tabindex="-1">{body}</main>{footer()}</body></html>"""
    output = ROOT / filename
    output.parent.mkdir(exist_ok=True)
    output.write_text(page.replace("><", ">\n<") + "\n", "utf8")


def filters():
    cities = sorted({p["city"] for p in DATA["places"]})
    opts = lambda values: "".join(
        f'<option value="{esc(v)}">{esc(label)}</option>' for v, label in values
    )
    return f"""<form class="filter-panel" id="search-form" action="destinations.html" role="search"><label class="search-field">Rechercher un lieu<input id="q" name="q" type="search" placeholder="Un lieu, une envie…" maxlength="120" autocomplete="off"></label><label>Ville ou point de départ<select id="ville" name="ville"><option value="">Toutes les villes</option>{opts([(v,v) for v in cities])}</select></label><label>Votre envie<select id="categorie" name="categorie"><option value="">Toutes les envies</option>{opts(C.items())}</select></label><button class="button primary" type="submit">Explorer {icon('arrow-right')}</button></form>"""


def heading(kicker, title, text):
    return f'<div class="page-heading wrap"><p class="eyebrow">{kicker}</p><h1>{title}</h1><p>{text}</p></div>'


def home():
    previews = "".join(
        f'<a class="hero-preview" href="{link(id)}">{image(id)}<span><small>{i:02d} / {esc(L[id]["city"])}</small><strong>{esc(L[id]["name"])}</strong>{icon("arrow-up-right")}</span></a>'
        for i, id in enumerate(["lobe", "baleng"], 1)
    )
    cities = [(c["name"], c["region"], c["image"], c["tagline"]) for c in CITY_DATA["cities"] if c.get("featured")]
    citycards = "".join(
        f'<a class="city-card" href="villes/{CITY_BY_NAME[city]["id"]}.html">{image(photo)}<span><small>{region}</small><strong>{city}</strong><em>{tagline}</em></span>{icon("arrow-up-right")}</a>'
        for city, region, photo, tagline in cities
    )
    envies = [
        ("plage", "batanga", "Le bord de mer"),
        ("foret", "lobeke", "La nature profonde"),
        ("randonnee", "baleng", "Prendre de la hauteur"),
        ("rochers", "nkolandom", "Rochers & découvertes"),
        ("faune", "mefou", "Observer la faune"),
        ("restaurant", "restaurant", "Le goût du voyage"),
        ("hotel", "hotel", "Poser ses valises"),
        ("shopping", "mall", "Une pause urbaine"),
    ]
    enviecards = "".join(
        f'<a class="envie" href="destinations.html?categorie={cat}">{image(L[photo]["image"])}<span>{label}</span>{icon("arrow-up-right")}</a>'
        for cat, photo, label in envies
    )
    return f"""<section class="hero" aria-labelledby="hero-title"><img class="hero-photo" src="{MEDIA['poster']}" srcset="{MEDIA['posterSmall']} 640w, {MEDIA['poster']} 1280w" sizes="100vw" width="1280" height="720" alt="Chutes d’Ekom-Nkam entourées de forêt, filmées en septembre 2013" fetchpriority="high"><video id="hero-video" class="hero-video" muted loop playsinline preload="none" aria-hidden="true"></video><div class="hero-shade"></div><div class="wrap hero-inner"><p class="eyebrow hero-kicker">Un pays. Des mondes à découvrir.</p><h1 id="hero-title">CAMEROUN</h1><div class="hero-lower"><div class="hero-copy"><p class="hero-tagline">Laissez-vous surprendre<br>par l’Afrique en miniature.</p><p>Le souffle de l’Atlantique, la fraîcheur des hauts plateaux, l’énergie des villes. Votre prochaine découverte commence ici.</p><div class="actions"><a class="button primary" href="destinations.html">Explorer les destinations {icon('arrow-up-right')}</a><a class="light-link" href="preparer.html">Préparer mon séjour</a></div></div><div class="hero-previews">{previews}</div></div><div class="hero-media-control"><button id="video-toggle" type="button" class="video-toggle" hidden>Activer le paysage animé</button><span id="video-status" class="sr-only" role="status"></span></div><p class="hero-caption">Ekom-Nkam · archive de septembre 2013. <a href="tarifs.html#credits-video">Image et vidéo : GuillaumeG</a></p></div></section><div class="wrap floating-search">{filters()}</div>
 {home_presentation(CITY_DATA, image)}
 <section class="wrap section" aria-labelledby="villes"><div class="section-heading"><div><p class="eyebrow">Les premières escales</p><h2 id="villes">Six villes.<br>Mille façons de les vivre.</h2></div><p>Du littoral aux reliefs de l’Adamaoua : choisissez une ville, puis découvrez ses lieux et ses environs.</p></div><div class="city-grid">{citycards}</div></section>
 <section class="featured-section section"><div class="wrap"><div class="section-heading"><div><p class="eyebrow">Le détour en vaut la peine</p><h2>Des lieux qui donnent<br>envie de partir.</h2></div><a class="text-link" href="destinations.html">Toutes les destinations {icon('arrow-right')}</a></div><div class="featured-grid">{''.join(card(L[id]) for id in ['lobe','nkolandom','baleng'])}</div></div></section>
 <section class="wrap section" aria-labelledby="envies"><div class="section-heading"><div><p class="eyebrow">Suivez votre envie</p><h2 id="envies">Quel voyage vous ressemble ?</h2></div><p>Une promenade, un paysage, une bonne table.<br>Explorez à votre rythme.</p></div><div class="envies-grid">{enviecards}</div></section>
 <section class="experience">{image('ekom','experience-photo',False,'100vw')}<div class="wrap experience-copy"><p class="eyebrow">Les chutes d’Ekom-Nkam · Littoral</p><h2>Il y a des paysages<br>qu’on n’oublie pas.</h2><p>Le Nkam, la forêt, la force de l’eau.<br>Découvrez le lieu et préparez une visite accompagnée.</p><a class="button primary" href="{link('ekom')}">Découvrir Ekom-Nkam {icon('arrow-up-right')}</a><a class="image-credit" href="tarifs.html#photo-ekom">Photo et licence</a></div></section>
 <section class="wrap section practical-intro"><div><p class="eyebrow">L’envie de partir, les repères en plus</p><h2>Un beau voyage<br>se prépare aussi.</h2></div><div><p>Un billet d’entrée, un guide et une nuit d’hôtel ne couvrent pas les mêmes services. Retrouvez les unités, les conditions et les sources pour construire votre budget.</p><a class="text-link" href="tarifs.html">Consulter les tarifs et les conseils {icon('arrow-right')}</a><p><a class="text-link" href="preparer.html">Composer une sortie et estimer les coûts →</a></p><p class="small">Guide indépendant créé par Frederic Rayan Minlang Ngba. Les disponibilités et les conditions se confirment auprès des lieux.</p></div></section>"""


def catalogue():
    places = DATA["places"]
    head = heading(
        "Les lieux à découvrir",
        "Votre prochaine<br>découverte est ici.",
        "Explorez tous les lieux du guide, en ville et dans leurs environs. Pour organiser vos visites, choisir vos adresses et estimer les coûts, retrouvez Préparer mon séjour.",
    )
    return (
        head
        + '<div class="wrap catalogue-planning-link"><a class="text-link" href="preparer.html">Organiser mes visites et mon budget →</a></div>'
        + f"""<section class="wrap catalogue-section" data-catalogue="all">{filters()}<div class="results-toolbar"><p id="compteur" role="status" aria-live="polite">{len(places)} lieux à découvrir</p><button class="text-link" id="reset-filters" type="button" hidden>Réinitialiser les filtres</button></div><noscript><p class="notice">Toutes les fiches sont affichées. Les filtres combinés et les détails interactifs nécessitent JavaScript ; les tarifs et crédits restent consultables.</p></noscript><div class="place-grid">{''.join(card(p) for p in places)}</div><div class="empty-state" id="no-results" hidden><p class="eyebrow">Un autre chemin vous attend</p><h2>Aucun lieu pour ces critères.</h2><p>Essayez un nom plus court ou retirez la ville ou la catégorie. Certains lieux se trouvent dans les environs d’une ville.</p><button class="button primary" type="button" data-reset>Voir tous les lieux</button></div><p class="catalogue-note">Un tarif manquant ne signifie pas que le lieu est gratuit. Relevé documentaire du 1 décembre 2026 ; consultez les conditions et les sources de chaque fiche.</p></section>"""
    )


def tarifs():
    rows = "".join(
        f'<tr id="{p["id"]}"><th scope="row"><a href="{link(p["id"])}">{esc(p["name"])}</a><span>{esc(p["city"])} · {esc(p["region"])}</span></th><td><strong>{esc(p["price"]["label"])}</strong><small>Devise : XAF · franc CFA d’Afrique centrale</small></td><td>{esc(p["price"]["conditions"])}</td><td>{ext(p["price"]["sourceUrl"],next(s["label"] for s in p["sources"] if s["url"]==p["price"]["sourceUrl"]))}<small>Consulté le 01/12/2026</small></td></tr>'
        for p in DATA["places"]
    )
    credits = "".join(
        f'<li id="photo-{p["id"]}"><div>{image(p["id"],sizes="180px")}</div><div><h3>{esc(p["lieu"])}</h3><p>{esc(p.get("caption",p["alt"]))}</p><p>{esc(p.get("dateLabel","Prise de vue non datée"))} · {esc(p.get("locality",p["lieu"]))}</p><p>Photographie : {esc(p["author"])}</p><p>{ext(p["sourceUrl"],"Page source")}{ext(p["licenseUrl"],p["license"])}</p><p class="small">{esc(p["modifications"])} Consultation : {esc(p["checkedAt"])}.</p>{"<p class=small>"+esc(p["rightsNote"])+"</p>" if p.get("rightsNote") else ""}</div></li>'
        for p in PHOTOS
    )
    return (
        heading(
            "Tarifs, sources & crédits",
            "Le budget,<br>en toute clarté.",
            "Les bons repères pour préparer une visite, avec les conditions, les sources et les auteurs des images.",
        )
        + f"""<div class="wrap section compact"><nav class="anchor-nav" aria-label="Dans cette page"><a href="#tableau">Tarifs</a><a href="#pratique">Informations pratiques</a><a href="#credits">Crédits photos</a><a href="#projet">Le projet</a></nav><aside class="notice"><strong>Des repères, pas des prix garantis.</strong><p>Les montants sont en FCFA / XAF. Un circuit, une entrée et une nuit d’hôtel ont des unités différentes. Les prix historiques sont signalés ; les autres montants doivent être confirmés auprès du prestataire.</p></aside><section id="tableau"><h2>Tarifs et conditions</h2><p>Le même relevé alimente les cartes, les détails et ce tableau. Sur petit écran, faites défiler le tableau horizontalement.</p><div class="table-scroll" tabindex="0" role="region" aria-label="Tableau des tarifs, défilement horizontal"><table><caption>Consultation documentaire : 1 décembre 2026 · pas de mise à jour automatique</caption><thead><tr><th scope="col">Lieu</th><th scope="col">Prix et unité</th><th scope="col">Ce que le prix couvre</th><th scope="col">Source et date</th></tr></thead><tbody>{rows}</tbody></table></div></section><section id="pratique" class="section"><p class="eyebrow">Avant la visite</p><h2>Des questions simples à poser.</h2><div class="practical-grid"><article><span class="step">01</span><h3>Confirmer l’accès</h3><p>Ouverture, point de rendez-vous, autorisations, accessibilité et état des accès : contactez le lieu avant de vous déplacer.</p></article><article><span class="step">02</span><h3>Préciser la prestation</h3><p>Demandez si le montant couvre l’entrée, le guide, le transport et les éventuels suppléments. Une activité technique nécessite un encadrement adapté.</p></article><article><span class="step">03</span><h3>Vérifier la situation</h3><p>Les conditions de déplacement évoluent selon les zones. Les fiches concernées signalent les recommandations consultées ; vérifiez leur actualité et les consignes locales.</p>{ext('https://www.diplomatie.gouv.fr/fr/information-par-pays/cameroun/conseils-aux-voyageurs-securite','Conseils aux voyageurs')}</article></div></section><section id="credits"><p class="eyebrow">Les images du voyage</p><h2>Des lieux réels. Des auteurs crédités.</h2><p>Photographies camerounaises téléchargées depuis Wikimedia Commons, conservées localement et optimisées. Pas d’image générée. Les licences restent celles de leurs auteurs, sans partenariat avec ce guide.</p><p><a class="text-link" href="galerie.html">Explorer la galerie photographique →</a></p><p class="small">La licence de chaque photographie est indiquée séparément. Elle ne constitue pas une autorisation générale sur les bâtiments ou œuvres représentés. Ce guide reste non commercial ; pour un usage lucratif de ces vues, vérifier aussi les droits sur ces œuvres (article 32 de la <a href="https://www.wipo.int/wipolex/fr/legislation/details/836" target="_blank" rel="noopener noreferrer">loi camerounaise 2000/011</a>).</p><ul class="credit-list">{credits}</ul><p class="small">Polices : Manrope et Bebas Neue, SIL Open Font License ; icônes Phosphor, licence MIT. Licences incluses dans assets/fonts/ et assets/icons/. Les trois maquettes fournies servent de références de composition ; elles ne sont pas redistribuées comme des photographies du Cameroun.</p></section><section id="credits-video" class="section"><p class="eyebrow">Le paysage en mouvement</p><h2>Une archive d’Ekom-Nkam.</h2><p>Vidéo et image de couverture : GuillaumeG · 18 septembre 2013 · {ext(MEDIA['sourceUrl'],'Fichier original sur Wikimedia Commons')} · {ext(MEDIA['licenseUrl'],MEDIA['license'])}</p><p>{esc(MEDIA['modifications'])}</p><p>Cette archive illustre le paysage, pas les conditions d’accès actuelles. Boucle de 8,3 secondes, plus courte que les 10 à 20 secondes envisagées afin de conserver le plan original. Sur mobile, en économie de données ou avec réduction des animations, le fichier vidéo n’est pas téléchargé sans activation volontaire.</p><h3>Présentation TikTok de HT_Visual</h3><p>Le film de présentation du Cameroun est intégré avec le lecteur officiel TikTok uniquement après votre clic, avec le nom du créateur et un lien vers sa publication. Aucun fichier ni extrait vidéo n’est téléchargé ou redistribué. TikTok peut proposer ses propres choix de cookies ; ses restrictions de lecture et sa disponibilité restent sous son contrôle. Une photographie locale créditée sert d’aperçu, sans être présentée comme une image extraite du film.</p><p><a href="https://www.tiktok.com/@ht_visual/video/7595490221253332226" target="_blank" rel="noopener noreferrer">Publication de HT_Visual · 15 janvier 2026</a> · lien et métadonnées vérifiés le 2 décembre 2026.</p><h3>Vidéos de présentation YouTube</h3><p>Le lecteur officiel est chargé uniquement à votre demande. Avant votre clic, l’aperçu est une photo locale du lieu, pas une image extraite de la vidéo. YouTube applique ses propres conditions et règles de confidentialité après activation ; les vidéos restent la propriété de leurs auteurs.</p></section><section id="projet" class="section about-project"><div><p class="eyebrow">À propos du guide</p><h2>Le Cameroun,<br>à portée de découverte.</h2></div><div><p>Un projet conçu et réalisé par <strong>Frederic Rayan Minlang Ngba</strong>, avec assistance IA, pour explorer le Cameroun et apprendre à construire un site web accessible, documenté et utile.</p><p>Ce guide indépendant ne vend aucun voyage. Il n’enregistre aucune réservation, n’utilise aucun compte visiteur et n’installe aucun outil de suivi. Les sites externes ont leurs propres conditions. Les horaires non vérifiés et les prix inconnus sont indiqués comme tels.</p><a class="text-link" href="https://www.linkedin.com/in/frederic-rayan-minlang-ngba-381938348/" target="_blank" rel="noopener noreferrer">Découvrir mon profil LinkedIn {icon('arrow-up-right')}</a></div></section></div>"""
    )


def detail():
    return """<div id="detail-root" class="detail-root" aria-live="polite"><div class="page-heading wrap"><p class="eyebrow">Une destination à découvrir</p><h1>Choisissons un lieu.</h1><p id="detail-status">Chargement des informations…</p><a class="button primary" href="destinations.html">Explorer les destinations</a></div></div><noscript><p class="wrap notice">La fiche réutilisable nécessite JavaScript. Retrouvez toutes les images et les informations dans les destinations et le tableau des tarifs.</p></noscript><dialog id="gallery-dialog" class="gallery-dialog" aria-labelledby="gallery-title"><div class="gallery-controls"><h2 id="gallery-title">Photographie du lieu</h2><button class="button secondary" data-close-gallery>Fermer</button></div><img id="gallery-image" alt=""><p id="gallery-caption"></p><div class="gallery-controls"><button class="button secondary" data-gallery-prev>Image précédente</button><button class="button secondary" data-gallery-next>Image suivante</button></div></dialog>"""


def photo_library():
    """Les images et leurs crédits sont consultables même sans JavaScript.
    JS ne fait qu'ajouter filtres, pagination et agrandissement dans une boîte de dialogue.
    """
    regions = sorted({p["region"] for p in PHOTOS})
    cards = []
    for p in PHOTOS:
        label = p.get("dateLabel", "Prise de vue non datée")
        caption = p.get("caption", p["alt"])
        search = " ".join(
            str(p.get(key, ""))
            for key in [
                "lieu",
                "caption",
                "locality",
                "region",
                "author",
                "capturedYear",
            ]
        )
        related = (
            f'<a class="text-link" href="{link(p["placeId"])}">Découvrir ce lieu {icon("arrow-up-right")}</a>'
            if p.get("placeId")
            else '<p class="small">Repérage photographique · fiche pratique non disponible</p>'
        )
        cards.append(
            f"""<figure class="photo-card" data-photo-card="{p['id']}" data-search="{esc(search)}" data-region="{esc(p['region'])}" data-lieu="{esc(p['lieu'])}" data-caption="{esc(caption)}" data-date-label="{esc(label)}" data-context-note="{esc(p.get('contextNote',''))}"><a class="gallery-photo" href="{p['fichier']}" aria-label="Agrandir : {esc(caption)}">{image(p['id'],sizes='(max-width: 700px) 95vw, (max-width: 1000px) 45vw, 30vw')}<span class="archive-label">{esc(label)}</span><span class="photo-expand" aria-hidden="true">↗</span></a><figcaption><p class="eyebrow">{esc(p['region'])}</p><h2>{esc(p['lieu'])}</h2><p>{esc(caption)}</p><p class="small">{esc(p['locality'])}</p>{'<p class="notice small">'+esc(p['contextNote'])+'</p>' if p.get('contextNote') else ''}<p class="photo-attribution">Photo : <span data-author>{esc(p['author'])}</span> · <a data-license href="{esc(p['licenseUrl'])}" target="_blank" rel="noopener noreferrer">{esc(p['license'])}</a></p><p class="photo-sources"><a data-source href="{esc(p['sourceUrl'])}" target="_blank" rel="noopener noreferrer">Page source<span class="sr-only"> (nouvel onglet)</span></a><a href="tarifs.html#photo-{p['id']}">Crédits et modifications</a></p>{related}</figcaption></figure>"""
        )
    return (
        heading(
            "Galerie photographique",
            "Le Cameroun,<br>en regards.",
            "Littoral, reliefs et forêts : des lieux réels, leurs photographes et l’histoire de chaque image.",
        )
        + '<nav class="wrap media-library-tabs" aria-label="Galeries du Cameroun"><a href="galerie.html" aria-current="page">Photographies</a><a href="videos.html">Vidéos de découverte</a></nav>'
        + f"""<section class="wrap photo-library" data-photo-library><div class="gallery-intro"><p>{len(PHOTOS)} photographies documentées. Les dates indiquent la prise de vue lorsqu’elle est connue, jamais une garantie sur l’état actuel des lieux.</p><a class="text-link" href="tarifs.html#credits">Comprendre les crédits et les droits {icon('arrow-up-right')}</a></div><form id="gallery-filters" action="galerie.html" method="get"><fieldset disabled><legend class="sr-only">Trouver une photographie</legend><div><label for="photo-search">Lieu, ville, auteur ou année</label><input id="photo-search" name="q" type="search" placeholder="Kribi, Tison, 1973…" maxlength="120"></div><div><label for="photo-region">Région</label><select id="photo-region" name="region"><option value="">Toutes les régions</option>{''.join('<option>'+esc(region)+'</option>' for region in regions)}</select></div><button class="button primary" type="submit">Rechercher</button><button class="button secondary" type="reset">Réinitialiser</button></fieldset></form><noscript><p class="notice">Toutes les photographies sont affichées. Cliquez sur une image pour l’ouvrir ; les filtres et la visionneuse nécessitent JavaScript.</p></noscript><p id="photo-status" role="status" aria-live="polite">{len(PHOTOS)} photographies</p><div class="photo-library-grid">{''.join(cards)}</div><div id="photo-empty" class="empty-state" hidden><h2>Aucune photographie pour ces critères.</h2><p>Essayez un autre lieu ou retirez le filtre de région.</p><button class="button primary" type="button" data-photo-reset>Voir toutes les photos</button></div><div class="gallery-more"><button id="photo-more" type="button" class="button secondary" hidden>Afficher plus de photos</button></div><aside class="notice"><strong>Des images pour découvrir, pas une promesse de visite.</strong><p>Une photo ne confirme ni l’ouverture, ni l’accès, ni la sécurité d’un lieu. Les vues de Waza (1992) et du lac Baleng (1973) sont des archives. Consultez les informations pratiques et les conseils aux voyageurs avant de partir.</p></aside></section>"""
        + detail()[detail().index("<dialog") :]
    )


if __name__ == "__main__":
    for p in DATA["places"]:
        assert p["image"] is None or p["image"] in P, p["id"]
        assert all((ROOT / P[i]["fichier"]).is_file() for i in p["gallery"]), p["id"]
    shell(
        "index.html",
        "Le Cameroun, tout un voyage",
        "Explorez les villes et paysages du Cameroun : photos réelles, lieux documentés, tarifs et sources pour préparer votre visite.",
        home(),
        True,
    )
    shell(
        "destinations.html",
        "Destinations et lieux à découvrir",
        "Cherchez un lieu au Cameroun et filtrez par ville, nature, plage, patrimoine ou activité.",
        catalogue(),
    )
    # GitHub Pages ne propose pas de redirection HTTP configurable : une page
    # minimale conserve les anciens liens, sans maintenir un deuxième catalogue.
    (ROOT / "sejour.html").write_text(
        '<!doctype html>\n<html lang="fr"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<meta name="robots" content="noindex,follow">'
        '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; script-src \'self\'; style-src \'self\'; object-src \'none\'; base-uri \'self\'">'
        '<link rel="canonical" href="' + SITE + 'preparer.html">'
        '<link rel="stylesheet" href="style.css">'
        '<title>Préparer mon séjour | Cameroun Découverte</title>'
        '<script src="sejour-redirect.js" defer></script></head><body>'
        '<main class="page-heading wrap"><h1>Séjour &amp; sorties rejoint Préparer mon séjour.</h1>'
        '<p>Retrouvez les idées de visites, les adresses pratiques et votre budget au même endroit.</p>'
        '<a class="button primary" href="preparer.html">Préparer mon séjour</a>'
        '</main></body></html>\n', "utf8"
    )
    shell(
        "tarifs.html",
        "Tarifs, sources et crédits",
        "Tarifs en FCFA/XAF avec unités et conditions, sources datées et crédits des photographies du Cameroun.",
        tarifs(),
    )
    shell(
        "lieu.html",
        "Découvrir un lieu",
        "Une fiche de lieu, ses photographies, sa localisation, ses informations pratiques et les sources des tarifs.",
        detail(),
    )
    shell(
        "preparer.html",
        "Préparer mon séjour",
        "Organisez votre séjour au Cameroun : idées de visites, adresses pour dormir et manger, sélection et budget documenté en FCFA / XAF.",
        planner(DATA),
    )
    dialog = detail()[detail().index("<dialog") :]
    shell(
        "galerie.html",
        "Galerie photos du Cameroun",
        "Des photographies réelles et documentées du Cameroun, avec lieux, dates, auteurs, licences et sources. Explorez la galerie par région.",
        photo_library(),
    )
    shell(
        "videos.html",
        "Vidéos du Cameroun · HT_Visual",
        "Découvrez Tagidor, les monts Manengouba, Rhumsiki, le Noun et les paysages du Cameroun à travers une sélection de vidéos de HT_Visual.",
        video_library(CITY_DATA, image),
    )
    for place in DATA["places"]:
        shell(
            link(place["id"]),
            place["name"] + " · " + place["city"],
            place["description"],
            static_detail(place, P.get(place["image"]), image, ext, C) + dialog,
            place=place,
        )
    for city in CITY_DATA["cities"]:
        shell(
            "villes/" + city["id"] + ".html",
            city["name"] + " · lieux, photos et vidéos",
            city["description"],
            city_page(city, DATA, CITY_DATA, image, card, ext, P),
            city=city,
        )
    urls = (
        [
            "index.html",
            "destinations.html",
            "preparer.html",
            "tarifs.html",
            "galerie.html",
            "videos.html",
        ]
        + [link(p["id"]) for p in DATA["places"]]
        + ["villes/" + c["id"] + ".html" for c in CITY_DATA["cities"]]
    )
    (ROOT / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
        + "".join("<url><loc>" + SITE + u + "</loc></url>" for u in urls)
        + "</urlset>",
        "utf8",
    )
    (ROOT / "robots.txt").write_text(
        "User-agent: *\nAllow: /\nSitemap: " + SITE + "sitemap.xml\n", "utf8"
    )
    print(
        f"8 pages principales + {len(L)} fiches + {len(CITY_DATA['cities'])} villes · {len(P)} photographies."
    )
