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
    return f"""<div class="page-heading wrap"><p class="eyebrow">Votre voyage, vos repères</p><h1>Une envie de partir.<br>Un début de parcours.</h1><p>Choisissez vos envies et composez une sélection. Les coûts connus sont séparés des dépenses qui restent à confirmer.</p></div>
<section class="wrap planner-layout" id="planner"><form id="planner-form" class="planner-controls"><h2>Votre point de départ</h2><label>Ville de séjour<select name="city"><option value="">Toutes les villes</option>{cities}</select></label><label>Temps disponible<select name="duration"><option value="demi-journee">Une demi-journée</option><option value="journee" selected>Une journée</option><option value="plusieurs-jours">Plusieurs jours</option></select></label><fieldset><legend>Ce qui vous attire</legend><div class="interest-options">{interests}</div></fieldset><div class="number-fields"><label>Personnes<input type="number" name="people" min="1" max="100" value="1" required></label><label>Nuits<input type="number" name="nights" min="0" max="365" value="0" required></label><label>Chambres<input type="number" name="rooms" min="1" max="100" value="1" required></label></div><label>Budget total disponible (FCFA / XAF)<input type="number" name="budget" min="0" max="1000000000" step="1" placeholder="Facultatif"></label><p class="small">Un sous-total inférieur à votre budget ne garantit pas que toutes les dépenses y tiennent. Les durées de visite et de trajet restent à vérifier.</p><button class="button primary" type="submit" disabled>Afficher mes idées</button></form><div><p id="planner-status" role="status">Chargement des idées…</p><div id="planner-results"></div><section id="budget-panel" class="budget-panel" aria-labelledby="budget-title"><p class="eyebrow">Votre sélection</p><h2 id="budget-title">Construire un budget transparent.</h2><p>Ajoutez des lieux depuis les idées proposées.</p></section><details class="planner-extra"><summary>Ajouter un autre lieu ou un hébergement</summary><p class="small">Ces lieux ne sont pas automatiquement recommandés dans un circuit. Consultez leurs conditions avant de préparer un déplacement.</p><div id="extra-places"></div></details><noscript><p class="notice">Le préparateur nécessite JavaScript. Le tableau des tarifs et les fiches documentées restent accessibles.</p></noscript></div></section>"""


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
    return f"""<div id="detail-root" class="detail-root" data-id="{esc(p['id'])}"><div class="wrap"><nav class="breadcrumbs" aria-label="Fil d’Ariane"><a href="destinations.html">Destinations</a> / {esc(p['city'])} / {esc(p['name'])}</nav><div class="detail-hero">{hero_image}<div class="detail-heading"><p class="eyebrow">{esc(p['city'])} · {esc(p['region'])}</p><h1>{esc(p['name'])}</h1></div></div><p class="photo-caption">Photo : {esc(photo['author'])} · {esc(photo['license'])} · <a href="tarifs.html#photo-{esc(photo['id'])}">Source et licence</a></p><div class="detail-layout"><article class="detail-article"><section><h2>L’esprit du lieu</h2><p>{esc(p['description'])}</p></section><section><h2>Sur place, à votre rythme</h2>{items(p['activities'])}</section><section><h2>Les repères pratiques</h2>{items(p['practical'])}</section>{'<aside class="notice">'+esc(p['notice'])+'</aside>' if p.get('notice') else ''}{'<section><h2>Découvrir en vidéo</h2>'+videos+'</section>' if videos else ''}<section><h2>Sources & vérification</h2>{''.join('<p>'+ext(s['url'],s['label'])+' · consulté le '+esc(s['checkedAt'])+'</p>' for s in p['sources'])}</section></article><aside class="detail-aside"><h2>Préparer votre visite</h2><p class="detail-price">{esc(p['price']['label'])}</p><p>FCFA / XAF</p><p>{esc(p['price']['conditions'])}</p><h3>Où se trouve le lieu ?</h3><p>{esc(p['location'])}</p><a class="button primary" href="preparer.html?lieu={esc(p['id'])}">Ajouter à mon budget</a></aside></div></div></div>"""
