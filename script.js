// 1. Retrouver les éléments de la page avec les sélecteurs du cours.
const filtre = document.querySelector("#ville");
const lieux = document.querySelectorAll(".lieu");
const compteur = document.querySelector("#compteur");
const barre = document.querySelector("#filtres");

// 2. Vérifier que le filtre existe avant de l'utiliser.
if (filtre !== null) {
  barre.hidden = false;

  function filtrer() {
    let nombre = 0;
    for (const lieu of lieux) {
      const ville = lieu.getAttribute("data-ville");
      const visible = filtre.value === "toutes" || ville === filtre.value;
      lieu.hidden = !visible;
      if (visible) {
        nombre = nombre + 1;
      }
    }
    // textContent remplace seulement du texte, sans interpréter de HTML.
    compteur.textContent = nombre + (nombre > 1 ? " lieux affichés" : " lieu affiché");
  }

  // 3. L'événement change lance la fonction après le choix d'une ville.
  filtre.addEventListener("change", filtrer);

  // Petit complément : le lien d'une ville sur l'accueil peut préremplir le filtre.
  const villeDemandee = new URLSearchParams(window.location.search).get("ville");
  for (const option of filtre.options) {
    if (option.value === villeDemandee) {
      filtre.value = villeDemandee;
    }
  }
  filtrer();
}