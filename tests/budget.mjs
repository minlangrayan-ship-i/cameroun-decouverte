/* Comparaison Python / JavaScript sur les mêmes données et unités.
   Les exemples synthétiques ci-dessous restent dans les tests, hors artefact public. */
import { calculateBudget } from "../budget.js";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const data = JSON.parse(
  await fs.readFile(new URL("../data/lieux.json", import.meta.url), "utf8"),
);
const synthetic = ["group", "room_night", "activity"].map((basis, i) => ({
  id: basis,
  name: basis,
  price: {
    status: "published",
    amount: [3000, 10000, 1500][i],
    basis,
    unit: basis,
    conditions: "fixture",
    kind: "service",
  },
}));
const cases = [
  {
    places: data.places,
    selected: ["hotel", "batanga"],
    people: 2,
    nights: 3,
    rooms: 1,
  },
  {
    places: data.places,
    selected: ["lobe", "lobe", "nkolandom", "zoo"],
    people: 2,
    nights: 0,
    rooms: 1,
  },
  {
    places: data.places,
    selected: ["metche", "baleng"],
    people: 5,
    nights: 0,
    rooms: 1,
  },
  {
    places: data.places,
    selected: ["metche", "baleng"],
    people: 2,
    nights: 0,
    rooms: 1,
  },
  {
    places: synthetic,
    selected: synthetic.map((p) => p.id),
    people: 4,
    nights: 3,
    rooms: 2,
  },
  {
    places: synthetic,
    selected: ["room_night"],
    people: 4,
    nights: 0,
    rooms: 2,
  },
];
const python = JSON.parse(
  execFileSync(
    process.env.PYTHON || "python",
    [
      "-c",
      "import json,sys; from scripts.catalogue import budget; print(json.dumps([budget(**case) for case in json.load(sys.stdin)]))",
    ],
    { input: JSON.stringify(cases), encoding: "utf8" },
  ),
);
cases.forEach((c, i) => {
  const js = calculateBudget(c.places, c.selected, c.people, c.nights, c.rooms),
    py = python[i];
  for (const key of ["documentedSubtotal", "historicalReference", "complete"])
    assert.deepEqual(js[key], py[key]);
  assert.deepEqual(
    js.lines.map((l) => [l.id, l.amount, l.status]),
    py.lines.map((l) => [l.id, l.amount, l.status]),
  );
});
assert.equal(python[4].documentedSubtotal, 64500);
assert.throws(() => calculateBudget(data.places, ["absent"]));
assert.throws(() => calculateBudget(data.places, [], 1.5));
console.log(
  "6 budgets comparés Python / JavaScript ; unités, coûts inconnus et circuits cohérents.",
);
