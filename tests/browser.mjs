/* Scénarios exécutés sur de vraies pages dans Edge (ou Chromium installé).
   Lancer npm run dev avant npm run test:browser. Aucun compte n'est nécessaire. */
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = process.env.TEST_URL || "http://127.0.0.1:4189/";
const browser = await chromium.launch({
  headless: true,
  ...(process.platform === "win32" ? { channel: "msedge" } : {}),
});
const data = JSON.parse(
  await fs.readFile(new URL("../data/lieux.json", import.meta.url), "utf8"),
);
const captures = new URL("../docs/captures/", import.meta.url);
await fs.mkdir(captures, { recursive: true });
const errors = [],
  failedResponses = [],
  results = [],
  accessibility = [];
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
  deviceScaleFactor: 1,
});
const page = await context.newPage();
page.on("pageerror", (error) => errors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") errors.push(message.text());
});
page.on("response", (response) => {
  if (response.status() >= 400 && response.url().startsWith(base))
    failedResponses.push([response.status(), response.url()]);
});
const goto = (route) => page.goto(new URL(route, base).href);
async function check(name, run) {
  await run();
  results.push(name);
  console.log("OK", name);
}
async function imagesReady() {
  await page.evaluate(async () => {
    for (const image of document.images) if (image.src) image.loading = "eager";
    await Promise.all(
      [...document.images]
        .filter((image) => image.src)
        .map((image) => image.decode()),
    );
    await document.fonts.ready;
    // Auditer le rendu stabilisé, pas les couleurs intermédiaires de l’entrée de 240 ms.
    await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
  });
}
async function screenshot(name) {
  await imagesReady();
  await page.screenshot({
    path: fileURLToPath(new URL(name + ".png", captures)),
    fullPage: true,
  });
}
try {
  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["mobile", { width: 390, height: 844 }],
    ["tablette", { width: 768, height: 1024 }],
  ]) {
    await page.setViewportSize(viewport);
    for (const [name, route] of [
      ["accueil", "index.html"],
      ["destinations", "destinations.html"],
      ["preparer", "preparer.html"],
      ["tarifs", "tarifs.html"],
      ["lieu", "lieu.html?id=lobe"],
    ]) {
      await check(
        `${label} : ${name}, photos, débordement et accessibilité`,
        async () => {
          const response = await goto(route);
          assert.equal(response.status(), 200);
          if (name === "lieu") await page.locator(".detail-hero").waitFor();
          await imagesReady();
          assert.equal(await page.locator("h1").count(), 1);
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth + 1,
            ),
            true,
          );
          assert.deepEqual(
            await page
              .locator(".place-card")
              .evaluateAll((cards) =>
                cards
                  .filter(
                    (card) =>
                      card.querySelector(".card-body").getBoundingClientRect()
                        .bottom >
                      card.getBoundingClientRect().bottom + 2,
                  )
                  .map(
                    (card) => card.dataset.id || card.textContent.slice(0, 40),
                  ),
              ),
            [],
            "Texte masqué dans une carte",
          );
          const axe = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
            .analyze();
          accessibility.push({
            viewport: label,
            page: name,
            violations: axe.violations.map((v) => ({
              id: v.id,
              impact: v.impact,
              nodes: v.nodes.map((n) => ({
                target: n.target,
                summary: n.failureSummary,
              })),
            })),
            incomplete: axe.incomplete.map((v) => v.id),
          });
          if (axe.violations.length)
            console.log(
              "AXE",
              name,
              label,
              JSON.stringify(accessibility.at(-1).violations),
            );
          await screenshot(`${name}-${label}`);
        },
      );
    }
  }
  await check("menu mobile : ouvrir, Échap, rouvrir et naviguer", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await goto("index.html");
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(
      page.getByRole("navigation", { name: "Navigation principale" }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("button", { name: "Menu" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await page.getByRole("button", { name: "Menu" }).click();
    await page
      .locator("#main-nav")
      .getByRole("link", { name: "Destinations", exact: true })
      .click();
    await expect(page).toHaveURL(/destinations\.html/);
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await check(
    "recherche combinée, accents, URL et réinitialisation",
    async () => {
      await goto("destinations.html");
      await page.locator("#ville").selectOption("Kribi");
      await page.locator("#categorie").selectOption("cascade");
      await page.locator("#q").fill("lobe");
      await page.getByRole("button", { name: "Explorer", exact: true }).click();
      await expect(page.locator(".place-card:visible")).toHaveCount(1);
      await expect(page.locator(".place-card:visible")).toHaveAttribute(
        "data-id",
        "lobe",
      );
      assert.equal(new URL(page.url()).searchParams.get("ville"), "Kribi");
      await page.reload();
      await expect(page.locator(".place-card:visible")).toHaveCount(1);
      await expect(page.locator("#q")).toHaveValue("lobe");
      await page.locator("#reset-filters").click();
      await expect(page.locator(".place-card:visible")).toHaveCount(19);
      assert.equal(new URL(page.url()).search, "");
    },
  );
  await check("aucun résultat et critère inconnu", async () => {
    await page.locator("#q").fill("aucun-lieu-xyz");
    await page.getByRole("button", { name: "Explorer", exact: true }).click();
    await expect(page.locator("#no-results")).toBeVisible();
    await expect(page.locator("#compteur")).toContainText("0 lieux");
    await screenshot("recherche-vide-desktop");
    await page.getByRole("button", { name: "Voir tous les lieux" }).click();
    await expect(page.locator(".place-card:visible")).toHaveCount(19);
    await goto("destinations.html?ville=Inconnue");
    await expect(page.locator("#no-results")).toBeVisible();
  });
  await check(
    "liens des six villes et huit envies depuis l’accueil",
    async () => {
      await goto("index.html");
      const links = await page
        .locator(".city-card, .envie")
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute("href")));
      assert.equal(links.length, 14);
      for (const link of links) {
        await goto(link);
        if (link.startsWith('villes/')) await expect(page.locator('.city-heading h1')).toBeVisible();
        else await expect(page.locator("#compteur")).toContainText("recherche");
        assert.ok(
          (await page.locator(".place-card:visible").count()) > 0,
          link,
        );
      }
    },
  );
  await check("formulaire d’accueil : recherche transmise", async () => {
    await goto("index.html");
    await page.locator("#ville").selectOption("Bafoussam");
    await page.locator("#q").fill("Baleng");
    await page.getByRole("button", { name: "Explorer", exact: true }).click();
    await expect(page.locator(".place-card:visible")).toHaveCount(1);
    await expect(page.locator(".place-card:visible")).toHaveAttribute(
      "data-id",
      "baleng",
    );
  });
  await check("ancien séjour : redirection et filtre hôtel conservé", async () => {
    await goto("sejour.html?categorie=hotel");
    await expect(page).toHaveURL(/preparer\.html/);
    await expect(page.locator("[data-address]:visible")).toHaveCount(1);
    await expect(page.locator("[data-address]:visible")).toHaveAttribute(
      "data-address",
      "hotel",
    );
  });
  await check(
    "19 fiches : titre, prix, carte, sources et lieux associés",
    async () => {
      for (const place of data.places) {
        await goto("lieu.html?id=" + encodeURIComponent(place.id));
        await expect(page.locator(".detail-heading h1")).toHaveText(place.name);
        await expect(page.locator(".detail-price")).toHaveText(
          place.price.label,
        );
        await expect(page.locator(".detail-aside")).toContainText(
          place.price.conditions,
        );
        assert.ok((await page.locator(".source-list a").count()) > 0);
        assert.equal(
          await page.locator(".related-section .place-card").count(),
          3,
        );
        const map = await page
          .getByRole("link", { name: /Repérer sur la carte/ })
          .getAttribute("href");
        assert.equal(new URL(map).hostname, "www.google.com");
        assert.equal(new URL(map).searchParams.get("api"), "1");
        assert.equal(new URL(map).searchParams.get("query"), place.mapQuery);
        await imagesReady();
      }
    },
  );
  await check(
    "identifiant inconnu, absent et tentative HTML : état utile, aucun script",
    async () => {
      for (const suffix of [
        "?id=inconnu",
        "",
        "?id=%3Cimg%20src=x%20onerror=alert(1)%3E",
      ]) {
        await goto("lieu.html" + suffix);
        await expect(page.locator("h1")).toHaveText(
          "Ce lieu n’est pas répertorié.",
        );
        await expect(page.locator("#detail-root img")).toHaveCount(0);
      }
      await screenshot("lieu-inconnu-desktop");
    },
  );
  await check(
    "galerie : ouvrir, suivant, clavier, Échap et retour du focus",
    async () => {
      await goto("lieu.html?id=lobe");
      const trigger = page.getByRole("button", { name: "Agrandir la photo 1" });
      await trigger.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.getByRole("button", { name: "Image suivante" }).click();
      const count = await page.locator('.gallery-thumb').count();
      await expect(page.locator("#gallery-caption")).toContainText(`2 / ${count}`);
      await page.keyboard.press("ArrowLeft");
      await expect(page.locator("#gallery-caption")).toContainText(`1 / ${count}`);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).not.toBeVisible();
      await expect(trigger).toBeFocused();
    },
  );
  await check(
    "tableau : prix partagés avec le catalogue et les fiches",
    async () => {
      await goto("tarifs.html");
      for (const place of data.places) {
        await expect(page.locator(`tr#${place.id} td`).first()).toContainText(
          place.price.label,
        );
        assert.equal(
          await page
            .locator(`tr#${place.id} td`)
            .last()
            .locator("a")
            .getAttribute("href"),
          place.price.sourceUrl,
        );
      }
    },
  );
  await check("réduction des animations", async () => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await goto("index.html");
    assert.equal(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).scrollBehavior,
      ),
      "auto",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });
  });
  await check(
    "navigation au clavier : lien d’évitement et focus visible",
    async () => {
      await goto("index.html");
      await page.keyboard.press("Tab");
      await expect(page.locator(".skip-link")).toBeFocused();
      assert.notEqual(
        await page
          .locator(".skip-link")
          .evaluate((e) => getComputedStyle(e).outlineStyle),
        "none",
      );
      await page.keyboard.press("Enter");
      await expect(page.locator("main")).toBeFocused();
    },
  );
  // Ne pas confondre une erreur de chargement réelle avec un succès de formulaire.
  await check(
    "JSON indisponible : message explicite et cartes conservées",
    async () => {
      const errorPage = await context.newPage();
      await errorPage.route("**/data/lieux.json", (route) =>
        route.fulfill({ status: 503, body: "{}" }),
      );
      await errorPage.goto(new URL("destinations.html", base).href);
      await expect(errorPage.getByRole("alert")).toContainText(
        "temporairement indisponibles",
      );
      await expect(errorPage.locator(".place-card")).toHaveCount(19);
      await expect(errorPage.locator("#q")).toBeDisabled();
      await errorPage.goto(new URL("lieu.html?id=lobe", base).href);
      await expect(errorPage.locator("#detail-status")).toContainText(
        "Impossible de charger",
      );
      await errorPage.close();
    },
  );
  await check(
    "sans JavaScript : destinations, tarifs et navigation conservés",
    async () => {
      const noJS = await browser.newContext({ javaScriptEnabled: false });
      const fallback = await noJS.newPage();
      await fallback.goto(new URL("destinations.html", base).href);
      assert.equal(await fallback.locator(".place-card").count(), 19);
      await fallback.goto(new URL("tarifs.html", base).href);
      assert.equal(await fallback.locator("tbody tr").count(), 19);
      await noJS.close();
    },
  );
  await check("chargement lent : filtres prêts avant la saisie et critères conservés", async () => {
    const loading = await context.newPage();
    await loading.route("**/data/lieux.json", async route => {
      await new Promise(resolve => setTimeout(resolve, 1200));
      await route.continue();
    });
    await loading.goto(new URL("destinations.html?ville=Kribi&categorie=cascade&q=lobe", base).href);
    await expect(loading.locator("#q")).toBeDisabled();
    await expect(loading.locator("#q")).toBeEnabled();
    await expect(loading.locator("#q")).toHaveValue("lobe");
    await expect(loading.locator(".place-card:visible")).toHaveCount(1);
    await loading.close();
  });
  assert.deepEqual(errors, [], "Erreurs console/JavaScript");
  assert.deepEqual(failedResponses, [], "Ressources locales manquantes");
  const report = {
    date: new Date().toISOString(),
    base,
    browser: await browser.version(),
    passed: results,
    errors,
    failedResponses,
    accessibility,
  };
  await fs.writeFile(
    new URL("../docs/tests-navigateur.json", import.meta.url),
    JSON.stringify(report, null, 2),
  );
  assert.equal(
    accessibility.flatMap((a) => a.violations).length,
    0,
    "Violations axe à corriger",
  );
  console.log(
    `${results.length} scénarios réussis ; aucune violation axe détectée dans les états testés.`,
  );
} finally {
  await browser.close();
}
