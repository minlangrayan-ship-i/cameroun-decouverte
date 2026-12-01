/* Même règle que scripts/catalogue.py, vérifiée avec des cas communs.
   Un sous-total documentaire n'est jamais présenté comme un coût total. */
export function calculateBudget(
  places,
  selected,
  people = 1,
  nights = 0,
  rooms = 1,
) {
  if (
    ![people, nights, rooms].every(Number.isInteger) ||
    people < 1 ||
    people > 100 ||
    nights < 0 ||
    nights > 365 ||
    rooms < 1 ||
    rooms > 100
  )
    throw new Error("Quantités invalides.");
  const byId = new Map(places.map((p) => [p.id, p]));
  if (selected.some((id) => !byId.has(id))) throw new Error("Lieu inconnu.");
  const chosen = [...new Set(selected)].map((id) => byId.get(id));
  const covered = new Set(
    chosen.flatMap((p) => {
      const price = p.price;
      return price.kind === "circuit" &&
        price.status === "published" &&
        price.amount !== null &&
        price.basis &&
        people >= (price.minimumParticipants || 1)
        ? (price.covers || []).filter((id) => id !== p.id)
        : [];
    }),
  );
  let documentedSubtotal = 0,
    historicalReference = 0;
  const lines = chosen.map((p) => {
    const price = p.price;
    const line = {
      id: p.id,
      name: p.name,
      conditions: price.conditions,
      sourceUrl: price.sourceUrl,
      status: "missing",
      amount: null,
    };
    if (covered.has(p.id))
      Object.assign(line, {
        status: "included",
        explanation:
          "Visite déjà incluse dans le circuit sélectionné ; aucun double comptage.",
      });
    else if (people < (price.minimumParticipants || 1))
      line.explanation = `Minimum de ${price.minimumParticipants} participants ; demander un devis pour ce groupe.`;
    else if (
      price.amount === null ||
      !price.basis ||
      ["reconfirm", "unknown", "quote"].includes(price.status)
    )
      line.explanation =
        "Montant ou unité non établis : demander confirmation au prestataire.";
    else if (price.basis === "room_night" && !nights)
      line.explanation = "Renseigner le nombre de nuits et de chambres.";
    else {
      const multiplier = {
        person: people,
        group: 1,
        activity: 1,
        room_night: nights * rooms,
      }[price.basis];
      line.amount = price.amount * multiplier;
      line.status = price.status === "historical" ? "historical" : "documented";
      line.explanation = `${price.amount.toLocaleString("fr-FR")} XAF × ${multiplier} (${price.unit}).`;
      if (line.status === "historical") historicalReference += line.amount;
      else documentedSubtotal += line.amount;
    }
    return line;
  });
  return {
    currency: "XAF",
    documentedSubtotal,
    historicalReference,
    lines,
    complete: false,
    excluded: [
      "Transport non chiffré",
      "Restauration non chiffrée",
      "Suppléments et dépenses sans tarif confirmé",
    ],
    warning:
      "Sous-total documentaire, à reconfirmer. Le budget total et les temps d’accès ne sont pas établis.",
  };
}
