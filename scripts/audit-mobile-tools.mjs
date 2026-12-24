import { chromium } from '../vendor/lab/node_modules/playwright/index.mjs';
import { preview } from 'vite';
import fs from 'node:fs/promises';
import path from 'node:path';
const site = process.env.PW_AUDIT_URL ? null : await preview({ preview: { host: '127.0.0.1', port: 4196, strictPort: true } });
const base=process.env.PW_AUDIT_URL||'http://127.0.0.1:4196/app.html';
const out=process.env.PW_AUDIT_OUT||path.resolve('mobile-audit-results');
await fs.mkdir(out,{recursive:true});
const all=['3D modeling','Parametric CAD','Sculpting','Architecture','Sign maker','3D printing','Guided shapes','Interactive tutorials','Academy','CAM studio','3D sketch','Lathe','Brick builder','Voxel modeling','Neon signs','Layerscape','Mesh to STEP','Cosplay workshop','Color lithophane','Scan studio','Marble run','Game studio','Floor planner','Gear pair','Raised lettering'];
const selected=process.env.PW_TOOLS?process.env.PW_TOOLS.split('|'):all;
const sizes=process.env.PW_SIZES?JSON.parse(process.env.PW_SIZES):[[390,844],[820,1180],[320,720],[844,390],[1180,820]];
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || undefined,args:['--no-sandbox','--no-zygote','--in-process-gpu','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']});
const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/-$/,'');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let page,ctx,errors=[];
const metricsOnly=process.env.PW_METRICS_ONLY==='1';
const screenshotWidths=process.env.PW_SCREENSHOT_WIDTHS?.split(',').map(Number);
const probeScreens=process.env.PW_PROBE_SCREENSHOT==='1'?null:(process.env.PW_PROBE_SCREENSHOT||'').split('|');
const captureProbe=tool=>probeScreens===null||probeScreens.includes(tool);
async function reset(){await ctx?.close().catch(()=>{});ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:Number(process.env.PW_DPR||1),colorScheme:process.env.PW_COLOR_SCHEME||'light',serviceWorkers:'block'});page=await ctx.newPage();page.setDefaultTimeout(40000);page.on('pageerror',e=>errors.push(e.message));await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});await page.getByText('What will you make?',{exact:true}).waitFor({timeout:90000});}
async function home(){if(await page.getByText('What will you make?',{exact:true}).isVisible())return;const btn=page.getByRole('button',{name:'Home',exact:true}).filter({visible:true}).first();await btn.tap({timeout:20000});await page.getByText('What will you make?',{exact:true}).waitFor({timeout:40000});}
async function openTool(name){await page.setViewportSize({width:390,height:844});await home();const allTools=page.getByText('All tools',{exact:true}).filter({visible:true}).first();await allTools.tap();const dialog=page.getByRole('dialog');await dialog.waitFor();const search=dialog.locator('input').first();await search.fill(name);const target=dialog.locator(".pwTools button").filter({hasText:name}).first();await target.tap();await page.locator('.pwEditor.visible').waitFor({timeout:90000});await page.waitForFunction(()=>!document.querySelector('.pwWorking'),undefined,{timeout:120000});const dialogText=await page.locator('dialog[open]').allTextContents();if(dialogText.some(s=>/couldn.t complete this action/i.test(s)))throw Error(dialogText.join(' ').slice(0,400));await sleep(600);}
// A visible CAD shell by itself does not prove a specialist tool opened.
// Verify its own workspace marker, including lazy-loaded helper frames.
const workspaceMarker={
 '3D modeling':null,'Parametric CAD':'#app[data-mode="advanced"]',
 'Sculpting':'#gl','Architecture':'#app[data-mode="arch"]',
 'Sign maker':'#textInput','3D printing':'[aria-label="Size X"]',
 'Guided shapes':'#app[data-mode="beginner"]','Interactive tutorials':'.tut-modal',
 'Academy':'#academy','CAM studio':'#cam','3D sketch':'#s3d','Lathe':'#lathe',
 'Brick builder':'#bricks','Voxel modeling':'#voxel','Neon signs':'#front',
 'Layerscape':'#lsMode','Mesh to STEP':'#modeFaces','Cosplay workshop':'#cosforge',
 'Color lithophane':'#clitho','Scan studio':'#scanstudio','Marble run':'#marble',
 'Game studio':'#gstudio','Floor planner':'#m-design',
 'Gear pair':'#app[data-mode="advanced"]','Raised lettering':'#app[data-mode="advanced"]',
};
async function verifyWorkspace(tool){
 const marker=workspaceMarker[tool];
 const until=Date.now()+(['Layerscape','Sculpting','Sign maker','Neon signs','Mesh to STEP'].includes(tool)?90000:40000);
 while(Date.now()<until){
   for(const f of await getFrames()){
     if(tool==='3D modeling'&&f.url().includes('/studio.html'))return;
     if(marker&&await f.locator(marker).first().isVisible().catch(()=>false)){
       if(tool==='Layerscape'&&!await f.evaluate(()=>!!window.__layerscapeReady))continue;
       if(tool==='Sculpting'&&!await f.evaluate(()=>window.__chisel?.tut()?.objs?.length>0).catch(()=>false))continue;
       if(tool==='Gear pair'||tool==='Raised lettering'){
         const models=await f.evaluate(()=>window.JS3D?.list()||[]);
         if(models.length<(tool==='Gear pair'?2:1)||models.some(x=>x.error))continue;
       }
       return;
     }
   }
   await sleep(300);
 }
 throw Error(`The ${tool} workspace did not appear (expected ${marker||'Studio frame'}).`);
}
// Dismiss only the known local onboarding controls, so the audit actually
// reaches the editing workspace instead of certifying an instruction dialog.
async function enterWorkingView(tool) {
  if(tool==='Sculpting')await sleep(700);
  const known = tool === 'Sculpting' ? ["Got it, let's sculpt"] : tool === 'Sign maker' ? ['Start designing'] : tool === '3D sketch' ? ['Start drawing'] : tool === 'Lathe' ? ['Put it on the lathe'] : tool === 'Floor planner' ? ['Skip'] : [];
  for (const name of known) for (const frame of await getFrames()) {
    const button=frame.getByRole('button',{name,exact:true}).first();
    if(await button.isVisible().catch(()=>false)) { try{await button.tap({timeout:30000});}catch(e){if(await button.isVisible().catch(()=>false))throw e;} await sleep(500); break; }
  }
  const extra=tool==='Game studio'?'#gs-dlg:not([hidden]) .gs-dx':tool==='Layerscape'?'#welcomeX':null;
  if(extra)for(const frame of await getFrames()){
    const intro=frame.locator(extra).first();
    if(await intro.isVisible().catch(()=>false)){await intro.tap({timeout:5000});await sleep(300);break;}
  }
  for(const frame of await getFrames()) {
    const close=frame.locator('#try-simple-close');
    if(await close.isVisible().catch(()=>false)) {
      // A legitimate tutorial or academy modal may cover the banner;
      // leave the modal intact rather than trying to tap through it.
      if(await close.tap({trial:true,timeout:800}).then(()=>true,()=>false)) { await close.tap({timeout:5000}); break; }
    }
  }
}
// A tiny synthetic tetrahedron exercises Mesh to STEP's loaded editing view;
// it does not use a customer file or invoke a paid/cloud service.
async function loadFixture(tool){
 if(tool!=='Mesh to STEP'||process.env.PW_PROBE!=='1')return null;
 const vertices=[[0,0,0],[20,0,0],[0,20,0],[0,0,20]];
 const faces=[[0,2,1],[0,1,3],[0,3,2],[1,2,3]];
 const stl='solid practice\n'+faces.map(face=>'facet normal 0 0 0\nouter loop\n'+face.map(i=>'vertex '+vertices[i].join(' ')).join('\n')+'\nendloop\nendfacet').join('\n')+'\nendsolid practice\n';
 for(const f of await getFrames()){
   const input=f.locator('#file[type="file"]');if(!await input.count())continue;
   try{await input.setInputFiles({name:'practice-tetrahedron.stl',mimeType:'model/stl',buffer:Buffer.from(stl)});await f.locator('#fname').filter({hasText:'practice-tetrahedron'}).waitFor({timeout:30000});return {status:'loaded'};}catch(e){return {status:'failed',error:e.message.slice(0,250)};}
 }
 return {status:'file control unavailable'};
}
async function getFrames(){const result=[];for(const f of page.frames()){try{if(f!==page.mainFrame()){const el=await f.frameElement();if(!await el.isVisible())continue;const b=await el.boundingBox();if(!b||b.width<30||b.height<30)continue;}result.push(f);}catch{}}return result;}
async function measure(f){return f.evaluate(()=>{const W=innerWidth,H=innerHeight;const rect=e=>e.getBoundingClientRect();const vis=e=>{const c=getComputedStyle(e),r=rect(e);return c.visibility==='visible'&&c.display!=='none'&&c.opacity!=='0'&&r.width>1&&r.height>1;};const label=e=>e.getAttribute('aria-label')||e.getAttribute('title')||e.getAttribute('placeholder')||(e.innerText||e.textContent||'').trim().replace(/\s+/g,' ').slice(0,60)||e.id||e.tagName;const nodes=[...document.querySelectorAll('button,input:not([type=hidden]),select,textarea,a[href],[role=button]')].filter(vis);const activeModal=[...document.querySelectorAll('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], .modal-back')].filter(vis).at(-1);let visible=0,small=[],clipped=[],blocked=[];for(const e of nodes){if(activeModal&&!activeModal.contains(e))continue;const r=rect(e);if(r.bottom<0||r.top>H||r.right<0||r.left>W)continue;const x=Math.min(W-1,Math.max(0,r.left+r.width/2)),y=Math.min(H-1,Math.max(0,r.top+r.height/2));const hit=document.elementFromPoint(x,y);if(!hit)continue;if(!(e===hit||e.contains(hit)||hit.contains(e))){if(blocked.length<10)blocked.push(label(e));continue;}visible++;if(r.width<30||r.height<30){if(small.length<15)small.push([label(e),Math.round(r.width),Math.round(r.height)]);}if(r.left<-1||r.right>W+1||r.top<-1||r.bottom>H+1){const docScroll=document.scrollingElement;let scroll=(r.bottom>H+1||r.top<-1)&&r.left>=-1&&r.right<=W+1&&docScroll.scrollHeight>docScroll.clientHeight+1&&!/hidden|clip/.test(getComputedStyle(docScroll).overflowY);for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const c=getComputedStyle(a);if((/auto|scroll/.test(c.overflowX)&&a.scrollWidth>a.clientWidth+1)||(/auto|scroll/.test(c.overflowY)&&a.scrollHeight>a.clientHeight+1)){scroll=true;break;}}if(!scroll&&clipped.length<10)clipped.push([label(e),Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]);}}
const cam=document.querySelector('#cam');let camLayout=null;if(cam){const canvas=document.querySelector('#cam-canvas').getBoundingClientRect(),play=document.querySelector('#cam-play').getBoundingClientRect(),mobile=matchMedia('(max-width: 800px), (max-height: 500px) and (pointer: coarse)').matches;camLayout={mobile,canvasHeight:canvas.height,canvasWidth:canvas.width,overlap:Math.max(0,Math.min(canvas.right,play.right)-Math.max(canvas.left,play.left))*Math.max(0,Math.min(canvas.bottom,play.bottom)-Math.max(canvas.top,play.top))};}
const studioStage=document.querySelector('.workplane-stage'),studioPanel=studioStage?.querySelector(':scope > .shape-inspector'),studioView=studioStage?.querySelector(':scope > .workplane-wrap');let studioLayout=null;if(studioStage&&studioPanel&&studioView){const a=studioPanel.getBoundingClientRect(),b=studioView.getBoundingClientRect(),c=studioStage.querySelector(':scope > .camera-controls:not(.measure-bar)')?.getBoundingClientRect();const overlap=(x,y)=>Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top));studioLayout={portrait:matchMedia("(max-width: 640px), (max-width: 900px) and (pointer: coarse) and (orientation: portrait)").matches,landscape:matchMedia("(min-width: 641px) and (max-height: 500px) and (pointer: coarse)").matches,canvasHeight:b.height,canvasWidth:b.width,inspectorOverlap:overlap(a,b),cameraOverlap:c?overlap(a,c):0};}
// Canvas footprints and hit samples are heuristics for manual visual review; overlays and nested editors may intentionally intercept hits.
const canvasFootprints=[...document.querySelectorAll('canvas')].filter(vis).map(e=>{const r=rect(e);const l=Math.max(0,r.left),t=Math.max(0,r.top),rr=Math.min(W,r.right),bb=Math.min(H,r.bottom);const samples=[];if(rr>l&&bb>t)for(let i=0;i<5;i++)for(let j=0;j<5;j++){const x=l+(rr-l)*(i+.5)/5,y=t+(bb-t)*(j+.5)/5;const hit=document.elementFromPoint(x,y);samples.push(hit===e||hit?.contains(e)?'canvas':hit?`${hit.tagName.toLowerCase()}#${hit.id}.${typeof hit.className==='string'?hit.className.split(' ')[0]:''}`:'none');}return {id:e.id,className:String(e.className),bounds:[Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)],visibleWidth:Math.max(0,rr-l),visibleHeight:Math.max(0,bb-t),canvasHits:samples.filter(s=>s==='canvas').length,samples};}).filter(c=>c.visibleWidth*c.visibleHeight>2000).sort((a,b)=>b.visibleWidth*b.visibleHeight-a.visibleWidth*a.visibleHeight).slice(0,4);
return {canvasFootprints,studioLayout,camLayout,title:document.title,width:W,height:H,scrollW:document.documentElement.scrollWidth,scrollH:document.documentElement.scrollHeight,bodyW:document.body?.scrollWidth,visibleTargets:visible,small,clipped,blocked,bodyText:(document.body?.innerText||'').replace(/\s+/g,' ').slice(0,230)};});}
// Exercise a safe local control in each workspace when it is available.
// These probes check real touch targeting, not manufacturing correctness.
const probes={
 '3D modeling':['[aria-label="Add shape"]','[aria-label="Add shape"][aria-expanded="true"]'],
 'Parametric CAD':['#snap-more','#snap-menu'], 'Guided shapes':['#snap-more','#snap-menu'],
 'Architecture':['#arch-panel-toggle','.arch-panel.arch-collapsed'],
 'Sculpting':['#tools [data-easy="e-dig"]','#tools [data-easy="e-dig"][aria-pressed="true"]'], 'Sign maker':['#helpBtn'],
 '3D printing':['[aria-label="Reset size"]'],
 'Interactive tutorials':['.tut-tabs button:nth-child(2)','.tut-tabs button:nth-child(2)[aria-pressed="true"]'],
 'Academy':['#ac-new','#ac-first'], 'CAM studio':['#cam-showmodel'],
 '3D sketch':['#s3d-smooth'], 'Lathe':['label:has(#lathe-snap)','#lathe-snap:not(:checked)'], 'Brick builder':['#bk-scale'],
 'Voxel modeling':['#vx-grid'], 'Neon signs':['#front'],
 'Layerscape':['#lsMode button[data-mode="puzzle"]','#pzApp:not([hidden])'],
 'Mesh to STEP':['#modeMesh','#modeMesh[aria-pressed="true"]'],
 'Cosplay workshop':['#cf-fitall'], 'Color lithophane':['#clitho-tabs button:nth-child(2)'],
 'Scan studio':['#sc-markers'], 'Marble run':['#mr-fit'],
 'Game studio':['#gs-tuts','#gs-dlg:not([hidden])'], 'Floor planner':['#m-design'],
 'Gear pair':['#snap-more','#snap-menu'], 'Raised lettering':['#snap-more','#snap-menu'],
};
// Playwright's stability check can time out on an animated software GPU.
// Fall back only when the control's actual center is unoccluded, then send
// a real touchscreen event (not a forced DOM click).
async function tapReachable(el){
 try { await el.tap({trial:true,timeout:5000}); }
 catch(error){
   const hit=await el.evaluate(e=>{const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2,h=document.elementFromPoint(x,y);return {ok:!!h&&(e===h||e.contains(h)),hit:h?.id||h?.className||h?.tagName};}).catch(()=>({ok:false}));
   if(!hit.ok)throw Error(`${error.message.slice(0,180)}; center hit ${String(hit.hit)}`);
   const b=await el.boundingBox();if(!b)throw error;
   await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2);return 'actual touchscreen';
 }
 // Never repeat a real tap just because its event handler took time to return.
 await el.tap({timeout:20000});return 'playwright';
}
async function tapAndWait(el,expected,timeout=15000){
 try{await tapReachable(el);}catch(error){try{await expected.waitFor({state:'visible',timeout});return 'state confirmed after slow tap';}catch{throw error;}}
 await expected.waitFor({state:'visible',timeout});return 'tapped';
}
async function studioSelectionProbe(tool){
 if(tool!=='3D modeling'||process.env.PW_STUDIO_SELECTION_TEST!=='1')return null;
 const f=(await getFrames()).find(f=>f.url().includes('/studio.html'));
 if(!f)return {status:'failed',error:'Studio frame unavailable'};
 const detail={};
 try{
   const item=f.getByText('Rounded Box',{exact:true}).filter({visible:true}).first();
   await item.waitFor({state:'visible',timeout:20000});
   await tapReachable(item);
   const panel=f.locator('.workplane-stage > .shape-inspector').first();
   const placing=f.locator('.workplane-wrap.cruising .three-workplane-host');
   if(await placing.isVisible().catch(()=>false)){const b=await placing.boundingBox();await page.touchscreen.tap(b.x+b.width*.58,b.y+b.height*.5);}
   await panel.waitFor({state:'visible',timeout:30000});
   const layout=()=>f.evaluate(()=>{const s=document.querySelector('.workplane-stage'),ins=s.querySelector(':scope > .shape-inspector'),view=s.querySelector(':scope > .workplane-wrap'),cam=s.querySelector(':scope > .camera-controls:not(.measure-bar)');const a=ins.getBoundingClientRect(),b=view.getBoundingClientRect(),c=cam?.getBoundingClientRect();const overlap=(x,y)=>Math.max(0,Math.min(x.right,y.right)-Math.max(x.left,y.left))*Math.max(0,Math.min(x.bottom,y.bottom)-Math.max(x.top,y.top));return {stageHeight:s.clientHeight,panelHeight:a.height,canvasHeight:b.height,canvasWidth:b.width,inspectorOverlap:overlap(a,b),cameraOverlap:c?overlap(a,c):0};});
   await sleep(400);detail.expanded=await layout();
   if(detail.expanded.inspectorOverlap>1||detail.expanded.cameraOverlap>1||detail.expanded.canvasHeight<180)throw Error('Inspector or camera controls cover the drawing');
   detail.selectedShot=captureProbe(tool)?await shot(path.join(out,'studio-rounded-box-selected.jpg')):null;
   const hole=panel.locator('.hole-choice'),solid=panel.locator('.solid-choice');
   await tapReachable(hole);await hole.waitFor({state:'visible',timeout:10000});detail.hole=await hole.getAttribute('aria-pressed')==='true';
   await tapReachable(solid);detail.solid=await solid.getAttribute('aria-pressed')==='true';
   const toggle=panel.locator('.shape-inspector-header button[aria-expanded]').first();
   await tapAndWait(toggle,f.locator('.workplane-stage > .shape-inspector.minimized'),15000);
   await sleep(350);detail.collapsed=await layout();
   detail.collapsedShot=captureProbe(tool)?await shot(path.join(out,'studio-rounded-box-collapsed.jpg')):null;
   await tapAndWait(toggle,f.locator('.workplane-stage > .shape-inspector:not(.minimized)'),15000);
   await sleep(350);detail.reopened=await layout();
   const pin=f.locator('.transform-overlay .dimension-pin').filter({visible:true}).first();
   await tapReachable(pin);detail.pin=await pin.getAttribute('aria-pressed')==='true';
   if(detail.pin)await tapReachable(pin);
   async function swipePanel(el){
     const b=await el.boundingBox(),before=await el.evaluate(e=>e.scrollTop),max=await el.evaluate(e=>e.scrollHeight-e.clientHeight);
     if(!b||max<20)return {before,max,after:before,required:false};
     const x=b.x+Math.min(12,b.width*.25),y=b.y+b.height*.85,delta=Math.min(110,b.height*.48);
     const client=await ctx.newCDPSession(page);
     try{await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=6;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-delta*i/6}]});await sleep(25);}await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(250);return {required:true,before,after:await el.evaluate(e=>e.scrollTop),max};}
     finally{await client.detach().catch(()=>{});}
   }
   detail.settingsScroll=await swipePanel(panel);
   detail.cameraScroll=await swipePanel(f.locator('.workplane-stage > .camera-controls:not(.measure-bar)').first());
   const scrollOK=q=>!q.required||q.after>q.before;
   return {status:detail.hole&&detail.solid&&detail.pin&&detail.collapsed.canvasHeight>detail.expanded.canvasHeight+40&&detail.reopened.inspectorOverlap<1&&scrollOK(detail.settingsScroll)&&scrollOK(detail.cameraScroll)?'passed':'failed',...detail};
 }catch(e){detail.failureShot=await shot(path.join(out,'studio-inspector-failure.jpg'));return {status:'failed',...detail,error:e.message.slice(0,300)};}
}
async function studioCleanViewProbe(tool){
 if(tool!=='3D modeling'||process.env.PW_STUDIO_CLEAN_VIEW_TEST!=='1')return null;
 const f=(await getFrames()).find(f=>f.url().includes('/studio.html'));
 if(!f)return {status:'failed',error:'Studio unavailable'};
 const detail={};
 try{
  const panel=f.locator('.workplane-stage > .shape-inspector').first();
  const ribbon=f.locator('.secondary-toolbar').first(),rail=f.locator('.workplane-stage > .camera-controls:not(.measure-bar)').first(),view=f.locator('.workplane-stage > .workplane-wrap');
  const metrics=()=>f.evaluate(()=>{const el=document.querySelector('.workplane-stage > .workplane-wrap'),r=el.getBoundingClientRect();return {width:r.width,height:r.height,hidden:document.documentElement.hasAttribute('data-partwise-clean-view'),selected:!!document.querySelector('.workplane-stage > .shape-inspector')};});
  await panel.waitFor({state:'visible',timeout:15000});
  detail.before=await metrics();
  const hide=page.getByRole('button',{name:'Hide editor controls',exact:true});
  await tapReachable(hide);await ribbon.waitFor({state:'hidden',timeout:15000});await rail.waitFor({state:'hidden',timeout:15000});
  await sleep(350);detail.clean=await metrics();
  detail.ribbonHidden=!await ribbon.isVisible();detail.railHidden=!await rail.isVisible();detail.panelHidden=!await panel.isVisible();
  detail.shellStillVisible=await page.getByRole('button',{name:'All tools',exact:true}).isVisible();
  detail.cleanShot=captureProbe(tool)?await shot(path.join(out,'studio-clean-view.jpg')):null;
  detail.orientations=[];
  for(const [w,h] of [[390,740],[320,720],[820,1180],[844,390]]){
    await page.setViewportSize({width:w,height:h});await sleep(350);
    const state=await metrics(),showButton=page.getByRole('button',{name:'Show editor controls',exact:true});
    const shellFits=await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1);
    detail.orientations.push({w,h,...state,ribbonHidden:!await ribbon.isVisible(),railHidden:!await rail.isVisible(),showVisible:await showButton.isVisible(),shellFits});
  }
  await page.setViewportSize({width:1180,height:820});await sleep(350);
  detail.desktopRestored=!(await metrics()).hidden&&await ribbon.isVisible()&&await rail.isVisible();
  await page.setViewportSize({width:390,height:844});await sleep(350);
  const show=page.getByRole('button',{name:'Show editor controls',exact:true});await tapReachable(show);
  await ribbon.waitFor({state:'visible',timeout:15000});await rail.waitFor({state:'visible',timeout:15000});await panel.waitFor({state:'visible',timeout:15000});
  await sleep(350);detail.restored=await metrics();
  detail.restoredShot=captureProbe(tool)?await shot(path.join(out,'studio-controls-restored.jpg')):null;
  return {status:detail.clean.hidden&&detail.clean.selected&&detail.ribbonHidden&&detail.railHidden&&detail.panelHidden&&detail.shellStillVisible&&detail.clean.height>detail.before.height+100&&detail.orientations.every(x=>x.hidden&&x.ribbonHidden&&x.railHidden&&x.showVisible&&x.shellFits&&x.width>=x.w-1)&&detail.desktopRestored&&!detail.restored.hidden&&detail.restored.selected?'passed':'failed',...detail};
 }catch(e){detail.failureShot=await shot(path.join(out,'studio-clean-view-failure.jpg'));return {status:'failed',...detail,error:e.message.slice(0,300)};}
}
async function camMobileProbe(tool){
 if(tool!=='CAM studio')return null;
 for(const f of await getFrames()){
  const root=f.locator('#cam');if(!await root.isVisible().catch(()=>false))continue;
  const detail={};
  try{
   const layout=()=>f.evaluate(()=>{const root=document.querySelector('#cam'),c=document.querySelector('#cam-canvas').getBoundingClientRect(),p=document.querySelector('#cam-play').getBoundingClientRect();return {width:c.width,height:c.height,frameHeight:innerHeight,overlap:Math.max(0,Math.min(c.right,p.right)-Math.max(c.left,p.left))*Math.max(0,Math.min(c.bottom,p.bottom)-Math.max(c.top,p.top)),pane:root.dataset.mobilePane};});
   detail.preview=await layout();
   if(detail.preview.overlap>1||detail.preview.height<240)throw Error('Canvas obstructed or too small');
   await tapAndWait(f.getByRole('button',{name:'Cut settings',exact:true}),f.locator('#cam-machine'),15000);
   detail.setupAccessible=await f.locator('#cam-material').isVisible()&&await f.locator('#cam-export').isVisible();
   detail.setupShot=captureProbe(tool)?await shot(path.join(out,'cam-studio-390-settings.jpg')):null;
   await tapAndWait(f.getByRole('button',{name:'Preview',exact:true}),f.locator('#cam-canvas'),15000);
   await sleep(300);detail.returned=await layout();
   detail.previewShot=captureProbe(tool)?await shot(path.join(out,'cam-studio-390-preview.jpg')):null;
   // Use only on-screen simulation. Do not export or connect machinery.
   const play=f.locator('#cam-playbtn');await tapReachable(play);await sleep(250);
   detail.playing=(await play.innerText()).includes('Pause');
   if(detail.playing)await tapReachable(play);
   detail.paused=(await play.innerText()).includes('Play');
   return {status:detail.setupAccessible&&detail.returned.overlap<1&&detail.returned.height>=240&&detail.playing&&detail.paused?'passed':'failed',...detail};
  }catch(e){return {status:'failed',...detail,error:e.message.slice(0,250)};}
 }
 return {status:'failed',error:'CAM workspace unavailable'};
}
async function signNavigationProbe(tool){
 if(tool!=='Sign maker')return null;
 for(const f of await getFrames()){
  const settings=f.locator('#jumpSettings');if(!await settings.isVisible().catch(()=>false))continue;
  try{
   const before=await f.evaluate(()=>document.scrollingElement.scrollTop);
   await tapReachable(settings);await sleep(200);
   const after=await f.evaluate(()=>document.scrollingElement.scrollTop);
   const screenshot=captureProbe(tool)?await shot(path.join(out,`${slug(tool)}-390-settings.jpg`)):null;
   await tapReachable(f.locator('#jumpPreview'));await sleep(200);
   const returned=await f.evaluate(()=>document.scrollingElement.scrollTop);
   return {status:after>before+100&&returned<after-100?'passed':'failed',before,after,returned,screenshot};
  }catch(e){return {status:'failed',error:e.message.slice(0,250)};}
 }
 return {status:'navigation unavailable'};
}
async function floorProbe(tool){
 if(tool!=='Floor planner')return null;
 for(const f of await getFrames()){
  const toggle=f.locator('#fp-tools-toggle');if(!await toggle.isVisible().catch(()=>false))continue;
  try{
   const wrap=f.locator('#wrap');const before=(await wrap.boundingBox())?.y;
   await tapReachable(toggle);await sleep(250);
   const after=(await wrap.boundingBox())?.y,hidden=!await f.locator('#tb').isVisible();
   const screenshot=captureProbe(tool)?await shot(path.join(out,`${slug(tool)}-390-compact.jpg`)):null;
   await tapReachable(toggle);const reopened=await f.locator('#tb').isVisible();
   return {status:hidden&&reopened&&before>after+20?'passed':'failed',before,after,hidden,reopened,screenshot};
  }catch(e){return {status:'failed',error:e.message.slice(0,250)};}
 }
 return {status:'toggle unavailable'};
}
async function probe(tool){
 const [target,expected]=probes[tool]||[];
 if(!target)return {status:'not configured'};
 for(const f of (await getFrames()).reverse()){
   const el=f.locator(target).first();
   if(!await el.isVisible().catch(()=>false)||!await el.isEnabled().catch(()=>false))continue;
   try{
     const method=expected?await tapAndWait(el,f.locator(expected).first(),tool==='Layerscape'?25000:10000):await tapReachable(el);
     return {status:'tapped',target,verifiedState:expected||null,method};
   }catch(e){const state=tool==='Layerscape'?await f.evaluate(()=>({mode:document.documentElement.dataset.lsmode,pressed:document.querySelector('#lsMode button[data-mode="puzzle"]')?.getAttribute('aria-pressed'),puzzleHidden:document.querySelector('#pzApp')?.hidden})).catch(()=>null):null;return {status:'failed',target,error:e.message.slice(0,300),state};}
 }
 return {status:'unavailable in initial state',target};
}
async function sculptStrokeProbe(tool){
 if(tool!=='Sculpting')return null;
 for(const f of await getFrames()){
  const canvas=f.locator('#gl');if(!await canvas.isVisible().catch(()=>false))continue;
  let client;
  try{
   await f.waitForFunction(()=>window.__chisel?.tut()?.objs?.length>0,undefined,{timeout:30000});
   const before=await f.evaluate(()=>window.__chisel.tut());
   const brush=f.locator('#tools [data-easy="e-add"]');if(await brush.isVisible())await tapReachable(brush);
   const b=await canvas.boundingBox();if(!b)throw Error('Sculpt canvas unavailable');
   const x=b.x+b.width*.50,y=b.y+b.height*.64;
   client=await ctx.newCDPSession(page);
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
   for(let i=1;i<=7;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*3,y:y+4}]});await sleep(30);}
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(500);
   const after=await f.evaluate(()=>window.__chisel.tut());
   const changed=after.objs.some((o,i)=>o.rev>(before.objs[i]?.rev||0));
   return {status:after.strokes>before.strokes||after.hist>before.hist||changed?'passed':'failed',objects:after.objs.length,before:before.strokes,after:after.strokes,changed};
  }catch(e){return {status:'failed',error:e.message.slice(0,220)};}finally{await client?.detach().catch(()=>{});}
 }
 return {status:'canvas unavailable'};
}
async function gameMobileProbe(tool){
 if(tool!=='Game studio')return null;
 for(const f of await getFrames()){
  const assets=f.getByRole('button',{name:'Assets',exact:true});if(!await assets.isVisible().catch(()=>false))continue;
  const detail={};
  try{
   await tapReachable(assets);
   const tile=f.locator('#gs-grid .gs-tile').first();await tile.waitFor({state:'visible',timeout:10000});
   detail.before=await f.evaluate(()=>window.__app.gameStudio.game.entities.length);
   detail.libraryShot=captureProbe(tool)?await shot(path.join(out,`${slug(tool)}-390-assets.jpg`)):null;
   await tapReachable(tile);
   await f.locator('#gstudio[data-mobile-pane="scene"]').waitFor({state:'visible',timeout:5000});
   detail.after=await f.evaluate(()=>window.__app.gameStudio.game.entities.length);
   detail.assetStatus=detail.after===detail.before+1?'passed':'failed';
   await tapReachable(f.getByRole('button',{name:'Inspector',exact:true}));
   await f.locator('.gs-side').waitFor({state:'visible',timeout:5000});
   await tapReachable(f.getByRole('button',{name:'Scene',exact:true}));
   detail.sceneShot=captureProbe(tool)?await shot(path.join(out,`${slug(tool)}-390-scene.jpg`)):null;
   detail.inspectorStatus='passed';
   await tapAndWait(f.locator('#gs-play'),f.locator('#gs-playbox:not([hidden])'),20000);
   detail.playStarted=true;
   try{await tapReachable(f.locator('#gs-play'));}catch(e){if(await f.locator('#gs-playbox').isVisible().catch(()=>true))throw e;}
   await f.locator('#gs-playbox').waitFor({state:'hidden',timeout:20000});
   detail.playStopped=true;
   return {status:detail.assetStatus==='passed'?'passed':'failed',...detail};
  }catch(e){return {status:'failed',...detail,error:e.message.slice(0,350)};}
 }
 return {status:'mobile tabs unavailable'};
}
async function sketchStrokeProbe(tool){
 if(tool!=='3D sketch')return null;
 for(const f of await getFrames()){
   const canvas=f.locator('#s3d-canvas');if(!await canvas.isVisible().catch(()=>false))continue;
   const b=await canvas.boundingBox();if(!b||b.width<100||b.height<100)continue;
   let client;
   try{
     const before=await f.evaluate(()=>window.__app?.sketch3d?._ui()?.st.strokes.length||0);
     const split=await f.evaluate(()=>window.__app.sketch3d._ui().xl);
     const x=b.x+split+(b.width-split)*.45,y=b.y+b.height*.50;
     client=await ctx.newCDPSession(page);
     await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
     for(let i=1;i<=8;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*3,y:y+Math.sin(i/8*Math.PI)*6}]});await sleep(20);}
     await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(400);
     const after=await f.evaluate(()=>window.__app.sketch3d._ui().st.strokes.length);
     return {status:after>before?'passed':'failed',before,after,drawingWidth:b.width-split};
   }catch(e){return {status:'failed',error:e.message.slice(0,250)};}finally{await client?.detach().catch(()=>{});}
 }
 return {status:'canvas unavailable'};
}
async function compactProbe(tool){
 for(const f of await getFrames()){
   const toggle=f.getByRole('button',{name:'Tool settings',exact:true});
   if(!await toggle.isVisible().catch(()=>false))continue;
   try{
     const view=f.locator('.s3d-panes').filter({visible:true}).first();
     const before=(await view.boundingBox())?.height||0;
     await tapAndWait(toggle,f.locator('.s3d-bar-compact'),12000);await sleep(300);
     const after=(await view.boundingBox())?.height||0;
     const collapsed=await toggle.getAttribute('aria-expanded')==='false';
     await tapAndWait(toggle,f.locator('.s3d-mobile-toggle[aria-expanded="true"]'),15000);
     const reopened=true;
     return {status:collapsed&&reopened&&after>before+12?'passed':'failed',before,after,collapsed,reopened};
   }catch(e){return {status:'failed',error:e.message.slice(0,250)};}
 }
 return {status:'not applicable'};
}
async function compactEvidence(tool){
 for(const f of await getFrames()){
  const toggle=f.getByRole('button',{name:'Tool settings',exact:true});
  if(!await toggle.isVisible().catch(()=>false))continue;
  try{await toggle.tap({timeout:5000});return await shot(path.join(out,`${slug(tool)}-390-compact.jpg`));}catch(e){return e.message.slice(0,150);}
 }
 return null;
}
async function scrollProbe(){
 for(const f of (await getFrames()).reverse()){
   const candidates=f.locator('.bk-side,.cf-side,.cf-outfit,.gs-side,.gs-lib,.arch-panel,.tut-modal .mbody,.s3d-modal,html');
   for(const el of await candidates.all()){
     if(!await el.isVisible().catch(()=>false))continue;
     const dimensions=await el.evaluate(e=>({max:e.scrollHeight-e.clientHeight,top:e.scrollTop}));
     if(dimensions.max<55)continue;
     const b=await el.boundingBox();if(!b||b.height<75)continue;
     const viewport=f===page.mainFrame()?{x:0,y:0,...page.viewportSize()}:await (await f.frameElement()).boundingBox();
     if(!viewport)continue;
     const top=Math.max(b.y,viewport.y),bottom=Math.min(b.y+b.height,viewport.y+viewport.height);
     if(bottom-top<75)continue;
     const x=Math.max(b.x,viewport.x)+Math.min(12,b.width/3),y=top+(bottom-top)*.78,delta=Math.min(100,(bottom-top)*.45);
     let client;
     try{
       client=await ctx.newCDPSession(page);
       await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
       for(let i=1;i<=5;i++){await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:y-delta*i/5}]});await sleep(20);}
       await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await sleep(200);
       const after=await el.evaluate(e=>e.scrollTop);
       return {status:after>dimensions.top?'scrolled':'not scrolled',before:dimensions.top,after,max:dimensions.max};
     }catch(e){return {status:'failed',error:e.message.slice(0,200)};}finally{await client?.detach().catch(()=>{});}
   }
 }
 return {status:'no overflowing panel'};
}
async function shot(file){
 let client,timer;
 try{
   client=await ctx.newCDPSession(page);
   const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('screenshot deadline')),20000);});
   const res=await Promise.race([client.send('Page.captureScreenshot',{format:'jpeg',quality:72,fromSurface:true,captureBeyondViewport:false}),deadline]);
   await fs.writeFile(file,Buffer.from(res.data,'base64'));
   return true;
 }catch(e){return e.message.slice(0,150);}finally{
   clearTimeout(timer);
   if(client)await Promise.race([client.detach().catch(()=>{}),sleep(1500)]);
 }
}
async function workshopFocusProbe(tool){
 if(process.env.PW_WORKSHOP_FOCUS_TEST!=='1'||!['Guided shapes','Parametric CAD'].includes(tool))return null;
 try{
  await page.setViewportSize({width:844,height:390});await sleep(500);
  const f=(await getFrames()).find(f=>f.url().includes('/workshop/'));if(!f)throw Error('Workshop frame missing');
  const whole=f.locator('#simple-whole-plate').first(),viewport=f.locator('#viewport');
  const before=await viewport.boundingBox();await whole.tap({timeout:5000});await sleep(400);
  const after=await viewport.boundingBox(),pressed=await whole.getAttribute('aria-pressed');
  if(captureProbe(tool))await shot(path.join(out,slug(tool)+'-landscape-focus.jpg'));
  await whole.tap({timeout:5000});await sleep(400);
  const restored=await viewport.boundingBox(),restoredPressed=await whole.getAttribute('aria-pressed');
  await page.setViewportSize({width:390,height:740});await sleep(500);
  const portraitRestored=await whole.evaluate(e=>e.parentElement.id!=='viewport');
  await page.setViewportSize({width:844,height:390});await sleep(400);
  const landscapeReapplied=await whole.evaluate(e=>e.parentElement.id==='viewport');
  return {status:pressed==='true'&&restoredPressed==='false'&&after.width>=800&&after.height>=300&&after.height>before.height+100&&Math.abs(restored.height-before.height)<2&&portraitRestored&&landscapeReapplied?'passed':'failed',before,after,restored,pressed,restoredPressed,portraitRestored,landscapeReapplied};
 }catch(e){return {status:'failed',error:e.message.slice(0,250)};}
 finally{await page.setViewportSize({width:390,height:844}).catch(()=>{});}
}
// Real native controls, not detached mockups. Optional because it exercises
// tool category selection, repeated focus restore and render quality changes.
async function referenceFocusProbe(tool){
 if(process.env.PW_REFERENCE_FOCUS_TEST!=='1'||!['Architecture','Sculpting'].includes(tool))return null;
 const isArch=tool==='Architecture';
 const detail={};
 try{
  await page.setViewportSize({width:844,height:390});await sleep(450);
  const f=(await getFrames()).find(f=>isArch?f.url().includes('/workshop/'):f.url()==='about:srcdoc'&&f.locator);
  if(!f)throw Error('Native workspace frame missing');
  const view=f.locator(isArch?'#viewport':'#view'),toggle=f.locator(isArch?'#ar-focus-view':'#sculpt-focus-view');
  if(isArch){
    const group=f.locator('#ar-category');
    await group.selectOption('openings');await sleep(150);
    const openings=await f.locator('#ar-door').isVisible()&&!await f.locator('#ar-wall').isVisible();
    await tapReachable(f.locator('#ar-door'));await sleep(150);
    const doorActive=await f.locator('#ar-door').getAttribute('aria-pressed')==='true';
    await group.selectOption('style'); const style=await f.locator('#ar-furn-tool').isVisible();
    await group.selectOption('site'); const site=await f.locator('#ar-land').isVisible();
    await group.selectOption('view'); const viewTools=await f.locator('#ar-plan').isVisible();
    await group.selectOption('output'); const output=await f.locator('#ar-floorplanner').isVisible();
    await group.selectOption('all'); const all=await f.locator('#ar-wall').isVisible()&&await f.locator('#ar-floorplanner').isVisible();
    await group.selectOption('build');await tapReachable(f.locator('#ar-select'));
    detail.groups={openings,doorActive,style,site,viewTools,output,all};
    if(Object.values(detail.groups).some(v=>!v))throw Error('A context group or native tool did not work');
  }else{
    const quality=f.locator('#sculpt-quality');
    const pixelState=()=>f.evaluate(()=>{const c=document.querySelector('#gl');return {width:c.width,height:c.height,cssW:c.clientWidth,cssH:c.clientHeight,objects:window.__chisel?.tut()?.objs?.map(o=>({name:o.name,triangles:o.tris??o.triangles??null}))};});
    await quality.selectOption('normal');await sleep(250);const fast=await pixelState();
    await quality.selectOption('ultra');await sleep(250);const sharp=await pixelState();
    const same=JSON.stringify(fast.objects)===JSON.stringify(sharp.objects);
    const ratio=(sharp.width*sharp.height)/Math.max(1,fast.width*fast.height);
    await quality.selectOption('auto');await sleep(250);
    detail.quality={fast,sharp,ratio,same,restored:await quality.inputValue()};
    if(!same||detail.quality.restored!=='auto'||(Number(process.env.PW_DPR||1)>=2&&ratio<3.8))throw Error('Quality change did not preserve the sculpt or adjust the pixel budget');
  }
  const before=await view.boundingBox();
  if(captureProbe(tool))await shot(path.join(out,slug(tool)+'-reference-controls.jpg'));
  await toggle.tap({timeout:8000});await sleep(500);
  const focused=await view.boundingBox(),pressed=await toggle.getAttribute('aria-pressed');
  if(captureProbe(tool))await shot(path.join(out,slug(tool)+'-reference-focus.jpg'));
  await toggle.tap({timeout:8000});await sleep(400);
  const restored=await view.boundingBox(),restoredPressed=await toggle.getAttribute('aria-pressed');
  detail.landscape={before,focused,restored,pressed,restoredPressed};
  if(pressed!=='true'||restoredPressed!=='false'||focused.width<800||focused.height<290||focused.height<=before.height+40||Math.abs(restored.height-before.height)>5)throw Error('Landscape focus did not expand and restore the real canvas');
  const portrait=[];detail.portrait=portrait;
  for(const [w,h] of [[320,720],[390,740],[820,1180]]){
    await page.setViewportSize({width:w,height:h});await sleep(450);
    const b=await view.boundingBox();await toggle.tap({timeout:8000});await sleep(450);
    const a=await view.boundingBox(),shown=await toggle.getAttribute('aria-pressed')==='true';
    await toggle.tap({timeout:8000});await sleep(350);
    const r=await view.boundingBox();portrait.push({w,h,before:b,focused:a,restored:r,shown});
    if(!shown||a.width<w-10||a.height<h-75||Math.abs(r.height-b.height)>5)throw Error('Portrait focus did not expand and restore at '+w);
  }
  detail.portrait=portrait;
  await page.setViewportSize({width:1180,height:820});await sleep(450);
  detail.desktopNative=!(await toggle.isVisible());
  if(!detail.desktopNative)throw Error('Compact control leaked into desktop');
  return {status:'passed',...detail};
 }catch(e){return {status:'failed',error:e.message.slice(0,450),...detail};}
 finally{await page.setViewportSize({width:390,height:844}).catch(()=>{});}
}
// Exercise the actual overflow menu, including its left-wrapped anchor in Chisel.
async function fileMenuProbe(tool){
 if(process.env.PW_FILE_MENU_TEST!=='1'||!['Sculpting','Architecture','Guided shapes','Parametric CAD'].includes(tool))return null;
 const detail={sizes:[]};
 const menuState=menu=>menu.evaluate(e=>{const r=e.getBoundingClientRect();return {
  x:r.left,y:r.top,right:r.right,bottom:r.bottom,width:innerWidth,height:innerHeight,
  scrollWidth:e.scrollWidth,clientWidth:e.clientWidth,scrollHeight:e.scrollHeight,clientHeight:e.clientHeight
 };});
 const assertFit=(r,label)=>{if(r.x<0||r.y<0||r.right>r.width+1||r.bottom>r.height+1||r.scrollWidth>r.clientWidth+1||r.clientHeight<80)throw Error(label+' outside viewport: '+JSON.stringify(r));};
 try{
  await page.setViewportSize({width:390,height:740});await sleep(300);
  const host=(await getFrames()).find(f=>f.url().includes('/workshop/'));
  if(!host)throw Error('Workshop frame missing');
  const trigger=host.locator('#btn-export'),menu=host.locator('#menu-export');
  await tapAndWait(trigger,menu);await sleep(250);
  if(captureProbe(tool))detail.openShot=await shot(path.join(out,slug(tool)+'-file-menu-open.jpg'));
  for(const [w,h] of [[390,740],[320,720],[844,390],[820,1180],[1180,820],[390,740]]){
   await page.setViewportSize({width:w,height:h});await sleep(350);
   const state=await menuState(menu);detail.sizes.push({w,h,...state});assertFit(state,'Host file menu');
   if(await trigger.getAttribute('aria-expanded')!=='true')throw Error('File menu trigger lost open state');
  }
  // A long menu must actually scroll, and the sticky Close must still be reachable.
  const scroll=await menu.evaluate(e=>{e.scrollTop=e.scrollHeight;return {top:e.scrollTop,remaining:e.scrollHeight-e.clientHeight-e.scrollTop};});
  detail.scroll=scroll;
  if(scroll.top<30||scroll.remaining>2)throw Error('Long file menu cannot reach bottom');
  const last=menu.locator('#btn-codecad');
  if(!await last.isVisible())throw Error('Last command unavailable');
  const close=menu.locator('.menu-close-row button');
  await tapReachable(close);await menu.waitFor({state:'hidden'});
  detail.closed=await trigger.getAttribute('aria-expanded')==='false';
  await tapAndWait(trigger,menu);await trigger.press('Escape');await menu.waitFor({state:'hidden'});
  detail.escape=true;
  // Settings shares the same fit logic; check a touch tablet where its trigger is visible.
  await page.setViewportSize({width:820,height:1180});await sleep(350);
  const settings=host.locator('#btn-theme'),settingsMenu=host.locator('#menu-theme');
  if(await settings.isVisible()){
   await tapAndWait(settings,settingsMenu);await sleep(200);
   detail.settings=await menuState(settingsMenu);assertFit(detail.settings,'Settings menu');
   await tapReachable(settingsMenu.locator('.menu-close-row button'));await settingsMenu.waitFor({state:'hidden'});
  }
  await page.setViewportSize({width:390,height:740});await sleep(350);
  if(tool==='Sculpting'){
   const sculpt=(await getFrames()).find(f=>f.url()==='about:srcdoc');
   if(!sculpt)throw Error('Sculpt frame missing');
   const localTrigger=sculpt.locator('#exportBtn'),localMenu=sculpt.locator('#expMenu');
   await tapAndWait(localTrigger,localMenu);await sleep(250);
   detail.nativeOpen=await menuState(localMenu);assertFit(detail.nativeOpen,'Chisel local export');
   if(captureProbe(tool))detail.localShot=await shot(path.join(out,slug(tool)+'-local-export-menu.jpg'));
   await page.setViewportSize({width:320,height:720});await sleep(350);
   detail.nativeResized=await menuState(localMenu);assertFit(detail.nativeResized,'Resized Chisel local export');
   await localTrigger.press('Escape');await localMenu.waitFor({state:'hidden'});detail.nativeClosed=await localTrigger.getAttribute('aria-expanded')==='false';
  }
  return {status:detail.closed&&detail.escape&&detail.nativeClosed!==false?'passed':'failed',...detail};
 }catch(e){return {status:'failed',error:e.message.slice(0,600),...detail};}
 finally{await page.setViewportSize({width:390,height:844}).catch(()=>{});}
}
// The owner's mobile screenshot showed a modal wider than its entire viewport.
async function designsProbe(tool){
 if(process.env.PW_DESIGNS_TEST!=='1'||!['Architecture','Sculpting','Guided shapes','Parametric CAD'].includes(tool))return null;
 const detail={viewports:[]};
 try{
  await page.setViewportSize({width:390,height:740});await sleep(300);
  const host=(await getFrames()).find(f=>f.url().includes('/workshop/'));
  if(!host)throw Error('Workshop frame unavailable');
  const trigger=host.locator('#btn-projects'),dlg=host.getByRole('dialog',{name:'Your designs'}),close=dlg.getByRole('button',{name:'Close',exact:true});
  await tapAndWait(trigger,dlg);await dlg.locator('.newcards').waitFor({state:'visible',timeout:20000});await sleep(250);
  const snapshot=()=>dlg.evaluate(e=>{
    const rect=n=>{const r=n.getBoundingClientRect();return {left:r.left,top:r.top,right:r.right,bottom:r.bottom,width:r.width,height:r.height};};
    const m=rect(e),b=e.querySelector('.mbody'),c=e.querySelector('.xbtn'),g=e.querySelector('.projgrid');
    const visible=n=>!!n.getClientRects().length&&getComputedStyle(n).visibility!=='hidden';
    const controls=[...e.querySelectorAll('button,summary')].filter(visible).map(n=>({label:n.getAttribute('aria-label')||n.textContent.trim(),...rect(n)}));
    return {m,close:rect(c),body:rect(b),bodyScrollWidth:b.scrollWidth,bodyClientWidth:b.clientWidth,bodyScrollHeight:b.scrollHeight,bodyClientHeight:b.clientHeight,grid:rect(g),viewport:{w:innerWidth,h:innerHeight},cards:g.querySelectorAll('.pcard').length,overwide:controls.filter(r=>r.left<m.left-1||r.right>m.right+1).map(r=>r.label)};
  });
  if(captureProbe(tool)){await sleep(2700);await shot(path.join(out,slug(tool)+'-designs-open.jpg'));}
  const first=await snapshot();detail.initial=first;
  if(process.env.PW_DESIGNS_BASELINE==='1')return {status:'observed',...detail};
  const fits=r=>r.m.left>=0&&r.m.top>=0&&r.m.right<=r.viewport.w+1&&r.m.bottom<=r.viewport.h+1&&r.close.right<=r.viewport.w&&r.close.top>=0&&r.close.bottom<=r.viewport.h&&r.bodyScrollWidth<=r.bodyClientWidth+1&&r.overwide.length===0;
  for(const [w,h] of [[390,740],[320,720],[844,390],[820,1180],[1180,820],[390,740]]){
   await page.setViewportSize({width:w,height:h});await sleep(350);
   const r=await snapshot();detail.viewports.push({w,h,...r});if(!fits(r))throw Error('Design dialog clipped at '+w+': '+JSON.stringify(r));
   if(!await close.isVisible())throw Error('Close button unavailable at '+w);
  }
  const backup=dlg.locator('.designs-backups'),summary=backup.locator('summary');
  if(await summary.isVisible()){
   if(await backup.evaluate(n=>!n.open))await tapReachable(summary);
   await dlg.locator('#btn-backup').waitFor({state:'visible'});
   const open=await snapshot();detail.backup=open;if(!fits(open))throw Error('Backup controls clipped');
   if(captureProbe(tool))await shot(path.join(out,slug(tool)+'-designs-backup.jpg'));
   await tapReachable(summary);
  }
  // Scroll the long list while keeping the close button visible and preserve the
  // real local design. Do not delete, restore or connect a remote server.
  const body=dlg.locator('.mbody');detail.scroll=await body.evaluate(e=>{e.scrollTop=e.scrollHeight;return {position:e.scrollTop,remaining:e.scrollHeight-e.clientHeight-e.scrollTop};});
  if(detail.scroll.remaining>2)throw Error('Design list cannot scroll to its end');
  await tapReachable(close);await dlg.waitFor({state:'hidden'});
  await tapAndWait(trigger,dlg);await dlg.locator('.newcards').waitFor({state:'visible',timeout:20000});
  detail.reopened=(await snapshot()).cards===first.cards;
  if(tool==='Architecture'){
   // Practice designs live in a fresh disposable browser context. Verify the
   // "Keep" path of the confirmation, then actually open the same record.
   const before=await host.evaluate(()=>({id:window.__store?.doc?.id,mode:window.__store?.doc?.mode}));
   if(before.mode!=='arch')throw Error('Architecture design was not saved in Architect mode');
   const current=dlg.locator('.pcard.current');
   await current.waitFor({state:'visible'});
   await tapReachable(current.getByRole('button',{name:'Delete',exact:true}));
   await current.locator('.confirm-row').waitFor({state:'visible'});
   await tapReachable(current.getByRole('button',{name:'Keep',exact:true}));
   await current.locator('.acts').waitFor({state:'visible'});
   await tapReachable(current.getByRole('button',{name:'Open',exact:true}));
   await dlg.waitFor({state:'hidden'});
   await host.waitForFunction(d=>window.__store?.doc?.id===d.id&&window.__app?.mode===d.mode,before);
   detail.sameDesignOpened=true;
   await tapAndWait(trigger,dlg);await dlg.locator('.newcards').waitFor({state:'visible'});
  }
  await close.press('Escape');await dlg.waitFor({state:'hidden'});detail.closed=true;
  if(!detail.reopened)throw Error('Saved design list changed unexpectedly');
  const mode=await host.evaluate(()=>({visible:window.__app?.mode,saved:window.__store?.doc?.mode}));detail.mode=mode;if(mode.visible!==mode.saved)throw Error('The visible mode is not persisted with this project');
  return {status:'passed',...detail};
 }catch(e){try{await shot(path.join(out,slug(tool)+'-designs-failure.jpg'));}catch{}return {status:'failed',error:e.message.slice(0,1200),...detail};}
 finally{await page.setViewportSize({width:390,height:844}).catch(()=>{});}
}
async function interactionChecks(rec,tool){
 if(process.env.PW_SCROLL_PROBE==='1')rec.scrollProbe=await scrollProbe();
 if(process.env.PW_PROBE==='1'){
  rec.designsProbe=await designsProbe(tool);
  rec.fileMenuProbe=await fileMenuProbe(tool);
  rec.workshopFocusProbe=await workshopFocusProbe(tool);
  rec.referenceFocusProbe=await referenceFocusProbe(tool);
  if(tool==='3D modeling'&&process.env.PW_STUDIO_DELAY_TEST==='1'){
   const studio=(await getFrames()).find(f=>f.url().includes('/studio.html'));
   const floating=studio.locator('.install-app-hint-floating');
   try{await floating.waitFor({state:'attached',timeout:60000});rec.studioInstallProbe={status:await floating.isVisible()?'failed':'passed',attached:true};}
   catch(e){rec.studioInstallProbe={status:'failed',error:e.message.slice(0,250)};}
  }
  rec.camMobileProbe=await camMobileProbe(tool);rec.compactProbe=await compactProbe(tool);rec.strokeProbe=await sketchStrokeProbe(tool);rec.sculptProbe=await sculptStrokeProbe(tool);rec.gameProbe=await gameMobileProbe(tool);rec.floorProbe=await floorProbe(tool);rec.signProbe=await signNavigationProbe(tool);rec.probe=await probe(tool);rec.studioSelectionProbe=await studioSelectionProbe(tool);rec.studioCleanViewProbe=await studioCleanViewProbe(tool);
  if(rec.probe.status==='tapped'&&captureProbe(tool))rec.probe.screenshot=await shot(path.join(out,`${slug(tool)}-390-control.jpg`));
  if(rec.compactProbe.status==='passed'&&captureProbe(tool))rec.compactProbe.screenshot=await compactEvidence(tool);
 }
}
const records=[];try{for(const tool of selected){const rec={tool,started:new Date().toISOString(),sizes:[]};errors=[];try{console.log(`Opening ${tool}`);await reset();await openTool(tool);console.log(`Shell ready: ${tool}`);await verifyWorkspace(tool);console.log(`Workspace ready: ${tool}`);await enterWorkingView(tool);rec.fixture=await loadFixture(tool);if(process.env.PW_PROBE_FIRST==='1')await interactionChecks(rec,tool);for(const [w,h] of sizes){await page.setViewportSize({width:w,height:h});await sleep(500);const frames=await getFrames();const metrics=[];for(const f of frames){try{metrics.push({url:new URL(f.url()).pathname, ...(await measure(f))})}catch(e){metrics.push({url:f.url(),error:e.message.slice(0,150)})}}const img=path.join(out,`${slug(tool)}-${w}x${h}.jpg`);const screenshot=metricsOnly||(screenshotWidths&&!screenshotWidths.includes(w))?"metrics only":await shot(img);rec.sizes.push({w,h,frames:metrics,screenshot});console.log(`Measured ${tool} at ${w}×${h}`);}await page.setViewportSize({width:390,height:844});if(process.env.PW_PROBE_FIRST!=='1')await interactionChecks(rec,tool);rec.status='opened';}catch(e){rec.status='failed';rec.error=e.message.slice(0,700);try{rec.shell=(await page.locator('body').innerText({timeout:5000})).slice(0,500);await shot(path.join(out,`${slug(tool)}-failure.jpg`));}catch{}}rec.errors=errors;records.push(rec);await fs.writeFile(path.join(out,'report.json'),JSON.stringify(records,null,2));console.log(JSON.stringify({tool,status:rec.status,error:rec.error,views:rec.sizes.map(s=>({w:s.w,frames:s.frames.map(f=>({url:f.url,sw:f.scrollW,iw:f.width,clipped:f.clipped?.length,small:f.small?.length})),screenshot:s.screenshot})),pageErrors:errors.length}));}
}finally{await ctx?.close().catch(()=>{});await browser.close();site?.httpServer.close();}

