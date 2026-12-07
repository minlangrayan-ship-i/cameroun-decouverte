"""Sections complémentaires. Le HTML publié est échappé, sans dépendance Python."""

import html


def esc(value):
    return html.escape(str(value), quote=True)


def planner(data):
    cities = "".join(
        f"<option>{esc(v)}</option>"
        for v in sorted({p["city"] for p in data["places"]})
    )
    interests = "".join(
        f'<label><input type="checkbox" name="interest" value="{esc(k)}"> {esc(v)}</label>'
        for k, v in data["categories"].items()
    )
    # Les adresses proviennent du catalogue unique : ni prix ni fiches dupliqués.
    addresses = "".join(
        f'''<article class="practical-address" data-address="{esc(p['id'])}">
<div><p class="eyebrow">{esc(p['city'])} · {esc(" / ".join(data['categories'][c] for c in p['categories']))}</p>
<h3><a href="lieux/{esc(p['id'])}.html">{esc(p['name'])}</a></h3>
<p>{esc(p['price']['label'])}</p></div>
<button type="button" class="text-link" data-address-toggle="{esc(p['id'])}" aria-pressed="false" hidden>Ajouter à ma sélection</button></article>'''
        for p in data['places'] if p['group'] == 'sejour'
    )
    return f"""<header class="page-heading wrap planning-heading"><p class="eyebrow">Organiser, choisir, prévoir</p>
<h1>Préparer mon séjour.</h1><p>Vous avez repéré des lieux ? Passez à l’organisation : choisissez vos visites, trouvez où dormir ou manger et rassemblez les coûts connus.</p>
<a class="text-link" href="destinations.html">Encore à la recherche d’un lieu ? Explorer les destinations →</a></header>
<nav class="wrap planning-steps" aria-label="Étapes de préparation">
<a href="#planner"><span>01</span><strong>Choisir mes visites</strong><small>Une ville, mes envies, des idées</small></a>
<a href="#adresses"><span>02</span><strong>Trouver mes adresses</strong><small>Dormir, manger, faire une pause</small></a>
<a href="#budget-panel"><span>03</span><strong>Comprendre mon budget</strong><small>Coûts connus et dépenses manquantes</small></a></nav>
<section class="wrap planner-layout" id="planner" aria-label="Composer mon séjour">
<form id="planner-form" class="planner-controls"><h2>Mon séjour</h2>
<label>Ville de séjour<select name="city"><option value="">Toutes les villes</option>{cities}</select></label>
<label>Temps disponible<select name="duration"><option value="demi-journee">Une demi-journée</option><option value="journee" selected>Une journée</option><option value="plusieurs-jours">Plusieurs jours</option></select></label>
<fieldset><legend>Ce qui vous attire</legend><div class="interest-options">{interests}</div></fieldset>
<div class="number-fields"><label>Personnes<input type="number" name="people" min="1" max="100" value="1" required></label><label>Nuits<input type="number" name="nights" min="0" max="365" value="0" required></label><label>Chambres<input type="number" name="rooms" min="1" max="100" value="1" required></label></div>
<label>Budget total disponible (FCFA / XAF)<input type="number" name="budget" min="0" max="1000000000" step="1" placeholder="Facultatif"></label>
<p class="small">Un sous-total inférieur à votre budget ne garantit pas que toutes les dépenses y tiennent. Les durées de visite et de trajet restent à vérifier.</p>
<button class="button primary" type="submit" disabled>Afficher mes idées</button></form>
<div class="planning-content"><h2>Des idées pour mes visites</h2><p id="planner-status" role="status">Chargement des idées…</p><div id="planner-results"></div><button id="more-ideas" class="button secondary" type="button" hidden>Voir les autres idées</button>
<section id="adresses" class="practical-addresses" aria-labelledby="addresses-title"><p class="eyebrow">Les repères du quotidien</p><h2 id="addresses-title">Dormir, manger, faire une pause.</h2>
<p>Ces adresses complètent vos visites. Consultez leurs conditions et confirmez les prix et les disponibilités auprès des établissements.</p>
<label class="address-search">Chercher une adresse pratique<input type="search" name="address" form="planner-form" maxlength="120" placeholder="Nom, restaurant, hôtel…"></label>
<p id="addresses-status" class="small" role="status">Les {sum(p['group'] == 'sejour' for p in data['places'])} adresses du guide.</p>
<div class="address-list">{addresses}</div><div id="addresses-empty" class="notice" hidden><p>Aucune adresse documentée pour ces critères. Cela ne signifie pas qu’il n’en existe pas sur place.</p><button class="text-link" type="button" id="show-all-addresses">Voir toutes les adresses du guide</button></div>
<p class="small">Une adresse sans prix confirmé n’est pas considérée comme gratuite. Aucune réservation n’est effectuée sur ce site.</p>
<p id="selection-status" class="sr-only" role="status"></p></section>
<section id="budget-panel" class="budget-panel" aria-labelledby="budget-title"><p class="eyebrow">Votre sélection</p><h2 id="budget-title">Construire un budget transparent.</h2><p>Ajoutez des visites ou des adresses à votre sélection.</p></section>
<details class="planner-extra"><summary>Ajouter un autre lieu du catalogue</summary><p class="small">Ces lieux ne sont pas automatiquement recommandés dans un circuit. Consultez leurs conditions avant de préparer un déplacement.</p><div id="extra-places"></div></details>
<noscript><p class="notice">Le préparateur et le calcul nécessitent JavaScript. Les adresses ci-dessus, les fiches documentées et le <a href="tarifs.html">tableau des tarifs</a> restent accessibles.</p></noscript></div></section>"""


