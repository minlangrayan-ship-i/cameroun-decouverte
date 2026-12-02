/* Lecteur officiel au clic : aucun script, cookie ou média TikTok avant activation.
   Les vidéos restent chez leur créateur. Ce module n’en télécharge aucun extrait. */
const ORIGIN = 'https://www.tiktok.com';
let active = null;

export function setupTikTokPlayers(root = document) {
  root.querySelectorAll('[data-tiktok-post]').forEach(card => {
    if (card.dataset.playerInitialized === 'true') return;
    const id = card.dataset.tiktokPost;
    if (!/^\d{18,20}$/.test(id)) return;
    card.dataset.playerInitialized = 'true';
    const preview = card.querySelector('.tiktok-preview');
    const frameBox = card.querySelector('.tiktok-frame');
    const status = card.querySelector('.tiktok-state');
    const close = card.querySelector('[data-close-tiktok]');
    const retry = card.querySelector('[data-retry-tiktok]');
    let iframe = null, loadTimer, bufferTimer, receive;
    const send = type => iframe?.contentWindow?.postMessage({ type, 'x-tiktok-player': true }, ORIGIN);
    function stop(restoreFocus = false) {
      clearTimeout(loadTimer); clearTimeout(bufferTimer);
      if (receive) window.removeEventListener('message', receive);
      send('pause'); iframe?.remove(); iframe = null;
      preview.hidden = false; close.hidden = retry.hidden = true;
      card.dataset.playerState = 'idle';
      status.textContent = 'Lecteur fermé. Vous pouvez recharger la présentation à tout moment.';
      if (active?.card === card) active = null;
      if (restoreFocus) preview.focus({ preventScroll: true });
    }
    function start() {
      active?.stop();
      document.dispatchEvent(new CustomEvent('external-media:activate', { detail: 'tiktok' }));
      active = { card, stop, pause: () => send('pause') };
      preview.hidden = true; close.hidden = retry.hidden = false;
      status.textContent = 'Chargement du lecteur TikTok. Ses choix de cookies peuvent apparaître dans la vidéo.';
      card.dataset.playerState = 'loading';
      iframe = document.createElement('iframe');
      iframe.title = `Vidéo TikTok : ${card.querySelector('h3').textContent}`;
      const url = new URL(`/player/v1/${id}`, ORIGIN);
      // Garder les commandes, les crédits et les sous-titres officiels ; aucune lecture automatique.
      Object.entries({ controls: 1, description: 1, music_info: 1, closed_caption: 1, autoplay: 0, loop: 0, rel: 0 }).forEach(([key, value]) => url.searchParams.set(key, value));
      iframe.src = url.href;
      iframe.allow = 'fullscreen; encrypted-media; picture-in-picture';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.addEventListener('load', () => {
        clearTimeout(loadTimer);
        if (card.dataset.playerState === 'loading') {
          card.dataset.playerState = 'loaded';
          status.textContent = 'Lecteur TikTok chargé. Choisissez vos préférences de cookies, puis lancez la vidéo avec ses commandes. Si la lecture est bloquée, utilisez le lien TikTok.';
        }
      });
      // Ne jamais considérer un simple chargement d’iframe comme une lecture réussie.
      receive = event => {
        if (event.origin !== ORIGIN || event.source !== iframe?.contentWindow) return;
        let message = event.data;
        if (typeof message === 'string') {
          try { message = JSON.parse(message); } catch { return; }
        }
        if (!message || message['x-tiktok-player'] !== true) return;
        if (message.type === 'onPlayerReady') {
          clearTimeout(loadTimer);
          card.dataset.playerState = 'ready';
          status.textContent = 'Lecteur TikTok prêt. Les commandes et le plein écran sont disponibles.';
        }
        if (message.type === 'onStateChange') {
          clearTimeout(bufferTimer);
          const states = { 0: ['ended', 'Vidéo TikTok terminée.'], 1: ['playing', 'Lecture TikTok en cours.'], 2: ['paused', 'Vidéo TikTok en pause.'], 3: ['buffering', 'La vidéo TikTok est en cours de chargement…'] };
          if (states[message.value]) {
            [card.dataset.playerState, status.textContent] = states[message.value];
          }
          if (message.value === 3) bufferTimer = setTimeout(() => {
            status.textContent = 'La lecture TikTok tarde à démarrer. Vous pouvez patienter, réessayer ou ouvrir la vidéo sur TikTok.';
          }, 25000);
        }
        if (message.type === 'onPlayerError' || message.type === 'onError') {
          clearTimeout(bufferTimer);
          card.dataset.playerState = 'error';
          const code = message.value?.errorCode ?? message.value;
          status.textContent = `TikTok signale un problème de lecture${Number.isInteger(code) ? ` (code ${code})` : ''}. Le lien « Voir sur TikTok » reste disponible ; vous pouvez aussi réessayer.`;
        }
      };
      window.addEventListener('message', receive);
      loadTimer = setTimeout(() => {
        status.textContent = 'TikTok ne répond pas encore. Le lecteur peut être bloqué par le navigateur ou le réseau. Réessayez ou utilisez le lien externe.';
      }, 20000);
      frameBox.append(iframe);
      iframe.focus({ preventScroll: true });
    }
    preview.hidden = false;
    preview.addEventListener('click', start);
    retry.addEventListener('click', start);
    close.addEventListener('click', () => stop(true));
    // Une vidéo retirée des résultats ne doit pas conserver son lecteur actif.
    document.addEventListener('tiktok:filter', () => {
      if (card.hidden && iframe) stop();
    });
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      if (!entries[0].isIntersecting && card.dataset.playerState === 'playing') send('pause');
    }, { threshold: .1 }).observe(card);
  });
}
document.addEventListener('visibilitychange', () => { if (document.hidden) active?.pause(); });
document.addEventListener('external-media:activate', event => { if (event.detail !== 'tiktok') active?.pause(); });
