/* JavaScript natif, sans dépendance. Les pages et cartes restent de vrais liens HTML. */
import { presentationVideos, setupBackground } from './media.js';
import { setupPlanner } from './planner.js';
import { createPhotoViewer, setupPhotoLibrary } from './gallery.js';
import { setupTikTokPlayers } from './tiktok.js';
import { setupVideoLibrary, setupHomeVideoPicker } from './video-library.js';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Le menu reste simple : bouton natif, état annoncé et fermeture avec Échap.
const menuButton = $(".menu-toggle");
const navigation = $("#main-nav");
function closeMenu() {
  menuButton.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
}
menuButton.addEventListener("click", () => {
  const open = menuButton.getAttribute("aria-expanded") !== "true";
  menuButton.setAttribute("aria-expanded", String(open));
  navigation.classList.toggle("is-open", open);
});
document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    menuButton.getAttribute("aria-expanded") === "true"
  ) {
    closeMenu();
    menuButton.focus();
  }
});
document.addEventListener("click", (event) => {
  if (!event.target.closest(".site-header")) closeMenu();
});
navigation.addEventListener("click", (event) => {
  if (event.target.closest("a")) closeMenu();
});
matchMedia("(min-width: 801px)").addEventListener("change", closeMenu);
const immersiveHeader = $(".immersive-header");
if (immersiveHeader) {
  const updateHeader = () =>
    immersiveHeader.classList.toggle("is-scrolled", scrollY > 50);
  updateHeader();
  addEventListener("scroll", updateHeader, { passive: true });
}

// Les chaînes JSON sont du texte, jamais du HTML : pas d'innerHTML pour les données.
function element(tag, text = "", className = "") {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}
function internalLink(text, href, className = "") {
  const node = element("a", text, className);
  node.href = href;
  return node;
}
function externalLink(text, href, className = "") {
  const node = internalLink(text, href, className);
  // Les sources éditoriales doivent rester des URL HTTPS valides.
  if (new URL(href).protocol !== "https:") throw new Error("Source non HTTPS");
  node.target = "_blank";
  node.rel = "noopener noreferrer";
  node.append(
    icon("arrow-up-right"),
    element("span", " (nouvel onglet)", "sr-only"),
  );
  return node;
}
function icon(name) {
  const node = element("img", "", "icon");
  node.src = `assets/icons/${name}.svg`;
  node.alt = "";
  node.width = node.height = 20;
  node.setAttribute("aria-hidden", "true");
  return node;
}
function normalise(text) {
  return text
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}
function displayDate(isoDate) {
  return new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC" }).format(new Date(isoDate + "T00:00:00Z"));
}
async function loadJSON(file) {
  const response = await fetch(file);
  if (!response.ok)
    throw new Error(`Chargement impossible (${response.status})`);
  return response.json();
}

// Les filtres combinent ET entre champs ; tous les mots cherchés doivent correspondre.
function setupFilters(data) {
  const catalogue = $("[data-catalogue]");
  if (!catalogue) return; // Sur l'accueil, le formulaire ouvre normalement Destinations.
  const form = $("#search-form");
  const q = $("#q"),
    city = $("#ville"),
    category = $("#categorie");
  const available = data.places;
  const cards = new Map(
    $$(".place-card", catalogue).map((card) => [card.dataset.id, card]),
  );
  const searchText = new Map(
    available.map((p) => [
      p.id,
      normalise(
        [
          p.name,
          p.city,
          p.region,
          p.location,
          p.description,
          ...p.activities,
          ...p.categories.map((c) => data.categories[c]),
        ].join(" "),
      ),
    ]),
  );
  function applyFilters(writeURL = true) {
    const words = normalise(q.value.trim()).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const place of available) {
      const visible =
        (!city.value || place.city === city.value) &&
        (!category.value || place.categories.includes(category.value)) &&
        words.every((word) => searchText.get(place.id).includes(word));
      cards.get(place.id).hidden = !visible;
      if (visible) count++;
    }
    $("#compteur").textContent =
      `${count} lieu${count === 1 ? "" : "x"} ${count === 1 ? "correspond" : "correspondent"} à votre recherche`;
    $("#no-results").hidden = count > 0;
    $("#reset-filters").hidden = !q.value && !city.value && !category.value;
    if (writeURL) {
      const url = new URL(location.href);
      for (const [key, value] of [
        ["q", q.value.trim()],
        ["ville", city.value],
        ["categorie", category.value],
      ]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(null, "", url);
    }
  }
  function fromURL() {
    const params = new URLSearchParams(location.search);
    q.value = (params.get("q") || "").slice(0, 120);
    city.value = params.get("ville") || "";
    category.value = params.get("categorie") || "";
    // Un critère inconnu ne doit pas produire un faux résultat silencieusement.
    for (const [select, key] of [
      [city, "ville"],
      [category, "categorie"],
    ]) {
      const value = params.get(key);
      if (
        value &&
        ![...select.options].some((option) => option.value === value)
      ) {
        const option = element(
          "option",
          `${value.slice(0, 60)} (non répertorié)`,
        );
        option.value = value;
        select.append(option);
        select.value = value;
      }
    }
    applyFilters(false);
  }
  let debounce;
  q.addEventListener("input", () => {
    clearTimeout(debounce);
    debounce = setTimeout(applyFilters, 140);
  });
  [city, category].forEach((select) =>
    select.addEventListener("change", () => applyFilters()),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    clearTimeout(debounce);
    applyFilters();
    $("#compteur").scrollIntoView({
      behavior: reduceMotion ? "instant" : "smooth",
      block: "center",
    });
  });
  function reset() {
    clearTimeout(debounce);
    form.reset();
    q.value = city.value = category.value = "";
    applyFilters();
    q.focus({ preventScroll: true });
  }
  $("#reset-filters").addEventListener("click", reset);
  $("[data-reset]").addEventListener("click", reset);
  addEventListener("popstate", fromURL);
  fromURL();
  document.documentElement.classList.add("js-ready");
}