def static_detail(place, photo, image, ext, categories):
    """Version lisible sans JavaScript et indexable ; le JS ajoute ensuite la galerie."""
    p = place
    hero_image = image(p["image"], eager=True, sizes="(max-width: 1400px) 95vw, 1320px")

    def items(values):
        return "<ul>" + "".join(f"<li>{esc(v)}</li>" for v in values) + "</ul>"

    videos = "".join(
        f'<article><h3>{esc(v["title"])}</h3><p>{esc(v["author"])} · publication : {esc(v.get("publishedAt", "date non renseignée"))}</p><p>{esc(v["description"])}</p>{ext("https://www.youtube.com/watch?v="+v["youtubeId"], "Voir sur YouTube")}</article>'
        for v in p.get("videos", [])
    )
    caption = (f'Photo : {esc(photo["author"])} · {esc(photo["license"])} · <a href="tarifs.html#photo-{esc(photo["id"])}">Source et licence</a>'
               if photo else 'Aucune photographie publiée pour ce lieu. Les informations pratiques restent consultables.')
    return f"""<div id="detail-root" class="detail-root" data-id="{esc(p['id'])}"><div class="wrap"><nav class="breadcrumbs" aria-label="Fil d’Ariane"><a href="destinations.html">Destinations</a> / {esc(p['city'])} / {esc(p['name'])}</nav><div class="detail-hero">{hero_image}<div class="detail-heading"><p class="eyebrow">{esc(p['city'])} · {esc(p['region'])}</p><h1>{esc(p['name'])}</h1></div></div><p class="photo-caption">{caption}</p><div class="detail-layout"><article class="detail-article"><section><h2>L’esprit du lieu</h2><p>{esc(p['description'])}</p></section><section><h2>Sur place, à votre rythme</h2>{items(p['activities'])}</section><section><h2>Les repères pratiques</h2>{items(p['practical'])}</section>{'<aside class="notice">'+esc(p['notice'])+'</aside>' if p.get('notice') else ''}{'<section><h2>Découvrir en vidéo</h2>'+videos+'</section>' if videos else ''}<section><h2>Sources & vérification</h2>{''.join('<p>'+ext(s['url'],s['label'])+' · consulté le '+esc(s['checkedAt'])+'</p>' for s in p['sources'])}</section></article><aside class="detail-aside"><h2>Préparer votre visite</h2><p class="detail-price">{esc(p['price']['label'])}</p><p>FCFA / XAF</p><p>{esc(p['price']['conditions'])}</p><h3>Où se trouve le lieu ?</h3><p>{esc(p['location'])}</p><a class="button primary" href="preparer.html?lieu={esc(p['id'])}">Ajouter à mon budget</a></aside></div></div></div>"""
