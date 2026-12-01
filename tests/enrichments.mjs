/* Scénarios ciblés sur les ajouts : budget, SEO, confidentialité et médias. */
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
const output = new URL("../docs/captures-ajouts/", import.meta.url);
await fs.mkdir(output, { recursive: true });
const results = [],
  errors = [],
  provider = [];
const providerConsole = [];
let failure = null;
const context = await browser.newContext({
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() !== "error") return;
  const url = m.location().url || "";
  if (
    /https:\/\/[^/]*(youtube|ytimg|googlevideo|doubleclick|googleads)\./.test(
      url,
    ) ||
    /https:\/\/www.youtube.com\/pagead\//.test(m.text())
  ) {
    // Ne pas republier les identifiants publicitaires présents dans les URL.
    providerConsole.push(
      "Erreur réseau du lecteur tiers YouTube : " +
        (m.text().includes("CORS") ? "CORS" : "ressource externe"),
    );
  } else errors.push(m.text());
});
const go = (path) => page.goto(new URL(path, base).href);
const test = async (name, fn) => {
  await fn();
  results.push(name);
  console.log("OK", name);
};
const capture = async (name) => {
  await page.evaluate(async () => {
    document.activeElement?.blur();
    scrollTo({ top: 0, behavior: "instant" });
    for (const img of document.images) if (img.src) img.loading = "eager";
    await Promise.all(
      [...document.images].filter((i) => i.src).map((i) => i.decode()),
    );
    await document.fonts.ready;
  });
  await page.screenshot({
    path: fileURLToPath(new URL(name + ".png", output)),
    fullPage: true,
  });
};
try {
  for (const [name, size] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["mobile", { width: 390, height: 844 }],
    ["tablette", { width: 768, height: 1024 }],
  ]) {
    await page.setViewportSize(size);
    await test(`Préparateur ${name}, filtres, budget et accessibilité`, async () => {
      await go("preparer.html?ville=Kribi");
      await expect(page.locator(".idea-card")).toHaveCount(4);
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      );
      await page.locator("[name=people]").fill("2");
      await page.locator("[name=people]").dispatchEvent("change");
      await page
        .locator(".idea-card")
        .filter({ has: page.locator('a[href="lieux/lobe.html"]') })
        .first()
        .getByRole("button")
        .click();
      await expect(page.locator("#budget-total")).toContainText("5");
      await expect(page.locator("#budget-panel")).toContainText(
        "Transport non chiffré",
      );
      await page.locator("[name=budget]").fill("100");
      await page.locator("[name=budget]").dispatchEvent("change");
      assert.equal(await page.locator(".idea-card").count(), 2); // phare et plage : coût inconnu, jamais « gratuit »
      await page.locator("[name=city]").selectOption("Douala");
      await page.locator("[name=interest][value=plage]").check();
      await expect(page.locator("#planner-status")).toContainText("0 idée");
      await expect(page.locator("#planner-results")).toContainText(
        "Aucune idée",
      );
      await go("preparer.html?lieu=metche");
      await expect(page.locator("#budget-panel")).toContainText("Minimum de 5");
      await page.locator("[name=people]").fill("5");
      await page.locator("[name=people]").dispatchEvent("change");
      await expect(page.locator("#budget-total")).toContainText("75");
      await page.locator(".planner-extra summary").click();
      await page.locator("[data-extra][value=baleng]").check();
      await expect(page.locator("#budget-panel")).toContainText(
        "aucun double comptage",
      );
      await page.reload();
      await expect(page.locator("#budget-total")).toContainText("75");
      await expect(page.locator("#budget-panel")).toContainText(
        "aucun double comptage",
      );
      await capture("preparer-" + name);
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => ({
          id: v.id,
          nodes: v.nodes.map((n) => n.target),
        })),
        [],
      );
    });
    await test(`Vidéos ${name} : aperçu local, aucun lecteur avant le clic`, async () => {
      const requests = [];
      const track = (r) => {
        if (/youtube|ytimg|googlevideo/.test(r.url())) requests.push(r.url());
      };
      page.on("request", track);
      await go("lieux/lobe.html");
      await expect(page.locator(".video-card")).toHaveCount(1);
      assert.equal(await page.locator("iframe").count(), 0);
      assert.deepEqual(requests, []);
      await expect(page.locator(".video-card")).toContainText("INFOS 237 NEWS");
      await expect(page.locator(".video-card a")).toHaveAttribute(
        "href",
        "https://www.youtube.com/watch?v=ovpmUgT0lhg",
      );
      assert.equal(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
        true,
      );
      await page.locator(".video-card").scrollIntoViewIfNeeded();
      await capture("video-" + name);
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      assert.deepEqual(
        axe.violations.map((v) => v.id),
        [],
      );
      page.off("request", track);
    });
  }
  await test("Mobile et animations réduites : zéro téléchargement vidéo", async () => {
    for (const options of [
      { viewport: { width: 390, height: 844 } },
      { viewport: { width: 1440, height: 1000 }, reducedMotion: "reduce" },
    ]) {
      const c = await browser.newContext(options),
        p = await c.newPage(),
        requests = [];
      p.on("request", (r) => {
        if (/\.mp4|\.webm/.test(r.url())) requests.push(r.url());
      });
      await p.goto(new URL("index.html", base).href);
      await p.locator("#video-toggle").waitFor();
      await p.waitForTimeout(800);
      assert.deepEqual(requests, []);
      assert.equal(await p.locator("#hero-video").getAttribute("src"), null);
      await c.close();
    }
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await test("Arrière-plan réel : lecture, pause, reprise et pause hors écran", async () => {
    await go("index.html");
    await page.waitForFunction(() => {
      const v = document.querySelector("#hero-video");
      return v.readyState >= 2 && !v.paused;
    });
    assert.equal(
      await page
        .locator("#hero-video")
        .evaluate((v) => v.muted && v.loop && v.playsInline),
      true,
    );
    await page.locator("#video-toggle").click();
    assert.equal(
      await page.locator("#hero-video").evaluate((v) => v.paused),
      true,
    );
    await page.locator("#video-toggle").click();
    await page.waitForFunction(
      () => !document.querySelector("#hero-video").paused,
    );
    await capture("accueil-video-desktop");
    await page.locator(".site-footer").scrollIntoViewIfNeeded();
    await page.waitForFunction(
      () => document.querySelector("#hero-video").paused,
    );
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForFunction(
      () => !document.querySelector("#hero-video").paused,
    );
  });
  await test("Image de remplacement après échec vidéo", async () => {
    const c = await browser.newContext();
    const p = await c.newPage();
    await p.route(/assets\/videos\//, (r) => r.abort());
    await p.goto(new URL("index.html", base).href);
    await expect(p.locator("#video-status")).toContainText("indisponible");
    assert.equal(
      await p
        .locator(".hero-photo")
        .evaluate((e) => e.complete && e.naturalWidth > 0),
      true,
    );
    await c.close();
  });
  await test("YouTube officiel : chargement volontaire et plein écran", async () => {
    await go("lieux/lobe.html");
    await page.locator(".video-preview").click();
    await expect(page.locator("iframe")).toHaveCount(1, { timeout: 25000 });
    await expect(page.locator("iframe")).toHaveAttribute(
      "src",
      /youtube-nocookie\.com\/embed\/ovpmUgT0lhg/,
    );
    await page.waitForFunction(
      () =>
        document.querySelector(".video-state").textContent !==
        "Chargement du lecteur officiel YouTube…",
      { timeout: 25000 },
    );
    const state = await page.locator(".video-state").textContent();
    provider.push({ state });
    if (!state.includes("Lecteur prêt")) throw new Error(state);
    await expect(page.locator("iframe")).toHaveAttribute("title", /LOBÉ/);
    await expect(page.locator("iframe")).toHaveAttribute("allowfullscreen", "");
    await capture("youtube-charge-desktop");
    await page
      .frameLocator("iframe")
      .locator(".ytp-large-play-button, .ytmCuedOverlayPlayButton")
      .first()
      .click({ timeout: 15000 });
    await expect(page.locator(".video-state")).toContainText(
      "Lecture YouTube en cours",
      { timeout: 60000 },
    );
    provider.push({
      state: await page.locator(".video-state").textContent(),
      place: "lobe",
      playback: true,
    });
  });
  await test("Deux autres liens YouTube : lecteurs officiels disponibles", async () => {
    for (const id of ["ekom", "foumban"]) {
      await go(`lieux/${id}.html`);
      await page.locator(".video-preview").click();
      await expect(page.locator(".video-state")).toContainText("Lecteur prêt", {
        timeout: 25000,
      });
      provider.push({
        place: id,
        state: await page.locator(".video-state").textContent(),
      });
    }
  });
  await test("Lecteur YouTube sur téléphone et activation volontaire du paysage", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go("lieux/lobe.html");
    await page.locator(".video-preview").click();
    await expect(page.locator(".video-state")).toContainText("Lecteur prêt", {
      timeout: 25000,
    });
    const bounds = await page.locator("iframe").boundingBox();
    assert.ok(bounds.width <= 390 && bounds.height > 100);
    await capture("youtube-charge-mobile");
    await go("index.html");
    assert.equal(await page.locator("#hero-video").getAttribute("src"), null);
    await page.locator("#video-toggle").click();
    await page.waitForFunction(
      () => !document.querySelector("#hero-video").paused,
    );
    await page.locator("#video-toggle").click();
    assert.equal(
      await page.locator("#hero-video").evaluate((v) => v.paused),
      true,
    );
    await capture("accueil-mobile");
  });
  await test("Refus d’intégration simulé : message explicite et lien externe conservé", async () => {
    const c = await browser.newContext(),
      p = await c.newPage();
    await p.addInitScript(() => {
      window.YT = {
        Player: class {
          constructor(target, options) {
            setTimeout(() => options.events.onError({ data: 101 }), 10);
          }
          destroy() {}
        },
      };
    });
    await p.goto(new URL("lieux/lobe.html", base).href);
    await p.locator(".video-preview").click();
    await expect(p.locator(".video-state")).toContainText("code 101");
    await expect(p.locator(".video-card a")).toBeVisible();
    await expect(p.locator(".video-preview")).toBeEnabled();
    await c.close();
  });
  await test("19 fiches statiques sans JavaScript et métadonnées SEO", async () => {
    const c = await browser.newContext({ javaScriptEnabled: false }),
      p = await c.newPage();
    const data = JSON.parse(
      await fs.readFile(new URL("../data/lieux.json", import.meta.url), "utf8"),
    );
    for (const place of data.places) {
      await p.goto(new URL(`lieux/${place.id}.html`, base).href);
      await expect(p.locator("h1")).toHaveText(place.name);
      await expect(p.locator("link[rel=canonical]")).toHaveAttribute(
        "href",
        new RegExp(`lieux/${place.id}.html$`),
      );
      const ld = JSON.parse(
        await p.locator('script[type="application/ld+json"]').textContent(),
      );
      assert.equal(ld.mainEntity.name, place.name);
      await expect(p.locator(".detail-price")).toHaveText(place.price.label);
    }
    await c.close();
  });
  assert.deepEqual(errors, []);
} catch (error) {
  failure = error.message.split("Call log:")[0];
  throw error;
} finally {
  await fs.writeFile(
    new URL(
      "../docs/" + (process.env.REPORT_NAME || "tests-ajouts.json"),
      import.meta.url,
    ),
    JSON.stringify(
      {
        date: new Date().toISOString(),
        base,
        passed: failure === null,
        failure,
        results,
        errors,
        provider,
        providerConsole,
      },
      null,
      2,
    ),
  );
  await browser.close();
}