function createPhoto(
  photo,
  eager = false,
  sizes = "(max-width: 700px) 100vw, 45vw",
) {
  if (!photo) return element("div", "Sans photographie publiée", "photo-unavailable");
  const img = element("img");
  img.src = photo.fichier;
  img.srcset = `${photo.responsiveFile} 640w, ${photo.fichier} ${photo.width}w`;
  img.sizes = sizes;
  img.alt = photo.alt;
  img.width = photo.width;
  img.height = photo.height;
  img.loading = eager ? "eager" : "lazy";
  img.decoding = "async";
  if (eager) img.fetchPriority = "high";
  return img;
}
const placeURL = (id) => `lieux/${encodeURIComponent(id)}.html`;

function relatedCard(place, categories, photos) {
  const article = element("article", "", "place-card");
  const photoLink = internalLink("", placeURL(place.id), "photo-link");
  photoLink.tabIndex = -1;
  photoLink.setAttribute("aria-hidden", "true");
  photoLink.append(
    createPhoto(photos.get(place.image)),
    element("span", categories[place.categories[0]], "photo-tag"),
  );
  const body = element("div", "", "card-body");
  const title = element("h3");
  title.append(internalLink(place.name, placeURL(place.id)));
  const bottom = element("div", "", "card-bottom");
  const arrow = internalLink("", placeURL(place.id), "round-link");
  arrow.setAttribute("aria-label", `Découvrir ${place.name}`);
  arrow.append(icon("arrow-up-right"));
  bottom.append(element("p", place.price.label, "price"), arrow);
  body.append(
    element("p", `${place.city} · ${place.region}`, "eyebrow"),
    title,
    element("p", place.description.split(". ")[0] + ".", "card-description"),
    bottom,
  );
  if (place.notice)
    body.append(
      element("p", "Conditions de déplacement à vérifier", "access-label"),
    );
  article.append(photoLink, body);
  return article;
}

function setupGallery(place, photos, container) {
  const viewer = createPhotoViewer();
  const collection = place.gallery.map(id => photos.get(id));
  const gallery = element("div", "", "detail-gallery");
  place.gallery.forEach((id, i) => {
    const photo = photos.get(id);
    const button = element("button", "", "gallery-thumb");
    button.type = "button";
    button.setAttribute('aria-label', `Agrandir la photo ${i + 1}`);
    button.append(
      createPhoto(photo),
      element("span", `${photo.caption || photo.lieu} · ${photo.dateLabel || 'Prise de vue non datée'}`),
    );
    button.addEventListener("click", () => viewer?.(collection, i, button));
    gallery.append(button);
  });
  container.append(gallery);
}

