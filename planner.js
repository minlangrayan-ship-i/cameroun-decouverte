import { calculateBudget } from "./budget.js";
const make = (tag, text, cls) => {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
};
const money = (n) => `${n.toLocaleString("fr-FR")} FCFA / XAF`;
export async function setupPlanner() {
  const form = document.querySelector("#planner-form");
  if (!form) return;
  const status = document.querySelector("#planner-status"),
    results = document.querySelector("#planner-results"),
    panel = document.querySelector("#budget-panel");
  try {
    const read = async (path) => {
      const r = await fetch(path);
      if (!r.ok) throw new Error("Chargement indisponible");
      return r.json();
    };
    const [data, prep, photos] = await Promise.all([
      read("data/lieux.json"),
      read("data/preparation.json"),
      read("data/photos.json"),
    ]);
    const byId = new Map(data.places.map((p) => [p.id, p])),
      images = new Map(photos.map((p) => [p.id, p]));
    const selected = new Set();
    const initial = new URLSearchParams(location.search);
    if (byId.has(initial.get("lieu"))) {
      selected.add(initial.get("lieu"));
      form.elements.city.value = byId.get(initial.get("lieu")).city;
    }
    if (initial.has("ville")) form.elements.city.value = initial.get("ville");
    form.elements.address.value = (initial.get("adresse") || "").slice(0, 120);
    for (const id of initial.getAll("etape"))
      if (byId.has(id)) selected.add(id);
    for (const name of ["people", "nights", "rooms", "budget"]) {
      const field = form.elements[name],
        value = initial.get(name);
      if (
        value !== null &&
        /^\d+$/.test(value) &&
        Number(value) >= Number(field.min) &&
        Number(value) <= Number(field.max)
      )
        field.value = value;
    }
    if (
      [...form.elements.duration.options].some(
        (o) => o.value === initial.get("duration"),
      )
    )
      form.elements.duration.value = initial.get("duration");
    form
      .querySelectorAll('[name="interest"]')
      .forEach(
        (input) =>
          (input.checked = initial.getAll("envie").includes(input.value)),
      );
    const quantities = () => ({
      people: Number(form.elements.people.value),
      nights: Number(form.elements.nights.value),
      rooms: Number(form.elements.rooms.value),
    });
    function budget(ids) {
      const q = quantities();
      return calculateBudget(data.places, ids, q.people, q.nights, q.rooms);
    }
    function link(place) {
      const a = make("a", place.name);
      a.href = `lieux/${place.id}.html`;
      return a;
    }
    function updateBudget() {
      const calculation = budget([...selected]);
      panel.replaceChildren(
        make("p", "Votre sélection", "eyebrow"),
        make("h2", "Les coûts, poste par poste."),
      );
      panel.querySelector("h2").tabIndex = -1;
      panel.querySelector("h2").id = "budget-title";
      if (!selected.size) {
        panel.append(
          make("p", "Ajoutez des visites ou des adresses à votre sélection."),
        );
        return;
      }
      const subtotal = make(
        "p",
        calculation.lines.some(line => line.status === "documented")
          ? money(calculation.documentedSubtotal)
          : "Montants à confirmer",
        "budget-total",
      );
      subtotal.id = "budget-total";
      panel.append(
        make("p", "Sous-total des prestations documentées, à reconfirmer"),
        subtotal,
      );
      if (calculation.historicalReference)
        panel.append(
          make(
            "p",
            `Repère ancien, exclu du sous-total : ${money(calculation.historicalReference)}. Demander le prix actuel.`,
            "notice",
          ),
        );
      for (const line of calculation.lines) {
        const row = make("div", null, "budget-line"),
          title = make("h3");
        title.append(link(byId.get(line.id)));
        const remove = make("button", "Retirer", "text-link");
        remove.type = "button";
        remove.setAttribute("aria-label", `Retirer ${line.name}`);
        remove.addEventListener("click", () => {
          selected.delete(line.id);
          render();
          panel.querySelector("h2").focus();
        });
        row.append(
          title,
          make("p", line.explanation),
          make("p", line.conditions, "small"),
        );
        if (line.sourceUrl) {
          const source = make("a", "Source du tarif", "small");
          source.href = line.sourceUrl;
          source.target = "_blank";
          source.rel = "noopener noreferrer";
          row.append(source);
        }
        row.append(remove);
        panel.append(row);
      }
      panel.querySelector("h2").tabIndex = -1;
      const excluded = make("ul");
      calculation.excluded.forEach((t) => excluded.append(make("li", t)));
      panel.append(
        make("h3", "Dépenses exclues"),
        excluded,
        make("p", calculation.warning, "notice"),
      );
      const limit = form.elements.budget.value;
      if (limit !== "")
        panel.append(
          make(
            "p",
            calculation.documentedSubtotal > Number(limit)
              ? "Le sous-total dépasse déjà le budget renseigné."
              : "Budget global non vérifiable : des dépenses sont encore inconnues.",
            "notice",
          ),
        );
    }
    let lastSignature, showAllIdeas = false;
    function render() {
      if (!form.checkValidity()) return;
      // Une perte de focus peut émettre « change » après « input ». Ne pas
      // remplacer deux fois les boutons entre mousedown et click.
      const signature = JSON.stringify([
        [...new FormData(form)],
        [...selected],
        showAllIdeas,
      ]);
      if (signature === lastSignature) return;
      lastSignature = signature;
      results.replaceChildren();
      const city = form.elements.city.value,
        interests = [...form.querySelectorAll('[name="interest"]:checked')].map(
          (e) => e.value,
        );
      const limit = form.elements.budget.value;
      updateAddresses(city, interests);
      const ideas = prep.ideas.filter(
        (idea) =>
          (!city || city === idea.city) &&
          (!interests.length ||
            interests.some((i) => idea.categories.includes(i))) &&
          (limit === "" ||
            budget(idea.placeIds).documentedSubtotal <= Number(limit)),
      );
      // Une première sélection courte évite de repousser les adresses et le
      // budget sous onze grandes cartes, surtout sur téléphone.
      const displayed = !city && !showAllIdeas ? ideas.slice(0, 3) : ideas;
      const more = document.querySelector("#more-ideas");
      more.hidden = displayed.length === ideas.length;
      more.textContent = `Voir les ${ideas.length - displayed.length} autres idées`;
      status.textContent = `${ideas.length} idée${ideas.length > 1 ? "s" : ""} à explorer${displayed.length < ideas.length ? ` · ${displayed.length} affichées` : ""} · accès et durée à confirmer`;
      if (!ideas.length)
        results.append(
          make(
            "div",
            "Aucune idée de visite pour ces critères. Consultez les adresses pratiques ci-dessous ou changez de ville, d’envie ou de budget. Les lieux sans coût connu ne sont pas considérés comme gratuits.",
            "notice",
          ),
        );
      for (const idea of displayed) {
        const card = make("article", null, "idea-card"),
          photo = images.get(byId.get(idea.placeIds[0]).image),
          img = photo ? make("img") : make("div", "Sans photographie publiée", "photo-unavailable");
        if (photo) {
          img.src = photo.responsiveFile;
          img.alt = photo.alt;
          img.width = 640;
          img.height = Math.round((640 * photo.height) / photo.width);
          img.loading = "lazy";
        }
        const content = make("div", null, "idea-content");
        content.append(
          make(
            "p",
            `${idea.city} · ${idea.placeIds.length > 1 ? "Parcours indicatif" : "Une escale"}`,
            "eyebrow",
          ),
          make("h2", idea.title),
        );
        const steps = make("ol");
        idea.placeIds.forEach((id) => {
          const li = make("li");
          li.append(link(byId.get(id)));
          steps.append(li);
        });
        content.append(steps);
        const explanation = make(
          "p",
          `${idea.reasons.join(" ")} Temps choisi : ${form.elements.duration.selectedOptions[0].textContent.toLowerCase()} ; compatibilité non établie.`,
        );
        const calc = budget(idea.placeIds),
          partial = make(
            "p",
            calc.documentedSubtotal
              ? `À partir du relevé : ${money(calc.documentedSubtotal)} pour les prestations calculables seulement.`
              : "Aucun sous-total actuel calculable pour cette idée.",
            "idea-cost",
          );
        const button = make(
          "button",
          idea.placeIds.every((id) => selected.has(id))
            ? "Retirer de ma sélection"
            : "Ajouter à ma sélection",
          "button secondary",
        );
        button.type = "button";
        button.setAttribute(
          "aria-pressed",
          String(idea.placeIds.every((id) => selected.has(id))),
        );
        button.addEventListener("click", () => {
          const remove = idea.placeIds.every((id) => selected.has(id));
          idea.placeIds.forEach((id) =>
            remove ? selected.delete(id) : selected.add(id),
          );
          render();
          const buttons = [...results.querySelectorAll("button")];
          buttons[ideas.indexOf(idea)]?.focus({ preventScroll: true });
        });
        content.append(
          explanation,
          partial,
          make("p", idea.accessWarning, "small"),
          button,
        );
        card.append(img, content);
        results.append(card);
      }
      document
        .querySelectorAll("[data-extra]")
        .forEach((input) => (input.checked = selected.has(input.value)));
      updateBudget();
      const query = new URLSearchParams();
      if (city) query.set("ville", city);
      if (form.elements.address.value.trim())
        query.set("adresse", form.elements.address.value.trim());
      for (const name of ["people", "nights", "rooms", "budget", "duration"])
        if (form.elements[name].value !== "")
          query.set(name, form.elements[name].value);
      interests.forEach((value) => query.append("envie", value));
      selected.forEach((id) => query.append("etape", id));
      history.replaceState(
        null,
        "",
        location.pathname + (query.size ? "?" + query : "") + location.hash,
      );
    }
    const normalize = (text) => text.toLocaleLowerCase("fr").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    document.querySelector("#more-ideas").addEventListener("click", () => {
      showAllIdeas = true;
      render();
      results.querySelectorAll(".idea-card h2")[3]?.setAttribute("tabindex", "-1");
      results.querySelectorAll(".idea-card h2")[3]?.focus();
    });
    function updateAddresses(city, interests) {
      const words = normalize(form.elements.address.value.trim()).split(/\s+/).filter(Boolean);
      let count = 0;
      // Fiches statiques conservées sans JS ; les critères du séjour les affinent.
      for (const row of document.querySelectorAll("[data-address]")) {
        const place = byId.get(row.dataset.address);
        const text = normalize([place.name, place.city, place.description, ...place.categories.map(c => data.categories[c])].join(" "));
        row.hidden = Boolean((city && city !== place.city) ||
          (interests.length && !interests.some(c => place.categories.includes(c))) ||
          !words.every(word => text.includes(word)));
        if (!row.hidden) count++;
        const button = row.querySelector("[data-address-toggle]");
        const active = selected.has(place.id);
        button.hidden = false;
        button.textContent = active ? "Retirer de ma sélection" : "Ajouter à ma sélection";
        button.setAttribute("aria-pressed", String(active));
        button.setAttribute("aria-label", `${active ? "Retirer" : "Ajouter"} ${place.name} ${active ? "de" : "à"} ma sélection`);
      }
      document.querySelector("#addresses-status").textContent = `${count} adresse${count === 1 ? "" : "s"} pour ces critères`;
      document.querySelector("#addresses-empty").hidden = count > 0;
    }
    document.querySelectorAll("[data-address-toggle]").forEach(button => {
      button.addEventListener("click", () => {
        const id = button.dataset.addressToggle;
        selected.has(id) ? selected.delete(id) : selected.add(id);
        render();
        document.querySelector("#selection-status").textContent = `${byId.get(id).name} : ${selected.has(id) ? "ajouté à" : "retiré de"} votre sélection. Le budget est mis à jour ci-dessous.`;
      });
    });
    document.querySelector("#show-all-addresses").addEventListener("click", () => {
      form.elements.city.value = "";
      form.elements.address.value = "";
      form.querySelectorAll('[name="interest"]').forEach(input => input.checked = false);
      render();
      document.querySelector("#addresses-title").tabIndex = -1;
      document.querySelector("#addresses-title").focus();
    });
    // Ce champ est associé au formulaire via l’attribut form, mais placé près
    // des adresses : ses événements ne remontent pas dans le nœud du formulaire.
    form.elements.address.addEventListener("input", render);
    const extras = document.querySelector("#extra-places");
    data.places.forEach((p) => {
      const label = make("label"),
        input = make("input");
      input.type = "checkbox";
      input.value = p.id;
      input.dataset.extra = "";
      input.addEventListener("change", () => {
        input.checked ? selected.add(p.id) : selected.delete(p.id);
        render();
      });
      label.append(
        input,
        document.createTextNode(
          ` ${p.name} · ${p.city}${p.notice ? " · conditions de déplacement à vérifier" : ""}`,
        ),
      );
      extras.append(label);
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      render();
    });
    form.addEventListener("change", render);
    form.addEventListener("input", render);
    form.querySelector("button").disabled = false;
    render();
  } catch (error) {
    status.textContent =
      "Le préparateur ne peut pas charger ses données. Consultez les destinations et les tarifs, puis réessayez après actualisation.";
    status.setAttribute("role", "alert");
  }
}
