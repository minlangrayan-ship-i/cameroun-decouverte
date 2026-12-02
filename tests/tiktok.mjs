/* Différencier un contrat d’interface simulé, un lecteur chargé et une lecture réelle. */
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
const base=process.env.TEST_URL || 'http://127.0.0.1:4189/';
const registry=JSON.parse(await fs.readFile(new URL('../data/villes.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'msedge',headless:true});
const report={date:new Date().toISOString(),base,tests:[],errors:[],accessibility:[],provider:{playback:false}};
const output=new URL('../docs/captures-tiktok/',import.meta.url);await fs.mkdir(output,{recursive:true});
const context=await browser.newContext({viewport:{width:1440,height:1000}}),page=await context.newPage();
page.on('pageerror',error=>report.errors.push(error.message));
const go=route=>page.goto(new URL(route,base).href);
async function check(name,run){await run();report.tests.push(name);console.log('OK',name);}
async function shot(name){
 await page.evaluate(()=>scrollTo(0,0));await page.waitForTimeout(100);
 await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(e=>e.src && e.getBoundingClientRect().height && !e.closest('[hidden]')).map(e=>{e.loading='eager';return e.decode()}));await Promise.all(document.getAnimations().filter(a=>a.effect?.getTiming().iterations!==Infinity).map(a=>a.finished.catch(()=>{})))});
 await page.screenshot({path:fileURLToPath(new URL(name+'.jpg',output)),type:'jpeg',quality:90,fullPage:true});
}
try{
 for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}],['tablette',{width:768,height:1024}]]){
  await page.setViewportSize(viewport);
  await check(`Accueil ${name} : façade locale, zéro demande TikTok, accès aux villes et accessibilité`,async()=>{
   const requests=[];const listener=r=>{if(/(?:^|\.)(?:tiktok\.com|tiktokcdn[^.]*\.com|byteoversea\.com|musical\.ly)$/.test(new URL(r.url()).hostname))requests.push(r.url())};page.on('request',listener);
   await go('index.html');await expect(page.locator('.tiktok-preview')).toBeVisible();await page.waitForTimeout(300);
   assert.deepEqual(requests,[]);page.off('request',listener);
   await expect(page.locator('.tiktok-card iframe')).toHaveCount(0);
   await page.locator('#cameroun-video').scrollIntoViewIfNeeded();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await shot('accueil-'+name);
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
   report.accessibility.push({name:'accueil '+name,violations:result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});
   assert.deepEqual(result.violations.map(v=>v.id),[]);
  });
  await check(`Ville ${name} : titre, lieux, filtres, médias existants et navigation`,async()=>{
   await go('villes/yaounde.html');await expect(page.locator('h1')).toHaveText('Yaoundé');
   await expect(page.locator('[data-city-youtube] .video-preview')).toBeVisible();
   await expect(page.locator('.city-presentations')).toContainText('Aucune vidéo TikTok spécifiquement vérifiée');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
   await shot('ville-'+name);
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
   report.accessibility.push({name:'ville '+name,violations:result.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}))});
   assert.deepEqual(result.violations.map(v=>v.id),[]);
   await page.getByRole('link',{name:'Explorer les lieux',exact:true}).click();
   await expect(page.locator('#ville')).toHaveValue('Yaoundé');
  });
 }
 await check('11 pages de ville : contenu réel, images, liens et données SEO propres',async()=>{
  for(const city of registry.cities){
   const response=await go(`villes/${city.id}.html`);assert.equal(response.status(),200);
   await expect(page.locator('h1')).toHaveText(city.name);
   assert.ok(await page.locator('.place-card').count()>0);
   const structured=JSON.parse(await page.locator('script[type="application/ld+json"]').textContent());
   assert.equal(structured.mainEntity['@type'],'City');assert.equal(structured.mainEntity.name,city.name);
   await expect(page.locator('.city-heading img')).toHaveJSProperty('complete',true);
  }
 });
 await check('Sans JavaScript : présentation, liens TikTok et 11 villes accessibles',async()=>{
  const c=await browser.newContext({javaScriptEnabled:false}),p=await c.newPage();
  await p.goto(new URL('index.html',base).href);
  await expect(p.locator('.tiktok-preview')).toBeHidden();await expect(p.locator('.tiktok-card a[href*="/video/"]')).toBeVisible();
  for(const city of registry.cities){await p.goto(new URL(`villes/${city.id}.html`,base).href);await expect(p.locator('h1')).toHaveText(city.name);}
  await c.close();
 });
 await check('Contrat simulé : clic, pause, fermeture, remise en place et focus',async()=>{
  await page.route('https://www.tiktok.com/player/v1/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Lecteur simulé pour le test</title><script>parent.postMessage({type:"onPlayerReady","x-tiktok-player":true},"*");addEventListener("message",e=>{if(e.data.type==="pause")parent.postMessage({type:"onStateChange",value:2,"x-tiktok-player":true},"*")})</script>'}));
  await go('index.html');await page.locator('.tiktok-preview').click();
  await expect(page.locator('.tiktok-card')).toHaveAttribute('data-player-state','ready');
  await expect(page.locator('.tiktok-card iframe')).toHaveAttribute('allowfullscreen','');
  const src=new URL(await page.locator('.tiktok-card iframe').getAttribute('src'));assert.equal(src.searchParams.get('autoplay'),'0');
  // Une fenêtre étrangère à l’iframe ne doit pas pouvoir annoncer une fausse lecture.
  await page.evaluate(()=>window.dispatchEvent(new MessageEvent('message',{origin:'https://www.tiktok.com',source:window,data:{type:'onStateChange',value:1,'x-tiktok-player':true}})));
  await expect(page.locator('.tiktok-card')).toHaveAttribute('data-player-state','ready');
  await page.evaluate(()=>document.dispatchEvent(new CustomEvent('external-media:activate',{detail:'youtube'})));
  await expect(page.locator('.tiktok-card')).toHaveAttribute('data-player-state','paused');
  await page.locator('[data-close-tiktok]').click();await expect(page.locator('.tiktok-card iframe')).toHaveCount(0);await expect(page.locator('.tiktok-preview')).toBeFocused();
 });
 await check('Contrat simulé : erreur TikTok, lien de secours et nouvelle tentative',async()=>{
  await page.unroute('https://www.tiktok.com/player/v1/**');
  await page.route('https://www.tiktok.com/player/v1/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Erreur simulée</title><script>parent.postMessage({type:"onPlayerError",value:{errorCode:3001,errorType:"PLAYBACK_ERROR"},"x-tiktok-player":true},"*")</script>'}));
  await page.locator('.tiktok-preview').click();await expect(page.locator('.tiktok-state')).toContainText('code 3001');
  await expect(page.locator('.tiktok-actions a')).toBeVisible();await page.locator('[data-retry-tiktok]').click();await expect(page.locator('.tiktok-card iframe')).toHaveCount(1);
  await page.locator('[data-close-tiktok]').click();await page.unroute('https://www.tiktok.com/player/v1/**');
 });
 await check('Lecteur TikTok réel : chargement volontaire, choix de cookies, lecture ou erreur honnête',async()=>{
  const c=await browser.newContext({viewport:{width:390,height:900}}),p=await c.newPage();
  const statuses=[];p.on('response',r=>{if(r.status()>=400 && /tiktok/.test(r.url()))statuses.push({host:new URL(r.url()).hostname,status:r.status()})});
  await p.goto(new URL('index.html#cameroun-video',base).href);await p.locator('.tiktok-preview').click();
  const iframe=p.frameLocator('.tiktok-card iframe');
  const cookies=iframe.getByText(/Decline optional cookies|Refuser.*(?:facultatifs|optionnels)/,{exact:true});
  try {await cookies.click({timeout:15000});}catch{}
  try {await iframe.getByRole('button',{name:'Play video',exact:true}).click({timeout:15000});}catch{}
  try {await p.waitForFunction(()=>['playing','error'].includes(document.querySelector('[data-tiktok-post]').dataset.playerState),null,{timeout:45000});}catch{}
  const state=await p.locator('.tiktok-card').getAttribute('data-player-state');
  report.provider={state,playback:state==='playing',message:await p.locator('.tiktok-state').textContent(),statuses};
  await expect(p.locator('.tiktok-actions a')).toBeVisible();
  if(state==='error')await expect(p.locator('.tiktok-state')).toContainText('problème de lecture');
  await p.locator('.tiktok-card').scrollIntoViewIfNeeded();
  await p.screenshot({path:fileURLToPath(new URL('lecteur-reel-mobile.jpg',output)),type:'jpeg',quality:90});
  await c.close();
 });
 assert.deepEqual(report.errors,[]);
}catch(error){report.failure=error.message;throw error;}
finally{await fs.writeFile(new URL(`../docs/${process.env.REPORT_NAME || 'tests-tiktok.json'}`,import.meta.url),JSON.stringify(report,null,2));await browser.close();}