// Route coverage is not feature coverage. Keep machine-readable diagnostics and
// optionally make unexpected route/viewport failures fail the audit command.
const findings=records.flatMap(r=>r.sizes.flatMap(s=>s.frames.flatMap(f=>[
  ...(f.error?[{tool:r.tool,width:s.w,frame:f.url,reason:f.error}]:[]),
  ...(f.camLayout?.mobile&&(f.camLayout.overlap>1||f.camLayout.canvasHeight<(s.h>500?240:100))?[{tool:r.tool,width:s.w,frame:f.url,reason:'CAM playback obstructs or compresses preview',layout:f.camLayout}]:[]),
  ...((f.studioLayout?.portrait||f.studioLayout?.landscape)&&(f.studioLayout.inspectorOverlap>1||f.studioLayout.cameraOverlap>1||f.studioLayout.canvasHeight<(f.studioLayout.portrait?180:100))?[{tool:r.tool,width:s.w,frame:f.url,reason:'Studio inspector or camera obstructs drawing',layout:f.studioLayout}]:[]),
  ...(r.tool==='Floor planner'&&f.url==='srcdoc'&&s.w<=900&&!f.canvasFootprints?.some(c=>c.id==='cv'&&c.visibleWidth>=220&&c.visibleHeight>=140)?[{tool:r.tool,width:s.w,frame:f.url,reason:'Floor Planner 2D drawing area is hidden or too small',canvasFootprints:f.canvasFootprints}]:[]),
  ...(f.scrollW>f.width+1?[{tool:r.tool,width:s.w,frame:f.url,reason:'horizontal document overflow'}]:[]),
  ...(f.clipped||[]).map(target=>({tool:r.tool,width:s.w,frame:f.url,reason:'clipped interactive target',target})),
])));
const summary={requested:selected.length,opened:records.filter(r=>r.status==='opened').length,routeFailures:records.filter(r=>r.status!=='opened').map(r=>({tool:r.tool,error:r.error})),pageErrors:records.flatMap(r=>r.errors.map(error=>({tool:r.tool,error}))),probeFailures:records.flatMap(r=>[r.probe,r.compactProbe,r.strokeProbe,r.sculptProbe,r.gameProbe,r.floorProbe,r.signProbe,r.studioInstallProbe,r.camMobileProbe,r.studioSelectionProbe,r.studioCleanViewProbe,r.workshopFocusProbe,r.referenceFocusProbe,r.fileMenuProbe,r.designsProbe].filter(p=>p?.status==='failed').map(p=>({tool:r.tool,...p}))),fixtureFailures:records.filter(r=>r.fixture&&r.fixture.status!=='loaded').map(r=>({tool:r.tool,...r.fixture})),scrollFindings:records.filter(r=>r.scrollProbe&&['not scrolled','failed'].includes(r.scrollProbe.status)).map(r=>({tool:r.tool,...r.scrollProbe})),probeUnavailable:records.filter(r=>r.probe?.status==='unavailable in initial state').map(r=>({tool:r.tool,...r.probe})),findings};
await fs.writeFile(path.join(out,'summary.json'),JSON.stringify(summary,null,2));
console.log(JSON.stringify(summary));
if(process.env.PW_AUDIT_STRICT==='1'&&(summary.routeFailures.length||summary.pageErrors.length||summary.probeFailures.length||summary.fixtureFailures.length||summary.findings.length))process.exitCode=1;
