/* Visionneuse partagée : aucun HTML provenant des données, focus rendu à l’ouverture. */
const $ = (selector, root = document) => root.querySelector(selector);
function node(tag, text = '') {
  const result = document.createElement(tag);
  result.textContent = text;
  return result;
}
function sourceLink(label, href) {
  const link = node('a', label);
  const url = new URL(href, document.baseURI);
  if (url.protocol !== 'https:') throw new Error('Source de photographie non HTTPS');
  link.href = url.href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `${label} (nouvel onglet)`);
  return link;
}

export function createPhotoViewer() {
  const dialog = $('#gallery-dialog');
  if (!dialog) return null;
  const image = $('#gallery-image'), caption = $('#gallery-caption');
  let photos = [], index = 0, trigger;
  caption.setAttribute('aria-live', 'polite');
  function show(next) {
    index = (next + photos.length) % photos.length;
    const photo = photos[index];
    image.src = photo.fichier;
    image.alt = photo.alt;
    caption.replaceChildren(
      node('span', `${index + 1} / ${photos.length} · ${photo.caption || photo.lieu} · ${photo.dateLabel || 'Prise de vue non datée'} · ${photo.author} · `),
      sourceLink(photo.license, photo.licenseUrl), node('span', ' · '),
      sourceLink('Page source', photo.sourceUrl),
    );
    const credits = node('a', ' · Crédits et modifications');
    credits.href = `tarifs.html#photo-${photo.id}`;
    caption.append(credits);
    if (photo.contextNote) caption.append(node('span', ` · ${photo.contextNote}`));
    $('#gallery-title').textContent = photo.lieu;
    $('[data-gallery-prev]').hidden = $('[data-gallery-next]').hidden = photos.length < 2;
  }
  $('[data-close-gallery]').addEventListener('click', () => dialog.close());
  $('[data-gallery-prev]').addEventListener('click', () => show(index - 1));
  $('[data-gallery-next]').addEventListener('click', () => show(index + 1));
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      show(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  dialog.addEventListener('click', event => {
    // Un clic sur le fond, pas sur les commandes, referme la visionneuse.
    const rect = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom)) dialog.close();
  });
  dialog.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
  return (list, selected, opener) => {
    if (!list.length) return;
    photos = list; trigger = opener; show(selected);
    if (!dialog.open) dialog.showModal();
  };
}

const normalize = text => text.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
export function setupPhotoLibrary() {
  const root = $('[data-photo-library]');
  if (!root) return;
  const cards = [...root.querySelectorAll('[data-photo-card]')];
  const form = $('#gallery-filters'), query = $('#photo-search'), region = $('#photo-region');
  const status = $('#photo-status'), more = $('#photo-more'), empty = $('#photo-empty');
  const viewer = createPhotoViewer();
  let matches = cards, limit = 12;
  const records = new Map(cards.map(card => [card.dataset.photoCard, {
    ...card.dataset,
    id: card.dataset.photoCard,
    fichier: $('.gallery-photo', card).href,
    alt: $('img', card).alt,
    author: $('[data-author]', card).textContent,
    license: $('[data-license]', card).textContent,
    licenseUrl: $('[data-license]', card).href,
    sourceUrl: $('[data-source]', card).href,
  }]));
  function render() {
    const words = normalize(query.value.trim()).split(/\s+/).filter(Boolean);
    matches = cards.filter(card => (!region.value || card.dataset.region === region.value) && words.every(word => normalize(card.dataset.search).includes(word)));
    const shown = new Set(matches.slice(0, limit));
    cards.forEach(card => { card.hidden = !shown.has(card); });
    status.textContent = `${matches.length} photographie${matches.length > 1 ? 's' : ''} · ${Math.min(limit, matches.length)} affichée${Math.min(limit, matches.length) > 1 ? 's' : ''}`;
    empty.hidden = matches.length > 0;
    more.hidden = limit >= matches.length;
    more.textContent = `Afficher plus de photos (${Math.max(0, matches.length - limit)} restantes)`;
  }
  function writeURL() {
    const url = new URL(location.href);
    url.search = '';
    if (query.value.trim()) url.searchParams.set('q', query.value.trim());
    if (region.value) url.searchParams.set('region', region.value);
    history.replaceState(null, '', url);
  }
  function readURL() {
    const params = new URLSearchParams(location.search);
    query.value = params.get('q') || '';
    const requested = params.get('region') || '';
    if (![...region.options].some(option => option.value === requested)) {
      const option = node('option', requested);
      option.value = requested;
      region.append(option); // Un filtre partagé inconnu reste un véritable « zéro résultat ».
    }
    region.value = requested;
    limit = 12; render();
  }
  form.querySelector('fieldset').disabled = false;
  form.addEventListener('submit', event => { event.preventDefault(); limit = 12; render(); writeURL(); });
  query.addEventListener('input', () => { limit = 12; render(); writeURL(); });
  region.addEventListener('change', () => { limit = 12; render(); writeURL(); });
  form.addEventListener('reset', () => {
    query.value = ''; region.value = ''; limit = 12; render(); writeURL();
  });
  $('[data-photo-reset]').addEventListener('click', () => { form.reset(); query.focus(); });
  more.addEventListener('click', () => {
    const firstNew = matches[limit]; limit += 12; render();
    // Le bouton peut disparaître : poursuivre le parcours clavier au premier nouvel aperçu.
    if (firstNew) $('.gallery-photo', firstNew).focus({ preventScroll: true });
  });
  cards.forEach(card => $('.gallery-photo', card).addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !viewer) return;
    event.preventDefault();
    viewer(matches.map(item => records.get(item.dataset.photoCard)), matches.indexOf(card), event.currentTarget);
  }));
  window.addEventListener('popstate', readURL);
  readURL();
}
