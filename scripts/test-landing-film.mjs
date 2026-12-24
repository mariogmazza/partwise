import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { preview } from 'vite';
import { chromium } from '../vendor/lab/node_modules/playwright/index.mjs';

const outDir=process.env.PW_LANDING_BUILD||'dist';
const out=process.env.PW_LANDING_EVIDENCE||'landing-film-evidence';
await fs.mkdir(out,{recursive:true});
const server=await preview({ build:{outDir}, preview:{host:'127.0.0.1',port:4198,strictPort:true} });
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--no-zygote','--in-process-gpu','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const reports=[];
try {
 for (const [width,height,touch] of [[320,720,true],[390,844,true],[844,390,true],[820,1180,true],[1440,900,false]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:touch,isMobile:touch,serviceWorkers:'block',reducedMotion:'reduce'});
  const page=await ctx.newPage(),errors=[],media=[],bad=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>{if(r.url().includes('partwise-teaser.')&&!r.url().endsWith('.webp'))media.push(r.url());});
  page.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))bad.push([r.status(),r.url()]);});
  await page.goto('http://127.0.0.1:4198/',{waitUntil:'networkidle'});
  const film=page.locator('#partwise-film'),video=film.locator('video'),anchor=page.getByRole('link',{name:'Watch the 14-second film'});
  assert.equal(await video.count(),1);
  assert.equal(await video.getAttribute('preload'),'none');
  assert.equal(await video.getAttribute('autoplay'),null);
  assert.equal(await video.getAttribute('controls'),null,'Poster button controls initial playback');
  assert.equal(await video.getAttribute('playsinline'),'');
  assert.equal(media.length,0,'Video should not download before someone plays it.');
  await anchor.click();
  await page.waitForFunction(()=>location.hash==='#partwise-film');
  await film.scrollIntoViewIfNeeded();
  const bounds=await page.evaluate(()=>{
    const v=document.querySelector('#partwise-film video'),f=document.querySelector('#partwise-film'),r=v.getBoundingClientRect(),b=f.getBoundingClientRect();
    return {left:r.left,right:r.right,width:r.width,height:r.height,sectionLeft:b.left,sectionRight:b.right,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,poster:v.poster,ready:v.readyState,codec:v.canPlayType('video/mp4; codecs="avc1.42E01E, mp4a.40.2"')};
  });
  assert(bounds.left>=0&&bounds.right<=width+1,'Player is clipped horizontally');
  assert(bounds.sectionLeft>=0&&bounds.sectionRight<=width+1,'Film card is clipped horizontally');
  assert(Math.abs(bounds.height/bounds.width-16/9)<.02,'Portrait aspect ratio must be preserved');
  assert(bounds.scrollWidth<=width+1,'Page must not scroll sideways');
  await page.screenshot({path:`${out}/film-${width}x${height}.png`});
  const details=film.locator('details');
  await details.locator('summary').click(); assert.equal(await details.getAttribute('open'),'');
  await details.locator('summary').click();
  // Exercise the native movie, not a mock. A pointer on its poster starts playback in
  // browsers with native controls. Use a trusted Playwright click to provide activation.
  await video.scrollIntoViewIfNeeded();
  const play=film.getByRole('button',{name:'Play Partwise film'});
  await play.click();
  await page.waitForFunction(()=>{const v=document.querySelector('#partwise-film video');return v.currentTime>.30&&!v.paused&&v.readyState>=2},{},{timeout:20000});
  assert.equal(await play.isVisible(),false,'Play overlay must hide during playback');
  assert.equal(await video.getAttribute('controls'),'','Native controls must be restored during playback');
  const playback=await video.evaluate(v=>({duration:v.duration,currentTime:v.currentTime,width:v.videoWidth,height:v.videoHeight,src:v.currentSrc}));
  await video.evaluate(v=>v.pause());
  assert(Math.abs(playback.duration-13.5)<.1);assert.equal(playback.width,720);assert.equal(playback.height,1280);
  assert(media.length>0);assert.equal(errors.length,0);assert.equal(bad.length,0);
  const result={width,height,bounds,playback,mediaRequestsBeforePlay:0,mediaRequests:media.length,pageErrors:errors,failedResponses:bad};
  reports.push(result);console.log(JSON.stringify(result));await ctx.close();
 }
 await fs.writeFile(`${out}/report.json`,JSON.stringify(reports,null,2));
} finally {await browser.close();server.httpServer.close();}
