/* Ancienne adresse publique : conserver les critères, sans double catalogue.
   La destination est relative et fixe, jamais fournie par le visiteur. */
const target = new URL("preparer.html", location.href);
const previous = new URLSearchParams(location.search);
for (const key of ["ville", "lieu", "duration", "people", "nights", "rooms", "budget", "etape", "envie"])
  for (const value of previous.getAll(key)) target.searchParams.append(key, value);
if (previous.get("categorie")) target.searchParams.append("envie", previous.get("categorie"));
if (previous.get("q")) target.searchParams.set("adresse", previous.get("q").slice(0, 120));
target.hash = "adresses";
location.replace(target.href);
