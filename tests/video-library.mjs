/* Véritable navigateur : catalogue vidéo, localisations, confidentialité et lecteurs. */
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const base = process.env.TEST_URL || 'http://127.0.0.1:4189/';
const browser = await chromium.launch({channel:'msedge',headless:true});
const context = await browser.newContext();
const page = await context.newPage();
const output = new URL('../docs/captures-videos/', import.meta.url);
await fs.mkdir(output,{recursive:true});
const report = {date:new Date().toISOString(),base,tests:[],errors:[],accessibility:[],provider:[]};
page.on('pageerror', e => report.errors.push(e.message));
page.on('response', r => {if(r.url().startsWith(base) && r.status()>=400) report.errors.push(`HTTP ${r.status()} ${r.url()}`);});
const go = route => page.goto(new URL(route,base).href);
const check = async(name,run) => {await run();report.tests.push(name);console.log('OK',name);};
const shot = async name => {
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})));});
  await page.screenshot({path:fileURLToPath(new URL(name+'.jpg',output)),type:'jpeg',quality:85});
};
try {
  for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}],['tablette',{width:768,height:1024}]]) {
    await page.setViewportSize(viewport);
    await check(`Bibliothèque ${name} : filtres, pagination, liens et accessibilité`, async()=>{
      const requests=[];
      const listen=r=>{if(/tiktok|byteoversea|musical\.ly/.test(new URL(r.url()).hostname))requests.push(new URL(r.url()).hostname);};
      page.on('request',listen);
      await go('videos.html');
      await expect(page.locator('#video-filters fieldset')).toBeEnabled();
      await expect(page.locator('.tiktok-card:visible')).toHaveCount(6);
      await expect(page.locator('.tiktok-card iframe')).toHaveCount(0);
      assert.deepEqual(requests,[]);page.off('request',listen);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      const violations=axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));
      report.accessibility.push({name,violations});assert.deepEqual(violations,[]);
      await shot('bibliotheque-'+name);
      await page.locator('#video-more').click();
      await expect(page.locator('.tiktok-card:visible')).toHaveCount(8);
      await page.locator('#video-filters [name=q]').fill('RHUMSIKI');
      await expect(page.locator('.tiktok-card:visible')).toHaveCount(1);
      await expect(page.locator('.tiktok-card:visible')).toContainText('Extrême-Nord');
      await page.reload();await expect(page.locator('#video-filters [name=q]')).toHaveValue('RHUMSIKI');
      await page.locator('#video-filters [name=region]').selectOption('Ouest');
      await expect(page.locator('#video-empty')).toBeVisible();
      await page.locator('#video-filters [type=reset]').click();
      await page.locator('#video-filters [name=region]').selectOption('Ouest');
      await expect(page.locator('.tiktok-card:visible')).toHaveCount(3);
      await expect(page.locator('#video-count')).toContainText('3 vidéos');
      await page.locator('#video-filters [name=q]').fill('tagidor');
      await expect(page.locator('.tiktok-card:visible')).toHaveCount(1);
      await expect(page.locator('.tiktok-card:visible')).toContainText('Bangou');
      await page.locator('.tiktok-card:visible .tiktok-frame').scrollIntoViewIfNeeded();
      await shot('tagidor-'+name);
      await go('index.html');
      await expect(page.locator('.video-discovery-links a')).toHaveCount(3);
      await page.locator('.video-discoveries').scrollIntoViewIfNeeded();
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await shot('escales-accueil-'+name);
    });
  }
  await check('Contexte régional : Bafoussam, Foumban et Nkongsamba',async()=>{
    for(const [city,count,text] of [['bafoussam',2,'Bangou'],['foumban',1,'Noun'],['nkongsamba',1,'Manengouba']]) {
      await go(`villes/${city}.html`);
      await expect(page.locator('.regional-videos .tiktok-card')).toHaveCount(count);
      await expect(page.locator('.regional-videos')).toContainText(text);
      await expect(page.locator('.regional-videos')).toContainText('localisations');
    }
    await page.locator('.regional-videos').scrollIntoViewIfNeeded();await shot('nkongsamba-mobile');
  });
  await check('Accueil, galerie et lien direct vers une vidéo initialement masquée',async()=>{
    await go('index.html');await expect(page.locator('.video-discovery-links a')).toHaveCount(3);
    await page.locator('.video-discovery-links a').first().click();
    await expect(page.locator('#video-tagidor-ht-visual')).toBeVisible();
    await go('videos.html#video-cameroun-ht-visual');
    await expect(page.locator('#video-cameroun-ht-visual')).toBeVisible();
    await go('galerie.html');
    await page.locator('.media-library-tabs a[href="videos.html"]').click();
    await expect(page.locator('h1')).toContainText('en vidéo');
  });
  await check('Contrat simulé : un seul lecteur et fermeture après filtrage',async()=>{
    await page.route('https://www.tiktok.com/player/v1/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Lecteur simulé</title><script>parent.postMessage({type:"onPlayerReady","x-tiktok-player":true},"*")</script>'}));
    await go('videos.html');
    await page.locator('#video-tagidor-ht-visual .tiktok-preview').click();
    await expect(page.locator('#video-tagidor-ht-visual')).toHaveAttribute('data-player-state','ready');
    await page.locator('#video-manengouba-ht-visual .tiktok-preview').click();
    await expect(page.locator('.tiktok-card iframe')).toHaveCount(1);
    await expect(page.locator('#video-tagidor-ht-visual')).toHaveAttribute('data-player-state','idle');
    await page.locator('#video-filters [name=q]').fill('rhumsiki');
    await expect(page.locator('.tiktok-card iframe')).toHaveCount(0);
    await page.unroute('https://www.tiktok.com/player/v1/**');
  });
  await check('Sans JavaScript : huit publications originales et leurs localisations',async()=>{
    const c=await browser.newContext({javaScriptEnabled:false});const p=await c.newPage();
    await p.goto(new URL('videos.html',base).href);
    await expect(p.locator('.tiktok-card')).toHaveCount(8);
    await expect(p.locator('.tiktok-actions a')).toHaveCount(8);
    await expect(p.locator('.tiktok-preview:visible')).toHaveCount(0);
    await c.close();
  });
  await check('Nouvelles publications réelles : lecteur, commandes, titre et résultat de lecture',async()=>{
    const c=await browser.newContext({viewport:{width:390,height:900}});const p=await c.newPage();
    const registry=JSON.parse(await fs.readFile(new URL('../data/villes.json',import.meta.url),'utf8'));
    await fs.mkdir(new URL('../.runtime/video-player-captures/',import.meta.url),{recursive:true});
    for(const id of registry.libraryVideos) {
      const statuses=[];const track=r=>{if(r.status()>=400 && /tiktok/.test(r.url()))statuses.push({host:new URL(r.url()).hostname,status:r.status()});};p.on('response',track);
      await p.goto(new URL(`videos.html#video-${id}`,base).href);
      const card=p.locator('#video-'+id);await card.locator('.tiktok-preview').click();
      await expect(card.locator('iframe')).toHaveAttribute('allowfullscreen','');
      const frame=card.frameLocator('iframe');
      try{await frame.getByText('Decline optional cookies',{exact:true}).click({timeout:8000});}catch{}
      try{await frame.getByRole('button',{name:'Play video',exact:true}).click({timeout:8000});}catch{}
      try{await p.waitForFunction(id=>['playing','error'].includes(document.getElementById('video-'+id).dataset.playerState),id,{timeout:15000});}catch{}
      let state=await card.getAttribute('data-player-state');
      let media=null;
      if(state==='playing') {
        try { await expect.poll(()=>frame.locator('video').first().evaluate(v=>v.currentTime),{timeout:10000}).toBeGreaterThan(2); } catch {}
        try { media=await frame.locator('video').first().evaluate(v=>({currentTime:v.currentTime,readyState:v.readyState,error:v.error?.code||null})); } catch {}
        state=await card.getAttribute('data-player-state');
      }
      report.provider.push({id,state,playback:Boolean(media?.currentTime>2 && !media.error),media,message:await card.locator('.tiktok-state').textContent(),statuses});
      await expect(card.locator('.tiktok-actions a')).toBeVisible();
      await card.scrollIntoViewIfNeeded();
      // Les images du créateur restent dans le lecteur ; les captures de lecture
      // servent au contrôle privé, sans redistribution de ses plans dans le dépôt.
      await p.screenshot({path:fileURLToPath(new URL('../.runtime/video-player-captures/lecteur-'+id+'.jpg',import.meta.url)),type:'jpeg',quality:85});
      console.log('PROVIDER',id,state);p.off('response',track);
    }
    await c.close();
  });
  assert.deepEqual(report.errors,[]);
}catch(error){report.failure=error.message;throw error;}
finally{await fs.writeFile(new URL('../docs/'+(process.env.REPORT_NAME||'tests-videos.json'),import.meta.url),JSON.stringify(report,null,2)+'\n');await browser.close();}
