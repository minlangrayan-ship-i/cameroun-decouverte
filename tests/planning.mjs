/* Régression du regroupement : navigation, adresses et budget réellement exécutés. */
import { chromium, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
const base = process.env.TEST_URL || "http://127.0.0.1:4189/";
const browser = await chromium.launch({ headless: true, ...(process.platform === "win32" ? { channel: "msedge" } : {}) });
const context = await browser.newContext();
const page = await context.newPage();
const errors = [], results = [], accessibility = [];
page.on("pageerror", error => errors.push(error.message));
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("response", response => { if (response.url().startsWith(base) && response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
const go = route => page.goto(new URL(route, base).href);
const check = async (label, run) => { await run(); results.push(label); console.log("OK", label); };
const output = new URL("../docs/captures-sejour/", import.meta.url);
await fs.mkdir(output, { recursive: true });
let failure = null;
try {
  for (const [label, viewport] of [
    ["desktop", { width: 1440, height: 1000 }],
    ["mobile", { width: 390, height: 844 }],
    ["tablette", { width: 768, height: 1024 }],
  ]) {
    await page.setViewportSize(viewport);
    await check(`${label} : préparation, adresses et accessibilité`, async () => {
      await go("preparer.html");
      await expect(page.locator("#planner-form button")).toBeEnabled();
      await expect(page.locator("h1")).toHaveText("Préparer mon séjour.");
      await expect(page.locator("[data-address]:visible")).toHaveCount(4);
      await expect(page.locator(".idea-card")).toHaveCount(3);
      await page.locator("#more-ideas").click();
      await expect(page.locator(".idea-card")).toHaveCount(11);
      await go("preparer.html");
      await expect(page.locator("#planner-form button")).toBeEnabled();
      await expect(page.locator(".place-card")).toHaveCount(0);
      await expect(page.locator('#main-nav a[aria-current="page"]')).toHaveText("Préparer mon séjour");
      await expect(page.locator('a[href="sejour.html"]')).toHaveCount(0);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {}))); });
      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      const violations = axe.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }));
      accessibility.push({ viewport: label, violations });
      assert.deepEqual(violations, []);
      await page.screenshot({ path: fileURLToPath(new URL(`preparer-${label}.jpg`, output)), fullPage: true, type: "jpeg", quality: 80 });
      await page.screenshot({ path: fileURLToPath(new URL(`introduction-${label}.jpg`, output)), type: "jpeg", quality: 85 });
      await page.locator('[name=city]').selectOption("Douala");
      await expect(page.locator('[data-address]:visible')).toHaveCount(2);
      await page.locator('[name=interest][value=hotel]').check();
      await expect(page.locator('[data-address]:visible')).toHaveCount(1);
      await page.locator('[data-address-toggle=hotel]').click();
      await expect(page.locator('[data-address-toggle=hotel]')).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator('#budget-panel')).toContainText("Akwa Palace");
      await expect(page.locator('#budget-panel')).toContainText("Montant ou unité non établis");
      await expect(page.locator('#budget-total')).toHaveText("Montants à confirmer");
      await expect(page.locator('#selection-status')).toContainText("ajouté");
      await page.locator('#adresses').scrollIntoViewIfNeeded();
      await page.screenshot({ path: fileURLToPath(new URL(`adresses-${label}.jpg`, output)), type: "jpeg", quality: 85 });
      await page.reload();
      await expect(page.locator('[data-address-toggle=hotel]')).toHaveAttribute("aria-pressed", "true");
      await page.locator('[data-address-toggle=hotel]').click();
      await expect(page.locator('#budget-panel')).not.toContainText("Akwa Palace");
      await page.locator('[name=address]').fill("aucune-adresse-xyz");
      await expect(page.locator('#addresses-empty')).toBeVisible();
      await page.locator('#show-all-addresses').click();
      await expect(page.locator('[data-address]:visible')).toHaveCount(4);
      await expect(page.locator('[name=city]')).toHaveValue("");
      await page.locator('[name=address]').fill("akwa");
      await expect(page.locator('[data-address]:visible')).toHaveCount(1);
      await page.reload();
      await expect(page.locator('[name=address]')).toHaveValue("akwa");
      await expect(page.locator('[data-address]:visible')).toHaveCount(1);
    });
  }
  await check("Ancien lien : ville, catégorie et recherche conservées", async () => {
    await go("sejour.html?ville=Douala&categorie=hotel&q=Akwa");
    await expect(page).toHaveURL(/preparer\.html.*#adresses$/);
    await expect(page.locator('[name=city]')).toHaveValue("Douala");
    await expect(page.locator('[name=interest][value=hotel]')).toBeChecked();
    await expect(page.locator('[name=address]')).toHaveValue("Akwa");
    await expect(page.locator('[data-address]:visible')).toHaveCount(1);
    assert.equal(new URL(page.url()).searchParams.has("q"), false);
  });
  await check("Visites : ajout, unités du budget et rechargement", async () => {
    await go("preparer.html?ville=Kribi&people=2");
    await expect(page.locator('.idea-card')).toHaveCount(4);
    await page.locator('.idea-card').filter({ has: page.locator('a[href="lieux/lobe.html"]') }).first().getByRole('button').click();
    await expect(page.locator('#budget-total')).toContainText("5");
    await expect(page.locator('#budget-panel')).toContainText("Transport non chiffré");
    await expect(page.locator('#budget-title')).toHaveCount(1);
    await page.reload();
    await expect(page.locator('#budget-total')).toContainText("5");
  });
  await check("Catalogue complet conservé, lien de préparation et menu mobile", async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    await go('destinations.html');
    await expect(page.locator('.place-card:visible')).toHaveCount(19);
    await page.locator('#ville').selectOption("Kribi");
    await page.locator('#categorie').selectOption("cascade");
    await expect(page.locator('.place-card:visible')).toHaveCount(1);
    await page.locator('.menu-toggle').click();
    await page.locator('#main-nav').getByRole('link', { name: 'Préparer mon séjour', exact: true }).click();
    await expect(page.locator('#planner-form button')).toBeEnabled();
    await expect(page.locator('h1')).toHaveText('Préparer mon séjour.');
  });
  await check("Sans JavaScript : adresses et retour depuis l’ancienne URL", async () => {
    const c = await browser.newContext({ javaScriptEnabled: false });
    const p = await c.newPage();
    await p.goto(new URL('preparer.html', base).href);
    await expect(p.locator('[data-address]')).toHaveCount(4);
    await expect(p.locator('[data-address-toggle]:visible')).toHaveCount(0);
    await p.goto(new URL('sejour.html', base).href);
    await p.getByRole('link', { name: 'Préparer mon séjour', exact: true }).click();
    await expect(p.locator('h1')).toHaveText('Préparer mon séjour.');
    await c.close();
  });
  await check("Données indisponibles : erreur explicite et adresses préservées", async () => {
    await page.route('**/data/preparation.json', route => route.fulfill({ status: 503, body: 'Indisponible' }));
    await go('preparer.html');
    await expect(page.locator('#planner-status')).toContainText('ne peut pas charger');
    await expect(page.locator('[data-address]')).toHaveCount(4);
    await expect(page.locator('[data-address-toggle]:visible')).toHaveCount(0);
    await page.unroute('**/data/preparation.json');
    // Le HTTP 503 ci-dessus est injecté volontairement pour ce seul scénario.
    const simulated = errors.findIndex(e => e.includes('503') && e.includes('preparation.json'));
    if (simulated >= 0) errors.splice(simulated, 1);
    const console503 = errors.findIndex(e => e.includes('Failed to load resource') && e.includes('503'));
    if (console503 >= 0) errors.splice(console503, 1);
  });
  assert.deepEqual(errors, []);
} catch (error) { failure = error.message; throw error; }
finally {
  await fs.writeFile(new URL(`../docs/${process.env.REPORT_NAME || 'tests-sejour.json'}`, import.meta.url), JSON.stringify({ date: new Date().toISOString(), base, passed: failure === null, failure, results, accessibility, errors }, null, 2) + '\n');
  await browser.close();
}