function renderDetail(data, photoData) {
  const root = $("#detail-root");
  if (!root) return;
  const id = new URLSearchParams(location.search).get("id") || root.dataset.id;
  const place = data.places.find((p) => p.id === id);
  if (!place) {
    root.replaceChildren();
    const message = element("div", "", "page-heading wrap");
    message.append(
      element("p", "Retrouvons le bon chemin", "eyebrow"),
      element("h1", "Ce lieu n’est pas répertorié."),
      element(
        "p",
        "L’adresse est peut-être incomplète. Choisissez un lieu dans le catalogue.",
      ),
      internalLink(
        "Explorer les destinations",
        "destinations.html",
        "button primary",
      ),
    );
    root.append(message);
    document.title = "Lieu non répertorié | Cameroun Découverte";
    return;
  }
  const photos = new Map(photoData.map((photo) => [photo.id, photo]));
  document.title = `${place.name} | Cameroun Découverte`;
  $('meta[name="description"]').content = place.description;
  $('link[rel="canonical"]').href = `https://minlangrayan-ship-i.github.io/cameroun-decouverte/lieux/${place.id}.html`;
  $('meta[name="robots"]').content = 'index,follow';
  const wrap = element("div", "", "wrap");
  const breadcrumb = element("nav", "", "breadcrumbs");
  breadcrumb.setAttribute("aria-label", "Fil d’Ariane");
  breadcrumb.append(
    internalLink("Destinations", "destinations.html"),
    element("span", ` / ${place.city} / ${place.name}`),
  );
  const hero = element("div", "", "detail-hero");
  const heading = element("div", "", "detail-heading");
  heading.append(
    element("p", `${place.city} · ${place.region}`, "eyebrow"),
    element("h1", place.name),
  );
  hero.append(
    createPhoto(
      photos.get(place.image),
      true,
      "(max-width: 1400px) 95vw, 1320px",
    ),
    heading,
  );
  const photoCaption = element("p", "", "photo-caption");
  const mainPhoto = photos.get(place.image);
  if (mainPhoto) photoCaption.append(
    document.createTextNode(
      `Photo : ${mainPhoto.author} · ${mainPhoto.license} · `,
    ),
    internalLink("Source et licence", `tarifs.html#photo-${mainPhoto.id}`),
  );
  else photoCaption.textContent = "Aucune photographie publiée pour ce lieu. Les informations pratiques restent consultables.";
  const layout = element("div", "", "detail-layout");
  const article = element("article", "", "detail-article");
  const tags = element("nav", "", "tags");
  tags.setAttribute("aria-label", "Explorer les catégories du lieu");
  place.categories.forEach((category) =>
    tags.append(
      internalLink(
        data.categories[category],
        `destinations.html?categorie=${category}`,
      ),
    ),
  );
  article.append(tags);
  function section(title, content) {
    const node = element("section");
    node.append(element("h2", title), content);
    article.append(node);
    return node;
  }
  function list(texts) {
    const node = element("ul");
    texts.forEach((text) => node.append(element("li", text)));
    return node;
  }
  section("L’esprit du lieu", element("p", place.description));
  section("Sur place, à votre rythme", list(place.activities));
  section("Les repères pratiques", list(place.practical));
  if (place.notice) {
    const notice = element("aside", "", "notice");
    notice.append(
      element("strong", "Avant de préparer le déplacement"),
      element("p", place.notice),
      externalLink(
        "Consulter les conseils actualisés",
        "https://www.diplomatie.gouv.fr/fr/information-par-pays/cameroun/conseils-aux-voyageurs-securite",
      ),
    );
    article.append(notice);
  }
  if (place.gallery.length) {
    const photoSection = section(
      place.gallery.length > 1 ? "Le lieu en images" : "Regarder le lieu",
      element(
        "p",
        "Photos du lieu identifié ; les crédits et les licences restent accessibles.",
        "small",
      ),
    );
    setupGallery(place, photos, photoSection);
  }
  const videos = presentationVideos(place, mainPhoto);
  if (videos) article.append(videos);
  const sourceList = element("ul", "", "source-list");
  place.sources.forEach((source) => {
    const item = element("li");
    item.append(
      externalLink(source.label, source.url),
      element("span", `Consulté le ${displayDate(source.checkedAt)} · relevé documentaire`, "small"),
    );
    sourceList.append(item);
  });
  section("Sources & vérification", sourceList);
  const aside = element("aside", "", "detail-aside");
  aside.setAttribute("aria-label", "Localisation et tarif");
  aside.append(
    internalLink('Ajouter à mon budget', `preparer.html?lieu=${place.id}`, 'button secondary'),
    element("h2", "Préparer votre visite"),
    element("p", place.price.label, "detail-price"),
    element("p", "FCFA / XAF · franc CFA d’Afrique centrale", "small"),
    element("p", place.price.conditions),
    element(
      "p",
      `Source consultée le ${displayDate(place.checkedAt)}. Tarif et disponibilité à reconfirmer.`,
      "small",
    ),
    internalLink(
      "Voir le tarif et sa source",
      `tarifs.html#${place.id}`,
      "text-link",
    ),
    element("hr"),
    element("h3", "Où se trouve le lieu ?"),
    element("p", place.location),
  );
  // Le nom cartographique concis évite de confondre une étape d'accès et le lieu.
  const mapQuery = place.mapQuery;
  aside.append(
    externalLink(
      "Repérer sur la carte",
      `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: mapQuery })}`,
      "button primary",
    ),
    element(
      "p",
      "Recherche cartographique par nom. Le point d’accès exact est à confirmer auprès du lieu.",
      "small",
    ),
  );
  const provider =
    place.sources.find(
      (s) =>
        !s.url.includes("commons.wikimedia.org") &&
        !s.url.includes("diplomatie.gouv.fr"),
    ) || place.sources[0];
  aside.append(
    externalLink(
      "Consulter le lieu ou sa source",
      provider.url,
      "button secondary",
    ),
  );
  layout.append(article, aside);
  wrap.append(breadcrumb, hero, photoCaption, layout);
  const related = data.places
    .filter((p) => p.id !== place.id)
    .sort((a, b) => {
      const score = (p) =>
        (p.city === place.city ? 5 : 0) +
        p.categories.filter((c) => place.categories.includes(c)).length;
      return score(b) - score(a);
    })
    .slice(0, 3);
  const relatedSection = element("section", "", "section related-section");
  const relatedWrap = element("div", "", "wrap");
  const relatedHeading = element("div", "", "section-heading");
  relatedHeading.append(
    element("h2", "Prolongez la découverte."),
    internalLink("Tous les lieux", "destinations.html", "text-link"),
  );
  const grid = element("div", "", "featured-grid");
  related.forEach((p) => grid.append(relatedCard(p, data.categories, photos)));
  relatedWrap.append(relatedHeading, grid);
  relatedSection.append(relatedWrap);
  root.replaceChildren(wrap, relatedSection);
}

