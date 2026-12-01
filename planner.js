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
      if (!selected.size) {
        panel.append(
          make("p", "Ajoutez des lieux depuis les idées proposées."),
        );
        return;
      }
      const subtotal = make(
        "p",
        money(calculation.documentedSubtotal),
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
    let lastSignature;
    function render() {
      if (!form.checkValidity()) return;
      // Une perte de focus peut émettre « change » après « input ». Ne pas
      // remplacer deux fois les boutons entre mousedown et click.
      const signature = JSON.stringify([
        [...new FormData(form)],
        [...selected],
      ]);
      if (signature === lastSignature) return;
      lastSignature = signature;
      results.replaceChildren();
      const city = form.elements.city.value,
        interests = [...form.querySelectorAll('[name="interest"]:checked')].map(
          (e) => e.value,
        );
      const limit = form.elements.budget.value;
      const ideas = prep.ideas.filter(
        (idea) =>
          (!city || city === idea.city) &&
          (!interests.length ||
            interests.some((i) => idea.categories.includes(i))) &&
          (limit === "" ||
            budget(idea.placeIds).documentedSubtotal <= Number(limit)),
      );
      status.textContent = `${ideas.length} idée${ideas.length > 1 ? "s" : ""} à explorer · accès et durée à confirmer`;
      if (!ideas.length)
        results.append(
          make(
            "div",
            "Aucune idée pour ces critères. Changez de ville, retirez une envie ou élargissez le budget. Les lieux sans coût connu ne sont pas considérés comme gratuits.",
            "notice",
          ),
        );
      for (const idea of ideas) {
        const card = make("article", null, "idea-card"),
          photo = images.get(byId.get(idea.placeIds[0]).image),
          img = make("img");
        img.src = photo.responsiveFile;
        img.alt = photo.alt;
        img.width = 640;
        img.height = Math.round((640 * photo.height) / photo.width);
        img.loading = "lazy";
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
      for (const name of ["people", "nights", "rooms", "budget", "duration"])
        if (form.elements[name].value !== "")
          query.set(name, form.elements[name].value);
      interests.forEach((value) => query.append("envie", value));
      selected.forEach((id) => query.append("etape", id));
      history.replaceState(
        null,
        "",
        location.pathname + (query.size ? "?" + query : ""),
      );
    }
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
