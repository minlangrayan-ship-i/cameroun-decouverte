/* Aucun lecteur ni script YouTube n'est demandé avant le clic du visiteur. */
const make = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
let apiPromise, activePlayer;
function youtubeAPI() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error("Le lecteur YouTube ne répond pas.")),
      16000,
    );
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.onerror = () => {
      clearTimeout(timer);
      reject(new Error("Le chargement de YouTube est bloqué."));
    };
    document.head.append(script);
  }).catch((error) => {
    apiPromise = null;
    throw error;
  });
  return apiPromise;
}
export function presentationVideos(place, photo) {
  if (!place.videos?.length) return null;
  const section = make("section", null, "presentation-videos");
  section.append(make("h2", "Découvrir en vidéo"));
  section.append(
    make(
      "p",
      photo ? "Le lecteur officiel YouTube se charge à votre demande. Les images d’aperçu ci-dessous sont des photographies du lieu." : "Le lecteur officiel YouTube se charge à votre demande, sans aperçu photographique.",
      "small",
    ),
  );
  place.videos.forEach((video, index) => {
    const article = make("article", null, "video-card"),
      title = make("h3", video.title),
      frame = make("div", null, "video-frame");
    const button = make("button", null, "video-preview");
    button.type = "button";
    button.setAttribute("aria-label", `Lire sur cette page : ${video.title}`);
    if (photo) {
      const img = make("img");
      img.src = photo.responsiveFile;
      img.alt = "";
      img.width = 640;
      img.height = 360;
      img.loading = "lazy";
      button.append(img);
    }
    button.append(make("span", "▶ Lire la vidéo YouTube", "video-play"));
    frame.append(button);
    const status = make(
      "p",
      photo ? "Aperçu photographique du lieu · aucune connexion à YouTube avant votre clic." : "Sans aperçu photographique · aucune connexion à YouTube avant votre clic.",
      "small video-state",
    );
    status.setAttribute("role", "status");
    const external = make("a", "Voir sur YouTube ↗");
    external.href = `https://www.youtube.com/watch?v=${video.youtubeId}`;
    external.target = "_blank";
    external.rel = "noopener noreferrer";
    article.append(
      title,
      make(
        "p",
        `${video.author} · ${video.publishedAt ? "publiée le " + new Date(video.publishedAt + "T00:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC" }) : "date de publication non renseignée"} · archive`,
        "small",
      ),
      frame,
      make("p", video.description),
      external,
      status,
      make(
        "p",
        `Lien vérifié le ${new Date(video.checkedAt + "T00:00:00Z").toLocaleDateString("fr-FR", { timeZone: "UTC" })}. Les accès et tarifs actuels ne sont pas déduits de cette vidéo.`,
        "small",
      ),
    );
    button.addEventListener("click", async () => {
      document.dispatchEvent(new CustomEvent('external-media:activate', { detail: 'youtube' }));
      button.disabled = true;
      status.textContent = "Chargement du lecteur officiel YouTube…";
      let timeout;
      const failure = (message) => {
        clearTimeout(timeout);
        frame.replaceChildren(button);
        button.disabled = false;
        status.textContent =
          message +
          " Utilisez « Voir sur YouTube » si la vidéo est supprimée, restreinte ou refuse l’intégration.";
      };
      try {
        const YT = await youtubeAPI();
        activePlayer?.destroy();
        const target = make("div");
        target.id = `youtube-${place.id}-${index}`;
        frame.replaceChildren(target);
        timeout = setTimeout(() => failure("Le lecteur ne répond pas."), 16000);
        activePlayer = new YT.Player(target, {
          host: "https://www.youtube-nocookie.com",
          videoId: video.youtubeId,
          width: "100%",
          height: "100%",
          playerVars: {
            controls: 1,
            fs: 1,
            playsinline: 1,
            origin: location.origin,
            autoplay: 0,
          },
          events: {
            onReady: (event) => {
              clearTimeout(timeout);
              const iframe = event.target.getIframe();
              iframe.title = video.title;
              iframe.setAttribute("allowfullscreen", "");
              iframe.setAttribute(
                "referrerpolicy",
                "strict-origin-when-cross-origin",
              );
              status.textContent =
                "Lecteur prêt. Lancez la lecture avec les commandes YouTube ; le plein écran est disponible.";
              iframe.focus();
            },
            onStateChange: (event) => {
              if (event.data === 1)
                status.textContent =
                  "Lecture YouTube en cours. Les commandes et le plein écran restent disponibles.";
            },
            onError: (event) =>
              failure(
                `Vidéo indisponible dans ce lecteur (code ${event.data}).`,
              ),
          },
        });
      } catch (error) {
        failure(error.message);
      }
    });
    section.append(article);
  });
  return section;
}

