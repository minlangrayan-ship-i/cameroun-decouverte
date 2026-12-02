/* Choisir et regarder plusieurs vidéos directement depuis l’accueil. */
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
const base=process.env.TEST_URL||'http://127.0.0.1:4189/';
const registry=JSON.parse(await fs.readFile(new URL('../data/villes.json',import.meta.url),'utf8'));
const browser=await chromium.launch({channel:'msedge',headless:true});
const context=await browser.newContext({reducedMotion:'reduce'}),page=await context.newPage();
const report={date:new Date().toISOString(),base,tests:[],errors:[],accessibility:[],provider:{playback:false}};
const output=new URL('../docs/captures-videos-accueil/',import.meta.url);await fs.mkdir(output,{recursive:true});
page.on('pageerror',e=>report.errors.push(e.message));
const check=async(name,run)=>{await run();report.tests.push(name);console.log('OK',name);};
const go=()=>page.goto(new URL('index.html#cameroun-video',base).href);
async function choose(id,width){
  if(width<=800)await page.locator('#home-video-select').selectOption(id);
  else await page.locator(`[data-home-video="${id}"]`).click();
}
try{
  for(const [name,size]of[['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}],['tablette',{width:768,height:1024}]]){
    await page.setViewportSize(size);
    await check(`${name} : huit choix sur place, zéro demande TikTok et accessibilité`,async()=>{
      const requests=[];const track=r=>{if(/tiktok|byteoversea|musical\.ly/.test(new URL(r.url()).hostname))requests.push(new URL(r.url()).hostname);};page.on('request',track);
      await go();await expect(page.locator('.home-video-picker')).toBeVisible();
      await expect(page.locator('#home-video-select option')).toHaveCount(8);
      for(const video of registry.videos){
        await choose(video.id,size.width);
        await expect(page.locator('#home-video-player .tiktok-card')).toHaveCount(1);
        await expect(page.locator('#home-video-player h3')).toHaveText(video.title);
        await expect(page.locator('#home-video-player .tiktok-card')).toHaveAttribute('data-tiktok-post',video.postId);
        await expect(page.locator('#home-video-player iframe')).toHaveCount(0);
      }
      assert.deepEqual(requests,[]);page.off('request',track);
      await choose('manengouba-ht-visual',size.width);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
      await page.evaluate(async()=>document.fonts.ready);
      const axe=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
      const violations=axe.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)}));report.accessibility.push({name,violations});assert.deepEqual(violations,[]);
      await page.locator('#cameroun-video').screenshot({path:fileURLToPath(new URL(name+'.jpg',output)),type:'jpeg',quality:85});
    });
  }
  await check('Clavier, initialisation unique et fermeture du lecteur lors du changement (lecteur simulé)',async()=>{
    await page.setViewportSize({width:1440,height:1000});await go();
    await page.locator('[data-home-video="rhumsiki-ht-visual"]').focus();await page.keyboard.press('Enter');
    await expect(page.locator('#home-video-player h3')).toHaveText('Rhumsiki, vu par HT_Visual');
    await expect(page.locator('[data-home-video="rhumsiki-ht-visual"]')).toBeFocused();
    await page.route('https://www.tiktok.com/player/v1/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Lecteur simulé</title><script>parent.postMessage({type:"onPlayerReady","x-tiktok-player":true},"*")</script>'}));
    await page.evaluate(async()=>{
      const module=await import('./tiktok.js');module.setupTikTokPlayers();module.setupTikTokPlayers();
      window.testMediaActivations=0;document.addEventListener('external-media:activate',()=>window.testMediaActivations++);
    });
    await page.locator('#home-video-player .tiktok-preview').click();
    await expect(page.locator('#home-video-player .tiktok-card')).toHaveAttribute('data-player-state','ready');
    assert.equal(await page.evaluate(()=>window.testMediaActivations),1);
    await page.locator('[data-home-video="manengouba-ht-visual"]').click();
    await expect(page.locator('#home-video-player iframe')).toHaveCount(0);
    await expect(page.locator('[data-home-video="manengouba-ht-visual"]')).toBeFocused();
    await page.locator('[data-home-video="rhumsiki-ht-visual"]').click();
    await expect(page.locator('#home-video-player .tiktok-preview')).toBeVisible();
    await page.locator('#home-video-player .tiktok-preview').click();
    await expect(page.locator('#home-video-player iframe')).toHaveCount(1);
    assert.equal(await page.evaluate(()=>window.testMediaActivations),2);
    await page.unroute('https://www.tiktok.com/player/v1/**');
  });
  await check('Sans JavaScript : présentation initiale et accès à toute la galerie conservés',async()=>{
    const c=await browser.newContext({javaScriptEnabled:false}),p=await c.newPage();await p.goto(new URL('index.html#cameroun-video',base).href);
    await expect(p.locator('.home-video-picker')).toBeHidden();
    await expect(p.locator('#home-video-player .tiktok-actions a')).toBeVisible();
    await p.locator('#cameroun-video a[href="videos.html"]').click();await expect(p.locator('.tiktok-card')).toHaveCount(8);await c.close();
  });
  await check('Lecture réelle depuis l’accueil : Manengouba sur téléphone',async()=>{
    const c=await browser.newContext({viewport:{width:390,height:900}}),p=await c.newPage();
    await p.goto(new URL('index.html#cameroun-video',base).href);await p.locator('#home-video-select').selectOption('manengouba-ht-visual');
    await p.locator('#home-video-player .tiktok-preview').click();
    const frame=p.frameLocator('#home-video-player iframe');
    try{await frame.getByText('Decline optional cookies',{exact:true}).click({timeout:8000});}catch{}
    try{await frame.getByRole('button',{name:'Play video',exact:true}).click({timeout:8000});}catch{}
    try{await expect.poll(()=>frame.locator('video').first().evaluate(v=>v.currentTime,undefined,{timeout:1000}),{timeout:15000}).toBeGreaterThan(2);}catch{}
    let media=null;try{media=await frame.locator('video').first().evaluate(v=>({currentTime:v.currentTime,readyState:v.readyState,error:v.error?.code||null}),undefined,{timeout:1000});}catch{}
    report.provider={id:'manengouba-ht-visual',state:await p.locator('#home-video-player .tiktok-card').getAttribute('data-player-state'),media,playback:Boolean(media?.currentTime>2&&!media.error),message:await p.locator('#home-video-player .tiktok-state').textContent()};
    console.log('PROVIDER',JSON.stringify(report.provider));await c.close();
  });
  assert.deepEqual(report.errors,[]);
}catch(error){report.failure=error.message;throw error;}
finally{await fs.writeFile(new URL('../docs/'+(process.env.REPORT_NAME||'tests-videos-accueil.json'),import.meta.url),JSON.stringify(report,null,2)+'\n');await browser.close();}
