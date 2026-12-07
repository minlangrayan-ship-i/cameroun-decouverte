/* Véritable navigateur Edge : galerie, images, clavier, filtres, licences et vidéos. */
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const base = process.env.TEST_URL || 'http://127.0.0.1:4189/';
const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
const photos = JSON.parse(await fs.readFile(new URL('../data/photos.json', import.meta.url), 'utf8'));
const places = JSON.parse(await fs.readFile(new URL('../data/lieux.json', import.meta.url), 'utf8')).places;
const output = new URL('../docs/captures-galerie/', import.meta.url);
await fs.mkdir(output, { recursive: true });
const report = { date: new Date().toISOString(), base, browser: await browser.version(), passed: [], accessibility: [], errors: [], missingResources: [], provider: [] };
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
const page = await context.newPage();
page.on('pageerror', e => report.errors.push(e.message));
page.on('console', m => {
  if (m.type() !== 'error') return;
  const provider = /youtube|ytimg|googlevideo|doubleclick|googleads/.test(m.location().url || '') || /youtube|googleads|doubleclick/.test(m.text());
  if (provider) report.provider.push({ type: 'provider-console', message: m.text().split('\n')[0].replace(/https?:\/\/\S+/g, '[URL du fournisseur]') });
  else report.errors.push(m.text());
});
page.on('response', r => { if (r.url().startsWith(base) && r.status() >= 400) report.missingResources.push({ status: r.status(), url: r.url() }); });
const go = route => page.goto(new URL(route, base).href);
async function check(name, run) { await run(); report.passed.push(name); console.log('OK', name); }
async function shot(name) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].filter(e => e.src && e.getBoundingClientRect().height && !e.closest('[hidden]')).map(e => { e.loading = 'eager'; return e.decode(); }));
    await Promise.all(document.getAnimations().filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
  });
  await page.screenshot({ path: fileURLToPath(new URL(name + '.jpg', output)), type: 'jpeg', quality: 90, fullPage: true });
}
async function axe(label) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  report.accessibility.push({ label, violations: result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
  assert.deepEqual(result.violations.map(v => v.id), [], label);
}
try {
  for (const [label, viewport] of [['desktop', { width: 1440, height: 1000 }], ['mobile', { width: 390, height: 844 }], ['tablette', { width: 768, height: 1024 }]]) {
    await page.setViewportSize(viewport);
    await check(`Galerie ${label} : filtres combinés, URL, zéro résultat et réinitialisation`, async () => {
      await go('galerie.html');
      await expect(page.locator('#photo-search')).toBeEnabled();
      await expect(page.locator('.photo-card:visible')).toHaveCount(12);
      await page.locator('#photo-search').fill('TISON');
      await page.locator('#photo-region').selectOption('Adamaoua');
      await expect(page.locator('.photo-card:visible')).toHaveCount(2);
      assert.match(page.url(), /q=TISON/);
      await page.reload();
      await expect(page.locator('.photo-card:visible')).toHaveCount(2);
      await page.locator('#photo-region').selectOption('Sud');
      await expect(page.locator('#photo-empty')).toBeVisible();
      await page.locator('[data-photo-reset]').click();
      await expect(page.locator('.photo-card:visible')).toHaveCount(12);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      await shot(`galerie-${label}`); await axe(`galerie ${label}`);
    });
    await check(`Visionneuse ${label} : archive, licence, flèches, Échap et focus`, async () => {
      await page.locator('#photo-search').fill('1973');
      const opener = page.locator('.photo-card:visible .gallery-photo');
      await opener.click();
      await expect(page.locator('#gallery-dialog')).toBeVisible();
      await expect(page.locator('#gallery-caption')).toContainText('Archive · 1973');
      await expect(page.locator('#gallery-caption a')).toHaveCount(3);
      await expect(page.locator('#gallery-image')).toHaveJSProperty('complete', true);
      await shot(`archive-baleng-${label}`); await axe(`visionneuse ${label}`);
      await page.keyboard.press('Escape'); await expect(opener).toBeFocused();
      await page.locator('#photo-search').fill('Tison');
      await page.locator('.photo-card:visible .gallery-photo').first().click();
      await page.keyboard.press('ArrowRight');
      await expect(page.locator('#gallery-caption')).toContainText('2 / 2');
      await page.keyboard.press('Escape');
    });
    await check(`Fiche enrichie ${label} et navigation vers la galerie`, async () => {
      await go('lieux/lobe.html');
      const place = places.find(p => p.id === 'lobe');
      await expect(page.locator('.gallery-thumb')).toHaveCount(place.gallery.length);
      await page.locator('.gallery-thumb').last().click();
      await expect(page.locator('#gallery-caption')).toContainText('Page source');
      await page.keyboard.press('Escape');
      await shot(`fiche-lobe-${label}`);
      if (viewport.width <= 800) await page.locator('.menu-toggle').click();
      await page.locator('#main-nav a[href="galerie.html"]').click();
      await expect(page.locator('#main-nav a[aria-current=page]')).toHaveText('Galerie');
    });
  }
  await check(`Toutes les images : chargement local et accès aux ${photos.length} crédits`, async () => {
    await go('galerie.html');
    while (await page.locator('#photo-more').isVisible()) await page.locator('#photo-more').click();
    await expect(page.locator('.photo-card:visible')).toHaveCount(photos.length);
    await page.evaluate(async () => {
      await Promise.all([...document.querySelectorAll('.photo-card img')].map(img => { img.loading = 'eager'; return img.decode(); }));
    });
    await go('tarifs.html#credits');
    for (const photo of photos) await expect(page.locator(`#photo-${photo.id}`)).toContainText(photo.author);
  });
  await check('Galerie sans JavaScript et critère partagé inconnu', async () => {
    const c = await browser.newContext({ javaScriptEnabled: false }); const p = await c.newPage();
    await p.goto(new URL('galerie.html', base).href);
    await expect(p.locator('.photo-card:visible')).toHaveCount(photos.length);
    await expect(p.locator('.photo-card').last().locator('.gallery-photo')).toHaveAttribute('href', /\.webp$/);
    await c.close();
    await go('galerie.html?region=Inconnue&q=test');
    await expect(page.locator('#photo-empty')).toBeVisible();
  });
  await check('Mouvement réduit : galerie utilisable sans animation', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await go('galerie.html?q=Tison');
    const duration = await page.locator('.gallery-photo img').first().evaluate(e => getComputedStyle(e).transitionDuration);
    assert.ok(duration.split(',').every(t => parseFloat(t) <= .01), duration);
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });
  for (const id of ['mefou', 'batanga']) {
    await check(`YouTube ${id} : aucun appel avant clic, lecteur officiel, lecture réelle et plein écran`, async () => {
      // Un contexte neuf empêche de compter une requête de fermeture du lecteur précédent.
      const videoContext = await browser.newContext({ viewport: { width: id === 'mefou' ? 1440 : 390, height: 900 } });
      const videoPage = await videoContext.newPage();
      videoPage.on('pageerror', e => report.errors.push(e.message));
      const requests = []; const listener = req => { if (/youtube|ytimg|googlevideo/.test(req.url())) requests.push(req.url()); };
      videoPage.on('request', listener);
      await videoPage.goto(new URL(`lieux/${id}.html`, base).href);
      await expect(videoPage.locator('.video-preview')).toBeVisible();
      await videoPage.waitForTimeout(300);
      assert.equal(requests.length, 0, 'Requête YouTube avant consentement');
      videoPage.off('request', listener);
      await videoPage.locator('.video-preview').click();
      await expect(videoPage.locator('.video-state')).toContainText('Lecteur prêt', { timeout: 30000 });
      await expect(videoPage.locator('iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\//);
      await expect(videoPage.locator('iframe')).toHaveAttribute('allowfullscreen', '');
      await videoPage.frameLocator('iframe').locator('.ytp-large-play-button, .ytmCuedOverlayPlayButton').first().click({ timeout: 15000 });
      await expect(videoPage.locator('.video-state')).toContainText('Lecture YouTube en cours', { timeout: 60000 });
      report.provider.push({ place: id, playback: true, state: await videoPage.locator('.video-state').textContent() });
      await videoPage.locator('.video-card').scrollIntoViewIfNeeded();
      await videoPage.waitForTimeout(1500); // Laisser le décodeur présenter les premières images réelles.
      await videoPage.screenshot({ path: fileURLToPath(new URL(`video-${id}-${id === 'mefou' ? 'desktop' : 'mobile'}.jpg`, output)), type: 'jpeg', quality: 90 });
      await videoContext.close();
    });
  }
  assert.deepEqual(report.errors, [], 'Erreurs de l’application');
  assert.deepEqual(report.missingResources, [], 'Ressources locales manquantes');
} catch (error) { report.failure = error.message; throw error; }
finally {
  await fs.writeFile(new URL(`../docs/${process.env.REPORT_NAME || 'tests-galerie.json'}`, import.meta.url), JSON.stringify(report, null, 2));
  await browser.close();
}