document.addEventListener('external-media:activate', event => {
  if (event.detail !== 'youtube') activePlayer?.pauseVideo?.();
});

export async function setupBackground() {
  const video = document.querySelector("#hero-video"),
    button = document.querySelector("#video-toggle");
  if (!video || !button) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)"),
    small = matchMedia("(max-width: 800px)"),
    status = document.querySelector("#video-status");
  let visible = true,
    userPaused = false,
    activated = false,
    manual = false,
    media;
  const allowed = () =>
    manual ||
    (!motion.matches && !small.matches && !navigator.connection?.saveData);
  const label = () => {
    button.textContent = video.paused
      ? "Reprendre le paysage animé"
      : "Mettre le paysage en pause";
    button.setAttribute("aria-pressed", String(!video.paused));
  };
  async function play() {
    if (!allowed() || !visible || document.hidden || userPaused) return;
    try {
      await video.play();
      video.classList.add("is-playing");
      label();
    } catch {
      if (userPaused || document.hidden || !visible) return;
      video.classList.remove("is-playing");
      button.textContent = "Activer le paysage animé";
      status.textContent =
        "L’image fixe est conservée ; la lecture automatique est indisponible.";
    }
  }
  async function activate() {
    try {
      if (!media) {
        const r = await fetch("data/medias.json");
        if (!r.ok) throw new Error();
        media = (await r.json()).background;
      }
      if (!activated || video.error) {
        const source = media.sources.find((s) => video.canPlayType(s.type));
        if (!source) throw new Error();
        video.src = source.src;
        video.muted = true;
        activated = true;
      }
      await play();
    } catch {
      status.textContent =
        "Le paysage animé est indisponible. L’image fixe reste affichée.";
      button.textContent = "Réessayer le paysage animé";
    }
  }
  button.hidden = false;
  button.addEventListener("click", () => {
    if (!activated || video.error) {
      manual = true;
      userPaused = false;
      activate();
    } else if (video.paused) {
      userPaused = false;
      play();
    } else {
      userPaused = true;
      video.pause();
    }
  });
  video.addEventListener("pause", label);
  video.addEventListener("play", label);
  video.addEventListener("error", () => {
    video.classList.remove("is-playing");
    status.textContent =
      "Vidéo indisponible : affichage de l’image de couverture.";
    button.textContent = "Activer le paysage animé";
  });
  new IntersectionObserver(
    (entries) => {
      visible = entries[0].isIntersecting;
      if (!visible) video.pause();
      else if (activated) play();
    },
    { threshold: 0.1 },
  ).observe(video.closest(".hero"));
  document.addEventListener("visibilitychange", () =>
    document.hidden ? video.pause() : activated && play(),
  );
  function preferencesChanged() {
    manual = false;
    if (!allowed()) {
      video.pause();
      video.removeAttribute("src");
      video.load();
      activated = false;
      video.classList.remove("is-playing");
      button.textContent = "Activer le paysage animé";
    } else activate();
  }
  motion.addEventListener("change", preferencesChanged);
  small.addEventListener("change", preferencesChanged);
  if (allowed()) {
    // L'interface et l'image de couverture passent avant le téléchargement vidéo.
    if (document.readyState === "complete") activate();
    else addEventListener("load", activate, { once: true });
  }
}
