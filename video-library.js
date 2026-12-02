/* Catalogue vidéo statique : les filtres ne demandent aucune donnée à TikTok. */
import { setupTikTokPlayers } from './tiktok.js';

export function setupHomeVideoPicker() {
  const picker = document.querySelector('.home-video-picker');
  const mount = document.querySelector('#home-video-player');
  if (!picker || !mount) return;
  const select = picker.querySelector('select');
  const cards = new Map([[select.value, mount.firstElementChild]]);
  document.querySelectorAll('[data-home-video-template]').forEach(template => {
    cards.set(template.dataset.homeVideoTemplate, template.content.firstElementChild.cloneNode(true));
  });
  let current = select.value;
  function choose(id) {
    if (id === current || !cards.has(id)) return;
    const previous = cards.get(current);
    // Fermer le lecteur précédent avant de détacher la carte ; aucune vidéo
    // ne continue en arrière-plan et le focus reste sur le contrôle de choix.
    previous.hidden = true;
    document.dispatchEvent(new CustomEvent('tiktok:filter'));
    const card = cards.get(id);
    card.hidden = false;
    mount.replaceChildren(card);
    setupTikTokPlayers(mount);
    current = select.value = id;
    picker.querySelectorAll('[data-home-video]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.homeVideo === id));
    });
    picker.querySelector('[role=status]').textContent = `${card.querySelector('h3').textContent} : présentation sélectionnée. Chargez le lecteur pour la regarder.`;
  }
  select.addEventListener('change', () => choose(select.value));
  picker.querySelectorAll('[data-home-video]').forEach(button => {
    button.addEventListener('click', () => choose(button.dataset.homeVideo));
  });
  picker.hidden = false;
}

export function setupVideoLibrary() {
  const library = document.querySelector('[data-video-library]');
  if (!library) return;
  const form = library.querySelector('#video-filters');
  const cards = [...library.querySelectorAll('[data-tiktok-post]')];
  const counter = library.querySelector('#video-count');
  const more = library.querySelector('#video-more');
  const normalize = value => value.toLocaleLowerCase('fr').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const initial = new URLSearchParams(location.search);
  form.elements.q.value = (initial.get('q') || '').slice(0, 120);
  const initialRegion = initial.get('region') || '';
  if (![...form.elements.region.options].some(o => o.value === initialRegion)) {
    const option = new Option(`${initialRegion.slice(0,60)} (non répertorié)`, initialRegion);
    form.elements.region.add(option);
  }
  form.elements.region.value = initialRegion;
  let visibleLimit = 6;
  function apply(writeURL = true) {
    const words = normalize(form.elements.q.value.trim()).split(/\s+/).filter(Boolean);
    const region = form.elements.region.value;
    const matches = cards.filter(card => (!region || card.dataset.videoRegion === region) && words.every(word => normalize(card.dataset.videoSearch).includes(word)));
    const anchorIndex = matches.findIndex(card => `#${card.id}` === location.hash);
    if (!writeURL && anchorIndex >= visibleLimit) visibleLimit = anchorIndex + 1;
    const visible = new Set(matches.slice(0, visibleLimit));
    cards.forEach(card => card.hidden = !visible.has(card));
    document.dispatchEvent(new CustomEvent('tiktok:filter'));
    counter.textContent = `${matches.length} vidéo${matches.length === 1 ? '' : 's'} pour ces critères · ${visible.size} affichée${visible.size === 1 ? '' : 's'}`;
    library.querySelector('#video-empty').hidden = matches.length > 0;
    more.hidden = visible.size >= matches.length;
    more.textContent = `Afficher les ${matches.length - visible.size} autres vidéos`;
    if (writeURL) {
      const params = new URLSearchParams();
      if (form.elements.q.value.trim()) params.set('q', form.elements.q.value.trim());
      if (region) params.set('region', region);
      history.replaceState(null, '', location.pathname + (params.size ? '?' + params : ''));
    }
  }
  form.addEventListener('submit', event => { event.preventDefault(); apply(); });
  form.addEventListener('input', () => { visibleLimit = 6; apply(); });
  form.addEventListener('change', () => { visibleLimit = 6; apply(); });
  form.addEventListener('reset', event => {
    event.preventDefault();
    form.elements.q.value = form.elements.region.value = '';
    visibleLimit = 6;
    apply();
  });
  more.addEventListener('click', () => {
    const previous = cards.filter(card => !card.hidden).length;
    visibleLimit += 6;
    apply();
    const firstNew = cards.filter(card => !card.hidden)[previous]?.querySelector('h3');
    if (firstNew) { firstNew.tabIndex = -1; firstNew.focus(); }
  });
  addEventListener('hashchange', () => { apply(false); document.getElementById(location.hash.slice(1))?.scrollIntoView(); });
  form.querySelector('fieldset').disabled = false;
  apply(false);
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}