async function initData() {
  if (!$("[data-catalogue]") && !$("#detail-root")) return;
  const catalogue = $("[data-catalogue]");
  const controls = catalogue ? $$("#search-form input, #search-form select, #search-form button") : [];
  // Une saisie rapide ne doit pas être écrasée par l'initialisation asynchrone.
  if (catalogue) {
    catalogue.setAttribute("aria-busy", "true");
    $("#compteur").textContent = "Chargement des filtres…";
    controls.forEach(field => field.disabled = true);
  }
  try {
    const data = await loadJSON("data/lieux.json");
    setupFilters(data);
    controls.forEach(field => field.disabled = false);
    if ($("#detail-root"))
      renderDetail(data, await loadJSON("data/photos.json"));
  } catch (error) {
    console.error("Cameroun Découverte :", error);
    const detail = $("#detail-status");
    if (detail)
      detail.textContent =
        "Impossible de charger la fiche. Réessayez ou consultez les destinations et les tarifs.";
    else {
      const notice = element(
        "p",
        "Les filtres sont temporairement indisponibles. Toutes les fiches restent affichées. Réessayez après actualisation.",
        "notice",
      );
      notice.setAttribute("role", "alert");
      $("#search-form").after(notice);
      $$(
        "#search-form input, #search-form select, #search-form button",
      ).forEach((field) => (field.disabled = true));
    }
  } finally {
    catalogue?.removeAttribute("aria-busy");
  }
}
initData();
setupPlanner();
setupBackground();
setupPhotoLibrary();
setupTikTokPlayers();
setupVideoLibrary();
setupHomeVideoPicker();

// Les pages de ville gardent leurs liens vidéo lisibles si les données ne chargent pas.
async function setupCityMedia() {
  const mount = $('[data-city-youtube]');
  if (!mount) return;
  try {
    const [cityData, catalogue, photos] = await Promise.all([
      loadJSON('data/villes.json'), loadJSON('data/lieux.json'), loadJSON('data/photos.json'),
    ]);
    const city = cityData.cities.find(c => c.id === mount.dataset.cityYoutube);
    if (!city) return;
    const sections = city.youtubePlaces.map(id => {
      const place = catalogue.places.find(p => p.id === id);
      return place && presentationVideos(place, photos.find(p => p.id === place.image));
    }).filter(Boolean);
    if (sections.length) mount.replaceChildren(...sections);
  } catch {
    // Le contenu statique et les liens officiels sont déjà présents : pas de faux lecteur.
  }
}
setupCityMedia();
