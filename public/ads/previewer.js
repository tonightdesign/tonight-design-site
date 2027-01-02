/* tonight.design Ads Preview engine
   Shared by every /<brand>/ads/ page. A brand page loads this file,
   then calls AdsPreview({...config}). See README "Ads previews".
   A site page can mount the same engine inside one element instead: AdsPreview.embed(element, config, {controls, lang}).
   It lives in its own shadow root, never touches the page, and returns {setLang, destroy}. */
(function () {
'use strict';

/* Placeholder card, used until real frames are in */
function PH(ratio, label) {
  const [w, h] = ratio === '4:5' ? [1080, 1350] : [1080, 1920];
  const hue = (label.length * 47) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue} 18% 62%)"/><stop offset="1" stop-color="hsl(${hue} 22% 34%)"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="48%" fill="#fff" font-family="Georgia,serif" font-size="88" text-anchor="middle">${label}</text><text x="50%" y="54%" fill="#fff" opacity=".75" font-family="Helvetica,Arial,sans-serif" font-size="34" letter-spacing="8" text-anchor="middle">${ratio}  PLACEHOLDER</text></svg>`;
  return { src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), label, status: 'draft' };
}

const MARKUP = `
<aside>
  <div class="brandmark"><b id="bname"></b></div>
  <div class="tabs">
    <div class="grp"><span class="lbl">Placement</span><div class="tg" id="plSeg" role="group" aria-label="Placement">
      <button data-pl="feed">Feed <span class="r">4:5</span></button><button data-pl="stories">Stories <span class="r">9:16</span></button><button data-pl="reels">Reels <span class="r">9:16</span></button>
    </div></div>
    <div class="grp"><span class="lbl">Language</span><div class="tg" id="lgSeg" role="group" aria-label="Language"></div></div>
    <div class="grp"><label class="lbl" for="campSel">Ad set</label><select class="setsel" id="campSel" aria-label="Ad set"></select></div>
  </div>
  <div class="grp crv"><span class="lbl">Ads</span><nav class="clist" id="cList" aria-label="Creatives"></nav></div>
  <div class="credit">Ads preview · <a href="https://tonight.design" target="_blank" rel="noopener">tonight.design</a></div>
</aside>
<main>
  <div class="strip" id="strip" aria-hidden="true"></div>
  <div class="stage">
    <div class="pwrap" id="pwrap"><div class="phone"><div class="screen" id="screen">
      <div class="notch"></div>
      <div class="status" id="status"><span>9:41</span><span></span></div>
      <div id="view"></div>
    </div></div></div>
  </div>
</main>`;

/* HOST is only set by AdsPreview.embed(): {root, box, stage, controls, lang}. Without it this is the full page tool. */
function AdsPreview(CONFIG, HOST) {
const E=HOST||null, ROOT=E?E.root:document, BOX=E?E.box:document.body;
const STILL=!!E&&matchMedia('(prefers-reduced-motion: reduce)').matches;
let dead=false, ro=null;
if(!E)document.body.innerHTML = MARKUP;

const TX={en:{sp:'Sponsored',msg:'Send message',more:'… more',cmts:'View all comments',aud:'Original audio',like:'Like',cta:'Learn more'},
 es:{sp:'Publicidad',msg:'Enviar mensaje',more:'… más',cmts:'Ver todos los comentarios',aud:'Audio original',like:'Me gusta',cta:'Más información'}};
const STATUS={approved:'Approved',review:'In review',live:'Live now',draft:'Draft'};
const PL={feed:'Feed 4:5',stories:'Stories 9:16',reels:'Reels 9:16'};
const ICON={
 heart:'<path d="M12 20s-7-4.4-9.2-8.6C1.3 8.4 3.2 5 6.5 5c2 0 3.4 1.1 4.2 2.4h2.6C14.1 6.1 15.5 5 17.5 5c3.3 0 5.2 3.4 3.7 6.4C19 15.6 12 20 12 20z" transform="translate(0 -.5)"/>',
 comment:'<path d="M20.5 12a8.5 8.5 0 1 1-3.4-6.8A8.4 8.4 0 0 1 20.5 12z"/><path d="M20.5 12c0 1.6-.5 3.2-1.2 4.4L20.5 20.5l-4.2-1.1"/>',
 send:'<path d="M21.5 3.5 10.5 13M21.5 3.5l-6.8 17-3.7-7.5-7.5-3.7z"/>',
 save:'<path d="M19 21l-7-5-7 5V4h14z"/>',
 more:'<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',chev:'<path d="M9 6l6 6-6 6"/>',up:'<path d="M6 15l6-6 6 6"/>',
 cam:'<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8.5 7 10 4.5h4L15.5 7"/>',
 home:'<path d="M4 10.5 12 4l8 6.5V20h-5v-5.5H9V20H4z"/>',search:'<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
 reel:'<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M3.5 8.5h17M9 3.5l2.5 5M14.5 3.5l2.5 5"/><path d="M10.5 11.5v5l4-2.5z"/>',
 audio:'<path d="M9 18V5l10-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>'
};
const ic=(n,s='')=>`<svg class="ico" viewBox="0 0 24 24" ${s}>${ICON[n]}</svg>`;
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ADS=CONFIG.ads, LANGS=Object.keys(CONFIG.languages||{en:'EN'});
let st={ad:Object.keys(ADS)[0],pl:'feed',i:0,ui:true,lang:E&&LANGS.includes(E.lang)?E.lang:LANGS[0]};
const $=id=>ROOT.getElementById(id);
const view=$('view'),screen=$('screen');

/* theme + brand */
if(!E)document.title=CONFIG.title||((CONFIG.brand&&CONFIG.brand.name||'')+' · Ads preview');
const R=E?BOX.style:document.documentElement.style;
/* brand layer: theme tokens (camelCase keys become --kebab vars) and fonts */
for(const [k,v] of Object.entries(CONFIG.theme||{})){
  if(k==='grain'){R.setProperty('--grain',v?'url("/img/grain.png")':'none');continue}
  R.setProperty('--'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),v);
}
const F=CONFIG.fonts||{};
if(!E){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+Mono:wght@400;500;600&display=swap';document.head.appendChild(l)}
if(F.css){const l=document.createElement('link');l.rel='stylesheet';l.href=F.css;document.head.appendChild(l)}
if(F.faces){const st=document.createElement('style');st.textContent=F.faces.map(f=>`@font-face{font-family:"${f.family}";src:url("${f.src}") format("${f.format||'woff2'}");font-weight:${f.weight||400};font-style:${f.style||'normal'};font-display:swap}`).join('');document.head.appendChild(st)}
if(F.ui)R.setProperty('--ui',F.ui);
if(F.title)R.setProperty('--title',F.title);
const B=CONFIG.brand||{};
R.setProperty('--ava-bg',B.avatarBg||'#f3f1ec');R.setProperty('--ava-ink',B.avatarInk||'#26241f');
if(B.avatar)R.setProperty('--ava-img',`url("${B.avatar}")`);
const AVA=(s='')=>`<div class="ava" style="${s}">${B.avatar?'':esc(B.initials||'')}</div>`;
const BN=()=>esc(B.name||'');
if(E){}else if(B.logo)$('bname').innerHTML=`<img src="${B.logo}" alt="${esc(B.title||B.name||'')}">`;else $('bname').textContent=B.title||B.name||'';

/* build controls from CONFIG */
const camps=CONFIG.campaigns||[{id:'main',label:'Campaign'}];
for(const a of Object.values(ADS))if(!a.camp)a.camp=camps[0].id;
if(!E)$('campSel').innerHTML=camps.map(c=>`<option value="${c.id}">${esc(c.label)}</option>`).join('');

function thumbOf(a,l){const set=a.vert||a.feed||{};const fr=set[l]||set[LANGS.find(x=>set[x])]||[];return fr[0]||null}
function kindOf(a,l){const set=a.vert||a.feed||{};const fr=set[l]||set[LANGS.find(x=>set[x])]||[];if(fr.some(f=>f.video))return 'Video';return fr.length>1?'Carousel · '+fr.length:'Image'}
function buildList(){
  if(E)return;
  $('cList').innerHTML=Object.entries(ADS).map(([k,a])=>{const f=thumbOf(a,st.lang),st0=f&&f.status;
    const nm=String(a.name).replace(/^Ad\s*\d+\s*·\s*/i,'');const num=(String(a.name).match(/^Ad\s*(\d+)/i)||[])[1];
    return `<button class="cbtn" data-ad="${k}" data-camp="${a.camp}"><span class="th" style="background-image:url('${f?f.src:''}')"></span><span class="tx"><span class="nm">${num?num+'. ':''}${esc(nm)}</span><span class="mt">${kindOf(a,st.lang)}${st0?' · '+(STATUS[st0]||st0):''}</span></span></button>`}).join('');
}
buildList();
if(!E){$('lgSeg').innerHTML=LANGS.map(l=>`<button data-lg="${l}">${esc(CONFIG.languages[l])}</button>`).join('');
$('lgSeg').hidden=LANGS.length<2;}

const t=k=>(TX[st.lang]||TX.en)[k];
const a0=()=>ADS[st.ad];
const has=(a,l)=>!!((a.feed||{})[l]||(a.vert||{})[l]);
const pick=o=>o?(o[st.lang]??o[LANGS.find(l=>o[l]!=null)]):null;
/* Feed falls back to the vertical creative, cropped to 4:5 in the middle, as Meta does */
const KEY=(a,pl)=>E?(pl==='feed'?'feed':'vert'):(pl==='feed'&&a.feed?'feed':'vert');
function frames(){const a=a0(),k=KEY(a,st.pl),set=a[k]||{};return set[st.lang]||set[LANGS.find(l=>set[l])]||[]}
const cap=()=>esc(pick(a0().cap)||'');
const ctaL=()=>esc(pick(a0().cta)||t('cta'));
/* embed only: an ad marked organic is a post, so it carries no Sponsored line and no button */
const spL=()=>E&&a0().organic?'':t('sp');
const dotsHTML=(n,i)=>Array.from({length:n},(_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
const media=(f,alt='')=>E&&f.video?`<video src="${f.video}"${f.src?` poster="${f.src}"`:''} muted loop playsinline preload="none"${STILL?' controls':''} aria-label="${esc(alt)}"></video>`:f.video?`<video src="${f.video}"${f.src?` poster="${f.src}"`:''} muted loop playsinline autoplay preload="metadata" aria-label="${esc(alt)}"></video>`:`<img src="${f.src}" alt="${esc(alt)}" draggable="false">`;
const imgs=(fr,alt=true)=>fr.map(f=>`<div>${media(f,alt?(f.label||''):'')}</div>`).join('');
const framesOf=(a,pl)=>{const k=KEY(a,pl),set=a[k]||{};return set[st.lang]||set[LANGS.find(l=>set[l])]||[]};
const capOf=a=>esc(pick(a.cap)||''),ctaOf=a=>esc(pick(a.cta)||t('cta'));
/* ads in the current set that run in this placement */
const adsFor=pl=>Object.entries(ADS).filter(([k,a])=>a.camp===a0().camp&&(a.places||['feed','stories','reels']).includes(pl)&&framesOf(a,pl).length);
const isM=()=>!E&&window.innerWidth<=760;
let pendingAd=null,swipedAt=0;

let renderAbort=null,heatTimer=null;
function render(opt={}){
  if(!E)try{history.replaceState(null,'','#'+st.ad+'-'+st.pl+'-'+st.lang)}catch(e){}
  if(renderAbort)renderAbort.abort();renderAbort=new AbortController();clearTimeout(heatTimer);
  if(isM()){const l=adsFor(st.pl);if(l.length&&!l.some(x=>x[0]===st.ad)){st.ad=l[0][0];st.i=0}}
  /* an ad that doesn't run in this placement: show the first ad in the set that does, so no button is ever dead */
  {const ok=x=>(x.places||['feed','stories','reels']).includes(st.pl);if(!ok(a0())){const l=adsFor(st.pl);if(l.length){st.ad=l[0][0];st.i=0}}}
  const pls=['feed','stories','reels'];
  if(!E)try{history.replaceState(null,'','#'+st.ad+'-'+st.pl+'-'+st.lang)}catch(e){}
  const a=a0();
  if(!E)$('campSel').value=a.camp;
  ROOT.querySelectorAll('#cList .cbtn').forEach(b=>{b.hidden=b.dataset.camp!==a.camp;b.setAttribute('aria-pressed',b.dataset.ad===st.ad)});
  BOX.classList.toggle('one-ad',Object.values(ADS).filter(x=>x.camp===a.camp).length<2);
  BOX.classList.toggle('one-camp',camps.length<2);
  ROOT.querySelectorAll('#plSeg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.pl===st.pl);b.disabled=false});
  ROOT.querySelectorAll('#lgSeg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.lg===st.lang);b.disabled=false});
  screen.classList.toggle('noui',!st.ui);
  const fr=frames();
  $('status').style.color=st.pl==='feed'?'#111':'#fff';
  const M=isM(),stream=M&&st.pl!=='stories';
  if(!E)document.documentElement.classList.toggle('snapy',M&&st.pl==='reels');
  view.querySelectorAll('video').forEach(v=>{try{v.pause()}catch(e){}});
  if(stream&&st.pl==='feed'){
    /* phones: a real feed, every ad in the set as a post, each with its own swipeable carousel */
    view.innerHTML=`<div class="feed stream"><div class="top ui"><span class="w">Instagram</span><span style="display:flex;gap:16px">${ic('heart')}${ic('send')}</span></div>`+
      adsFor('feed').map(([k,a])=>{const f2=framesOf(a,'feed');return `<article class="post" data-ad="${k}">
      <div class="ph ui"><div class="who">${AVA()}<div><div class="n">${BN()}</div><div class="s" style="color:#262626">${t('sp')}</div></div></div>${ic('more')}</div>
      <div class="media"><div class="snap">${imgs(f2)}</div>${f2.length>1?`<div class="count ui">1/${f2.length}</div>`:''}</div>
      <div class="cta ui"><span>${ctaOf(a)}</span>${ic('chev','style="width:18px;height:18px"')}</div>
      <div class="acts ui">${ic('heart')}${ic('comment')}${ic('send')}${f2.length>1?`<div class="dots">${dotsHTML(f2.length,0)}</div>`:''}<span class="sv">${ic('save')}</span></div>
      <div class="cap ui"><b>${BN()}</b> ${capOf(a)} <span class="more">${t('more')}</span></div>
      <div class="meta ui">${t('cmts')}</div></article>`}).join('')+`</div>`;
    bindStream();
  } else if(stream){
    /* phones: Reels as a vertical stack you swipe up through, one reel per screen */
    view.innerHTML=adsFor('reels').map(([k,a])=>{const f2=framesOf(a,'reels');return `<section class="vert reels reel" data-ad="${k}">
      <div class="snap">${imgs(f2)}</div><div class="grad ui"></div>
      <div class="hd ui"><span>Reels</span>${ic('cam')}</div>
      ${f2.length>1?`<div class="dots rdots ui">${dotsHTML(f2.length,0)}</div>`:''}
      <div class="rcta ui"><span>${ctaOf(a)}</span>${ic('chev','style="width:18px;height:18px"')}</div>
      <div class="side ui"><div>${ic('heart')}<span>${t('like')}</span></div><div>${ic('comment')}<span>0</span></div><div>${ic('send')}</div><div>${ic('more')}</div></div>
      <div class="bot ui"><div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${t('sp')}</div></div></div>
        <div class="cap">${capOf(a)}</div><div class="aud">${ic('audio','style="width:13px;height:13px"')} ${t('aud')}</div></div>
      <div class="tabbar ui">${ic('home')}${ic('search')}${ic('reel')}${ic('send')}${AVA('width:25px;height:25px')}</div></section>`}).join('');
    bindStream();
  } else if(st.pl==='feed'){
    view.innerHTML=`<div class="feed">
      <div class="top ui"><span class="w">Instagram</span><span style="display:flex;gap:16px">${ic('heart')}${ic('send')}</span></div>
      <div class="ph ui"><div class="who">${AVA()}<div><div class="n">${BN()}</div><div class="s" style="color:#262626">${spL()}</div></div></div>${ic('more')}</div>
      <div class="media"${E&&a.ratio?` style="height:${Math.round(340/a.ratio)}px"`:''}><div class="snap" id="snap">${imgs(fr)}</div>${fr.length>1?`<div class="count ui" id="count">1/${fr.length}</div>`:''}</div>
      ${E&&a.organic?'':`<div class="cta ui" id="cta"><span>${ctaL()}</span>${ic('chev','style="width:18px;height:18px"')}</div>`}
      <div class="acts ui">${ic('heart')}${ic('comment')}${ic('send')}${fr.length>1?`<div class="dots" id="dots">${dotsHTML(fr.length,0)}</div>`:''}<span class="sv">${ic('save')}</span></div>
      ${E&&!cap()?'':`<div class="cap ui"><b>${BN()}</b> ${cap()} <span class="more">${t('more')}</span></div>`}
      <div class="meta ui">${t('cmts')}</div></div>`;
    if(E)bindTrack();else{bindSnap();heat();heatTimer=setTimeout(heat,700)}
  } else if(E){
    /* embed: every 9:16 frame of every ad sits in one native scroller, so a swipe follows the finger from start to end */
    view.innerHTML=`<div class="vert ${st.pl==='stories'?'story':'reels'}"><div class="snap tk" id="snap">${(T=flat()).map(x=>`<div>${media(x.f,x.f.label||'')}</div>`).join('')}</div><div id="chr"></div></div>`;
    chrome();bindTrack();
  } else if(st.pl==='stories'){
    view.innerHTML=`<div class="vert story">
      <div class="frame"><div class="strack" id="strack" style="transform:translateX(-${st.i*100}%)">${fr.map(f=>media(f,E?f.label||'':'')).join('')}</div></div>
      <div class="bars ui">${fr.map(()=>'<span><i></i></span>').join('')}</div>
      <div class="hd ui"><div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${spL()}</div></div></div><div style="display:flex;gap:14px">${ic('more')}${ic('x')}</div></div>
      <div class="tap l" id="tl"></div><div class="tap r" id="tr"></div>
      ${E&&a.organic?'':`<div class="ctaw ui">${ic('up','style="width:18px;height:18px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"')}<div class="pill">${ctaL()}</div></div>`}
      <div class="foot ui"><div class="reply">${t('msg')}</div>${ic('heart')}${ic('send')}</div></div>`;
    $('tl').onclick=()=>{if(Date.now()-swipedAt>400)storyStep(-1)};$('tr').onclick=()=>{if(Date.now()-swipedAt>400)storyStep(1)};paintBars();
    {const sv=view.querySelector('.story');
     let x0=0,y0=0;sv.addEventListener('touchstart',e=>{const p=e.touches[0];x0=p.clientX;y0=p.clientY},{passive:true});
     sv.addEventListener('touchend',e=>{const p=e.changedTouches[0],dx=p.clientX-x0,dy=p.clientY-y0;
       if(Math.abs(dx)>50&&Math.abs(dx)>1.5*Math.abs(dy)){swipedAt=Date.now();adStep(dx<0?1:-1,false)}},{passive:true})}
  } else {
    view.innerHTML=`<div class="vert reels">
      <div class="snap" id="snap">${imgs(fr)}</div>
      <div class="grad ui"></div>
      <div class="hd ui"><span>Reels</span>${ic('cam')}</div>
      ${fr.length>1?`<div class="dots rdots ui" id="dots">${dotsHTML(fr.length,0)}</div>`:''}
      <div class="rcta ui" id="cta"><span>${ctaL()}</span>${ic('chev','style="width:18px;height:18px"')}</div>
      <div class="side ui"><div>${ic('heart')}<span>${t('like')}</span></div><div>${ic('comment')}<span>0</span></div><div>${ic('send')}</div><div>${ic('more')}</div></div>
      <div class="bot ui"><div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${spL()}</div></div></div>
        ${E&&!cap()?'':`<div class="cap">${cap()}</div>`}<div class="aud">${ic('audio','style="width:13px;height:13px"')} ${t('aud')}</div></div>
      <div class="tabbar ui">${ic('home')}${ic('search')}${ic('reel')}${ic('send')}${AVA('width:25px;height:25px')}</div></div>`;
    bindSnap();heat();heatTimer=setTimeout(heat,700);
  }
  if(st.i&&!stream&&!E)scrollToIdx(st.i,false);
  {const on=ROOT.querySelector('#cList .cbtn[aria-pressed=true]');if(on&&BOX.classList.contains('m')){const l=$('cList');l.scrollLeft=Math.max(0,on.offsetLeft-l.offsetLeft-10)}}
  if(M&&!opt.keep){BOX.classList.remove('bar-off');window.scrollTo(0,0)}
  if(stream&&opt.scrollTo)pendingAd=opt.scrollTo;
  BOX.style.setProperty('--fill',st.pl==='feed'?(CONFIG.fillDark||'#111111'):(CONFIG.fillLight||'#efece8'));
  if(E){playOnScreen();fit();return}
  stripKey='';setTimeout(fit,0);
}
/* CTA turns from grey to a tone sampled from the current card, like Meta's live CTA */
function ctaTone(){
  try{const el=[...ROOT.querySelectorAll('#snap > div > *')][st.i];if(!el||(el.tagName==='IMG'?!el.complete:el.readyState<2))return null;
    const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(el,0,0,16,16);
    const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
    r/=n*255;g/=n*255;b/=n*255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;
    if(mx!==mn){const dd=mx-mn;s=l>.5?dd/(2-mx-mn):dd/(mx+mn);h=mx===r?(g-b)/dd+(g<b?6:0):mx===g?(b-r)/dd+2:(r-g)/dd+4;h*=60}
    return `hsl(${Math.round(h)} ${Math.round(Math.min(.5,Math.max(.22,s*1.6))*100)}% 40%)`}catch(e){return null}}
function toneOf(el){
  try{if(!el||(el.tagName==='IMG'?!el.complete:el.readyState<2))return null;
    const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(el,0,0,16,16);
    const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
    r/=n*255;g/=n*255;b/=n*255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;
    if(mx!==mn){const dd=mx-mn;s=l>.5?dd/(2-mx-mn):dd/(mx+mn);h=mx===r?(g-b)/dd+(g<b?6:0):mx===g?(b-r)/dd+2:(r-g)/dd+4;h*=60}
    return `hsl(${Math.round(h)} ${Math.round(Math.min(.5,Math.max(.22,s*1.6))*100)}% 40%)`}catch(e){return null}}
let playIO=null;
function bindStream(){
  const sig={signal:renderAbort.signal};
  view.querySelectorAll('[data-ad]').forEach(item=>{
    const sn=item.querySelector('.snap');if(!sn)return;let to;
    sn.addEventListener('scroll',()=>{clearTimeout(to);to=setTimeout(()=>{const n=sn.children.length,i=Math.round(sn.scrollLeft/sn.clientWidth);
      const c=item.querySelector('.count');if(c)c.textContent=(i+1)+'/'+n;const d=item.querySelector('.dots');if(d)d.innerHTML=dotsHTML(n,i)},60)},{passive:true});
  });
  const heatAll=()=>view.querySelectorAll('[data-ad]').forEach(item=>{const c=item.querySelector('.cta,.rcta');if(!c)return;
    const tn=toneOf(item.querySelector('.snap > div > *'));if(tn)c.style.setProperty('--cta',tn);c.classList.add('hot')});
  heatAll();heatTimer=setTimeout(heatAll,700);
  /* only the video on screen plays */
  if(playIO)playIO.disconnect();
  if(window.IntersectionObserver){playIO=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.intersectionRatio>.5){v.play&&v.play().catch(()=>{})}else v.pause()}),{threshold:[0,.5,1]});
    view.querySelectorAll('video').forEach(v=>playIO.observe(v))}
}
/* which ad is on screen while scrolling a phone stream: keep the chips in step */
function markChips(){ROOT.querySelectorAll('#cList .cbtn').forEach(b=>b.setAttribute('aria-pressed',b.dataset.ad===st.ad));
  const on=ROOT.querySelector('#cList .cbtn[aria-pressed=true]');if(on){const l=$('cList');const want=on.offsetLeft-l.offsetLeft-12;if(Math.abs(l.scrollLeft-want)>4)l.scrollTo({left:Math.max(0,want),behavior:'smooth'})}
  try{history.replaceState(null,'','#'+st.ad+'-'+st.pl+'-'+st.lang)}catch(e){}}
function trackStream(){
  if(!isM()||st.pl==='stories')return;const items=[...view.querySelectorAll('[data-ad]')];if(!items.length)return;
  const mid=window.innerHeight*.45;let cur=items[0];for(const el of items){if(el.getBoundingClientRect().top<=mid)cur=el}
  if(cur.dataset.ad!==st.ad){st.ad=cur.dataset.ad;st.i=0;markChips()}}
if(!E)window.addEventListener('scroll',trackStream,{passive:true});
function scrollToAd(k,smooth=true){const el=view.querySelector(`[data-ad="${k}"]`);if(!el)return false;
  window.scrollTo({top:Math.round(el.getBoundingClientRect().top+window.scrollY),behavior:smooth?'smooth':'auto'});return true}
/* Stories: tap moves through the cards, then on to the next or previous ad; swipe jumps between ads */
function storyStep(dir){const n=frames().length;
  if(dir>0&&st.i<n-1){st.i++;moveStory();return}
  if(dir<0&&st.i>0){st.i--;moveStory();return}
  adStep(dir,dir<0)}
function adStep(dir,toEnd){const list=adsFor(st.pl).map(x=>x[0]);if(!list.length)return;
  let j=list.indexOf(st.ad);j=(j+dir+list.length)%list.length;
  if(list[j]===st.ad&&frames().length<2)return;
  st.ad=list[j];const n=framesOf(ADS[st.ad],st.pl).length;st.i=toEnd?Math.max(0,n-1):0;render({keep:true,dir})}
function moveStory(){$('strack').style.transform=`translateX(-${st.i*100}%)`;paintBars();layoutStrip()}
function heat(){const c=$('cta');if(!c)return;const tn=ctaTone();if(tn)c.style.setProperty('--cta',tn);c.classList.add('hot')}
function bindSnap(){
  const s=$('snap');if(!s)return;let to;const sig={signal:renderAbort.signal};
  s.addEventListener('scroll',()=>{clearTimeout(to);to=setTimeout(()=>{const i=Math.round(s.scrollLeft/s.clientWidth);if(i!==st.i){st.i=i;syncIdx()}},60)},{passive:true});
  let down=false,x0=0,l0=0;
  s.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse')return;down=true;x0=e.clientX;l0=s.scrollLeft;s.style.scrollSnapType='none'});
  window.addEventListener('pointermove',e=>{if(down)s.scrollLeft=l0-(e.clientX-x0)},sig);
  window.addEventListener('pointerup',e=>{if(!down)return;down=false;s.style.scrollSnapType='';
    const dx=e.clientX-x0,n=frames().length;let i=st.i;if(dx<-40)i++;if(dx>40)i--;st.i=(i+n)%n;scrollToIdx(st.i);syncIdx()},sig);
}
function scrollToIdx(i,smooth=true){const s=$('snap');if(s)s.scrollTo({left:i*s.clientWidth,behavior:smooth?'smooth':'auto'})}
function syncIdx(){
  const n=frames().length;
  const c=$('count');if(c)c.textContent=(st.i+1)+'/'+n;
  const d=$('dots');if(d)d.innerHTML=dotsHTML(n,st.i);
  layoutStrip();
  const ce=$('cta');if(ce&&ce.classList.contains('hot')){const tn=ctaTone();if(tn)ce.style.setProperty('--cta',tn)}
}
function go(dir){
  const n=frames().length;if(!n)return;
  if(E){goTo((aim==null?at():aim)+dir);return}
  if(st.pl==='stories'){storyStep(dir);return}
  st.i=(st.i+dir+n)%n;
  if(st.pl==='stories'){storyStep(dir);return}
  scrollToIdx(st.i);syncIdx();
}
function paintBars(){ROOT.querySelectorAll('.story .bars i').forEach((b,k)=>{b.style.width=k<=st.i?'100%':'0'})}

if(!E){
$('campSel').onchange=e=>{const c=e.target.value;if(a0().camp===c)return;st.ad=Object.keys(ADS).find(k=>ADS[k].camp===c);st.i=0;render()};
$('cList').onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=b.dataset.ad;
  {const pl=ADS[k].places;if(pl&&!pl.includes(st.pl)){st.pl=pl[0];st.ad=k;st.i=0;render();return}}
  if(isM()&&st.pl!=='stories'&&scrollToAd(k)){st.ad=k;st.i=0;markChips();return}
  st.ad=k;st.i=0;render()};
$('lgSeg').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;st.lang=b.dataset.lg;buildList();render()};
$('plSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.pl=b.dataset.pl;st.i=0;render()};
window.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
}
function fromHash(){const m=(location.hash||'').match(/^#([\w]+)-(feed|stories|reels)-(\w+)$/);
  if(m&&ADS[m[1]]){st.ad=m[1];st.pl=m[2];if(LANGS.includes(m[3]))st.lang=m[3];st.i=0}}
if(!E)window.addEventListener('hashchange',()=>{fromHash();render()});
let vhW=0,vhMax=0,lastM=null;
function fit(){
  if(dead)return;
  if(E){fitEmbed();return}
  const vw=window.innerWidth,vh=window.innerHeight,mobile=vw<=760;
  BOX.classList.toggle('m',mobile);document.documentElement.classList.toggle('m',mobile);
  let s;
  if(lastM!==null&&lastM!==mobile){lastM=mobile;render();return}
  lastM=mobile;
  if(mobile){
    /* full width. Height = the whole phone screen (the bar slides away), never less than the content.
       Use the tallest height seen at this width so the address bar hiding doesn't make it jump. */
    if(vw!==vhW){vhW=vw;vhMax=vh}else vhMax=Math.max(vhMax,vh);
    const barh=document.querySelector('aside').offsetHeight;R.setProperty('--barh',barh+'px');
    s=vw/340;const screenU=vhMax/s;let ph;
    if(st.pl==='feed'){const f=view.querySelector('.feed');let need=0;if(f)for(const el of f.children)need=Math.max(need,el.offsetTop+el.offsetHeight);ph=Math.max(screenU,need+8);R.setProperty('--rb','106px')}
    else if(st.pl==='reels'){const rh=Math.max(screenU,604+56),n=Math.max(1,view.querySelectorAll('.reel').length);R.setProperty('--rh',rh.toFixed(1)+'px');R.setProperty('--rb',(rh-604).toFixed(1)+'px');ph=rh*n;
      /* snap points live outside the scaled screen so every browser snaps exactly one reel at a time */
      let mk=document.getElementById('snapmarks');if(!mk){mk=document.createElement('div');mk.id='snapmarks';document.querySelector('main').appendChild(mk)}
      mk.innerHTML=Array.from({length:n},(_,i)=>`<i style="top:${(barh+i*rh*s).toFixed(1)}px;height:${(rh*s).toFixed(1)}px"></i>`).join('')}
    else{ph=Math.max(screenU,604+64);R.setProperty('--rb',(ph-604).toFixed(1)+'px')}
    if(st.pl!=='reels'){const mk=document.getElementById('snapmarks');if(mk)mk.innerHTML=''}
    R.setProperty('--ph',ph.toFixed(1)+'px');
  }else{
    /* scale to the viewport height (with a margin), up or down, on any monitor */
    R.setProperty('--ph','760px');R.setProperty('--rb','106px');
    BOX.classList.remove('bar-off');
    const m=document.querySelector('main'),pad=48;
    s=Math.max(.35,Math.min((m.clientHeight-pad)/760,(m.clientWidth-pad)/340));
  }
  $('pwrap').style.setProperty('--s',s.toFixed(3));layoutStrip();
  if(pendingAd&&mobile){const k=pendingAd;pendingAd=null;requestAnimationFrame(()=>scrollToAd(k,false))}
}
/* phones: the control bar slides up as soon as you scroll down, and comes back only at the top of the page,
   so scrolling back up to see the top of a story never puts the bar over the ad */
if(!E)window.addEventListener('scroll',()=>{if(!BOX.classList.contains('m'))return;
  BOX.classList.toggle('bar-off',window.scrollY>24)},{passive:true});
/* re-fit whenever the space changes: window size, browser zoom, panel growing as fonts load */
if(window.ResizeObserver){ro=new ResizeObserver(()=>fit());if(E)ro.observe(BOX);else{ro.observe(document.querySelector('main'));ro.observe(document.querySelector('aside'))}}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
if(!E)window.addEventListener('load',fit);
/* neighbouring cards shown either side of the phone */
let stripKey='';
function mediaEl(){return st.pl==='feed'?ROOT.querySelector('.feed .media'):st.pl==='stories'?ROOT.querySelector('.story .frame'):ROOT.querySelector('.reels .snap')}
function layoutStrip(){
  if(E){layoutEmbedStrip();return}
  const strip=$('strip'),fr=frames(),el=mediaEl();
  if(!el){strip.innerHTML='';return}
  const key=st.ad+st.pl+st.lang;
  if(key!==stripKey){strip.innerHTML=fr.map(f=>media(f)).join('');stripKey=key;
    [...strip.children].forEach((im,k)=>im.addEventListener('click',()=>{if(k!==st.i)go(k-st.i)}))}
  const r=el.getBoundingClientRect();
  const s=parseFloat(getComputedStyle($('pwrap')).getPropertyValue('--s'))||1,gap=Math.round(22*s);
  [...strip.children].forEach((im,k)=>{im.style.width=r.width+'px';im.style.height=r.height+'px';im.style.top=r.top+'px';
    im.style.left=(r.left+(k-st.i)*(r.width+gap))+'px';im.style.visibility=k===st.i?'hidden':'visible'});
}
/* embed state: one phone size for every ad, the list it scrolls, where it is, and where it is heading */
const PHONE=668,tones={};let T=[],pos=0,scale=1,reach=0,aim=null,aimT=0,twR=0,twT=0;
if(E)return embed();
window.addEventListener('resize',fit);
fromHash();{const k=st.ad;render();fit();if(isM()&&st.pl!=='stories'){const first=view.querySelector('[data-ad]');if(first&&first.dataset.ad!==k){pendingAd=k;fit()}}}

/* ---- embed only: everything below runs inside HOST and nowhere else ---- */
function placements(){return ['feed','stories','reels'].filter(pl=>adsFor(pl).length)}
/* embed: T is the list the phone scrolls through. In Feed it is the cards of one ad, in Stories and Reels all the frames of all the ads */
function flat(){return st.pl==='feed'||(E&&E.solo)?frames().map((f,i)=>({k:st.ad,i,f})):adsFor(st.pl).flatMap(([k,a])=>framesOf(a,st.pl).map((f,i)=>({k,i,f})))}
function at(){return Math.max(0,T.findIndex(x=>x.k===st.ad&&x.i===st.i))}
function goTo(k,smooth=true){const s=$('snap');if(!s)return;k=Math.max(0,Math.min(T.length-1,k));aim=k;clearTimeout(aimT);aimT=setTimeout(()=>aim=null,600);if(smooth&&Math.abs(k-at())<3)glide(s,k*340);else{stopTw();s.style.scrollSnapType='';s.scrollTo({left:k*340,behavior:'auto'})}}
/* moves the cards itself instead of the browser's smooth scroll, so they always arrive on a card */
function stopTw(){cancelAnimationFrame(twR);clearTimeout(twT)}
function glide(s,x){stopTw();const a=s.scrollLeft,t0=performance.now();s.style.scrollSnapType='none';const end=()=>{stopTw();s.scrollLeft=x;s.style.scrollSnapType=''};
  if(STILL||Math.abs(a-x)<1)return end();
  const f=n=>{const p=Math.max(0,Math.min(1,(n-t0)/360));s.scrollLeft=a+(x-a)*(1-Math.pow(1-p,3));if(p<1)twR=requestAnimationFrame(f);else end()};twR=requestAnimationFrame(f);twT=setTimeout(end,600)}
function setAd(k){const a=ADS[k],pl=st.pl;if(!framesOf(a,pl).length||!(a.places||[pl]).includes(pl))st.pl=placements().find(p=>adsFor(p).some(x=>x[0]===k));
  if(st.pl===pl&&pl!=='feed'&&!(E&&E.solo)){goTo(T.findIndex(x=>x.k===k));return}
  st.ad=k;st.i=0;render()}
/* what sits over a story or reel: header, progress, button, caption. Redrawn only when the frame changes */
function chrome(){const c=$('chr');if(!c)return;const a=a0(),n=framesOf(a,st.pl).length,who=`<div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${spL()}</div></div></div>`;
  c.innerHTML=st.pl==='stories'?`<div class="bars ui">${'<span><i></i></span>'.repeat(n)}</div><div class="hd ui">${who}<div style="display:flex;gap:14px">${ic('more')}${ic('x')}</div></div>
    ${a.organic?'':`<div class="ctaw ui">${ic('up','style="width:18px;height:18px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"')}<div class="pill">${ctaL()}</div></div>`}<div class="foot ui"><div class="reply">${t('msg')}</div>${ic('heart')}${ic('send')}</div>`
  :`<div class="grad ui"></div><div class="hd ui"><span>Reels</span>${ic('cam')}</div>${n>1?`<div class="dots rdots ui">${dotsHTML(n,st.i)}</div>`:''}<div class="rcta ui" id="cta"><span>${ctaL()}</span>${ic('chev','style="width:18px;height:18px"')}</div>
    <div class="side ui"><div>${ic('heart')}<span>${t('like')}</span></div><div>${ic('comment')}<span>0</span></div><div>${ic('send')}</div><div>${ic('more')}</div></div>
    <div class="bot ui">${who}${cap()?`<div class="cap">${cap()}</div>`:''}<div class="aud">${ic('audio','style="width:13px;height:13px"')} ${t('aud')}</div></div><div class="tabbar ui">${ic('home')}${ic('search')}${ic('reel')}${ic('send')}${AVA('width:25px;height:25px')}</div>`;
  paintBars();warm()}
/* the button colour is read from the picture once per picture, and only after the swipe has settled */
function warm(){clearTimeout(heatTimer);heatTimer=setTimeout(()=>{const c=$('cta'),x=T[at()];if(!c||!x)return;const k=x.f.src;if(!tones[k])tones[k]=toneOf(ROOT.querySelectorAll('#snap > div > *')[at()]);if(tones[k])c.style.setProperty('--cta',tones[k]);c.classList.add('hot')},260)}
function bindTrack(){T=flat();aim=null;const s=$('snap'),sig={signal:renderAbort.signal};let raf=0,down=null;
  s.scrollLeft=at()*340;pos=at();
  const step=()=>{raf=0;const p=s.scrollLeft/340;if(!isFinite(p))return;pos=p;slide();
    const n=Math.max(0,Math.min(T.length-1,Math.round(p)));if(n===at())return;const x=T[n];st.ad=x.k;st.i=x.i;
    if(st.pl==='feed'){const c=$('count');if(c)c.textContent=(n+1)+'/'+T.length;const d=$('dots');if(d)d.innerHTML=dotsHTML(T.length,n);warm()}else chrome();
    paintControls()};
  s.addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(step)},{passive:true,signal:sig.signal});
  /* a mouse can drag the cards too; a click on either half of a story steps through them */
  /* the cards answer a swipe anywhere on the stage, not only on the picture. Past either end it is handed to the page as 'adedge' */
  BOX.addEventListener('pointerdown',e=>{aim=null;if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0))return;stopTw();down={x:e.clientX,l:s.scrollLeft,m:0}},sig);
  /* the page takes the swipe over: put the card back and let go */
  ROOT.host.addEventListener('adhold',()=>{if(!down)return;down=null;glide(s,340*at())},sig);
  window.addEventListener('pointercancel',()=>{if(down){down=null;glide(s,340*at())}},sig);
  window.addEventListener('pointermove',e=>{if(!down)return;const d=(e.clientX-down.x)/scale;if(Math.abs(d)>4){down.m=1;s.style.scrollSnapType='none';s.scrollLeft=down.l-d}},sig);
  window.addEventListener('pointerup',e=>{if(!down)return;const d=down,x=(e.clientX-d.x)/scale;down=null;if(!d.m){const n=Math.round(s.scrollLeft/340);if(Math.abs(s.scrollLeft-n*340)>1)glide(s,n*340);return}s.dataset.drag=1;setTimeout(()=>delete s.dataset.drag,0);
    const from=Math.round(d.l/340);if(e.pointerType!=='mouse'&&(x<-40&&from===T.length-1||x>40&&from===0)){s.style.scrollSnapType='';ROOT.host.dispatchEvent(new CustomEvent('adedge',{detail:x<0?1:-1}));return}
    glide(s,340*Math.max(0,Math.min(T.length-1,from+(x<-40?1:x>40?-1:0))))},sig);
  s.addEventListener('click',e=>{if(s.dataset.drag||st.pl==='feed')return;const r=s.getBoundingClientRect();goTo(at()+(e.clientX-r.left<r.width/2?-1:1))},sig);
  warm()}
function fitEmbed(){
  const w=BOX.clientWidth,h=BOX.clientHeight;if(!w||!h)return;const full=ROOT.host.hasAttribute('data-full'),m=full?0:32;
  R.setProperty('--ph',PHONE+'px');scale=Math.max(.3,Math.min((h-m)/PHONE,(w-m)/340,full?3:1.5));
  $('pwrap').style.setProperty('--s',scale.toFixed(4));layoutStrip()}
function layoutEmbedStrip(){
  const strip=$('strip'),el=st.pl==='feed'?ROOT.querySelector('.feed .media'):$('snap');if(!el)return;
  const key=(st.pl==='feed'?st.ad:'')+st.pl+st.lang;
  if(key!==stripKey){stripKey=key;strip.innerHTML=T.map(x=>`<img src="${x.f.src}" alt="" draggable="false" decoding="async">`).join('');
    [...strip.children].forEach((im,k)=>im.addEventListener('click',()=>goTo(k)))}
  const pw=$('pwrap'),s=scale;let x=0,y=0;for(let n=el;n&&n!==pw;n=n.offsetParent){x+=n.offsetLeft;y+=n.offsetTop}
  const w=el.offsetWidth*s,h=el.offsetHeight*s,l=pw.offsetLeft+x*s,t0=pw.offsetTop+y*s;reach=w+Math.round(26*s);
  [...strip.children].forEach((im,k)=>{im.style.cssText=`width:${w}px;height:${h}px;top:${t0}px;left:${l+k*reach}px`});
  slide();paintControls()}
function slide(){$('strip').style.transform=`translate3d(${-pos*reach}px,0,0)`}
/* controls are plain buttons in the page's own markup, so the page styles them */
function buildControls(){const C=E.controls;if(!C)return;const W=WORDS[st.lang]||WORDS.en,pls=placements(),ads=Object.entries(ADS);
  C.innerHTML=(pls.length>1?`<div class="adp-seg" role="group" aria-label="${W.pl}">${pls.map(p=>`<button type="button" data-pl="${p}">${p[0].toUpperCase()+p.slice(1)}</button>`).join('')}</div>`:'')+
    (ads.length>1?`<div class="adp-ads" role="group" aria-label="${W.ad}">${ads.map(([k,a])=>`<button type="button" data-ad="${k}">${esc(typeof a.name==='object'?pick(a.name):a.name||k)}</button>`).join('')}</div>`:'')+
    `<div class="adp-nav"><button type="button" data-d="-1" aria-label="${W.p}">&#8592;</button><span aria-live="polite"></span><button type="button" data-d="1" aria-label="${W.n}">&#8594;</button></div>`}
function paintControls(){const C=E.controls;if(!C)return;const i=at(),n0=T.length;
  C.querySelectorAll('[data-pl]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.pl===st.pl));
  C.querySelectorAll('[data-ad]').forEach(b=>{const on=b.dataset.ad===st.ad,was=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',on);
    if(on&&!was){const l=b.parentNode;if(l.scrollWidth>l.clientWidth)l.scrollTo({left:b.offsetLeft-l.offsetLeft-20,behavior:STILL?'auto':'smooth'})}});
  const n=C.querySelector('.adp-nav');if(n){n.hidden=n0<2;n.querySelector('[data-d="-1"]').disabled=i===0;n.querySelector('[data-d="1"]').disabled=i===n0-1;const tx=(i+1)+' / '+n0,c=n.querySelector('span');if(c.textContent!==tx)c.textContent=tx}}
function playOnScreen(){if(playIO)playIO.disconnect();playIO=null;if(STILL||!window.IntersectionObserver)return;
  playIO=new IntersectionObserver(es=>es.forEach(e=>{if(e.intersectionRatio>.5){const p=e.target.play();if(p)p.catch(()=>{})}else e.target.pause()}),{threshold:[0,.5,1]});
  view.querySelectorAll('video').forEach(v=>{v.muted=true;playIO.observe(v)})}
function embed(){
  const off=new AbortController(),sig={signal:off.signal};
  if(a0().places&&!a0().places.includes(st.pl))st.pl=a0().places[0];
  if(!placements().includes(st.pl))st.pl=placements()[0];
  const first={ad:st.ad,pl:st.pl};
  buildControls();render();
  if(E.controls)E.controls.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
    if(b.dataset.d)go(+b.dataset.d);else if(b.dataset.pl){st.pl=b.dataset.pl;st.i=0;render()}else if(b.dataset.ad)setAd(b.dataset.ad)},sig);
  E.stage.addEventListener('keydown',e=>{if(e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;e.preventDefault();e.stopPropagation();go(e.key==='ArrowRight'?1:-1)},sig);
  return {full(on){const k=at(),h=ROOT.host;h.toggleAttribute('data-full',on);fit();const back=()=>{const s=$('snap');if(s&&!dead)s.scrollTo({left:k*340,behavior:'instant'})};back();requestAnimationFrame(back)},
    /* back to the first card, for a page that wants every visit to start at the beginning */
    can(d){const k=at()+d;return k>=0&&k<T.length},
    reset(){if(dead||(st.ad===first.ad&&st.pl===first.pl&&!st.i&&!at()))return;st.ad=first.ad;st.pl=first.pl;st.i=0;render()},
    setLang(l){if(dead||!LANGS.includes(l)||l===st.lang)return;st.lang=l;buildControls();render()},
    destroy(){if(dead)return;dead=true;off.abort();if(renderAbort)renderAbort.abort();clearTimeout(heatTimer);if(ro)ro.disconnect();if(playIO)playIO.disconnect();
      view.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});if(E.controls)E.controls.innerHTML=''}}}
}

const WORDS={en:{p:'Previous',n:'Next',pl:'Placement',ad:'Ad'},es:{p:'Anterior',n:'Siguiente',pl:'Ubicación',ad:'Anuncio'}};
const EMBED_CSS=`:host{display:block;position:relative;overflow:hidden}
.adp{position:absolute;inset:0;overflow:hidden;--top:0px;--fb:64px;--rt:0px;--tb:56px;--rb:64px}
.adp .strip{position:absolute;overflow:visible;will-change:transform}.adp .strip img{transition:opacity .2s}.adp .strip img:hover{opacity:.75}
.adp .snap{will-change:scroll-position}.adp .snap>div{scroll-snap-stop:always}.adp .snap img,.adp .snap video{pointer-events:none}
.adp .tk{position:absolute;left:0;right:0;top:0;height:604px}.adp .tk>div{height:100%}.adp .story .tk,.adp .reels .tk{cursor:pointer}.adp .vert .ui{pointer-events:none}
.adp .feed .cap{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.adp .feed .more{display:none}
:host([data-full]) .strip{display:none}:host([data-full]) .screen{clip-path:inset(0 1px 0 0);border-radius:0!important;box-shadow:none!important}
.adp,.adp *{-webkit-user-select:none;user-select:none}.adp ::selection{background:transparent}
.adp .stage{outline:none}
.adp{touch-action:pan-y}.adp *{touch-action:pan-y pinch-zoom}
.adp .screen{border-radius:30px;box-shadow:0 0 0 9px #101112,0 0 0 10px rgba(255,255,255,.14),0 26px 50px -18px rgba(0,0,0,.45)}
.adp .stage:focus-visible .screen{box-shadow:0 0 0 9px #101112,0 0 0 13px var(--focus,#22211e)}
.adp .feed{overflow:hidden;overscroll-behavior:auto}
.adp .feed .top{padding:14px 18px 10px}
.adp .snap{overscroll-behavior-x:auto}
.adp .story .frame{border-radius:0}.adp .story .foot{padding-top:12px}.adp .tabbar{padding-top:10px}
.adp .story .bars{top:14px;left:18px;right:18px}.adp .story .hd{top:26px;left:18px;right:18px}.adp .reels .hd{top:18px}
@media (prefers-reduced-motion:reduce){.adp .strip img,.adp .strack{transition:none!important}}`;
const EMBED_MARKUP=`<div class="adp"><div class="strip" id="strip" aria-hidden="true"></div>
  <div class="stage" tabindex="0" role="group" aria-roledescription="carousel"><div class="pwrap" id="pwrap"><div class="phone"><div class="screen" id="screen"><div class="status" id="status"></div><div id="view"></div></div></div></div></div></div>`;
AdsPreview.embed=function(el,config,opt={}){
  const root=el.shadowRoot||el.attachShadow({mode:'open'});let api=null,dead=false,lang=opt.lang;
  const css=document.createElement('link');css.rel='stylesheet';css.href=opt.css||'/ads/previewer.css?v=20';
  const own=document.createElement('style');own.textContent=EMBED_CSS;
  const wrap=document.createElement('div');wrap.style.visibility='hidden';wrap.innerHTML=EMBED_MARKUP;
  const box=wrap.firstElementChild,stage=box.querySelector('.stage');stage.setAttribute('aria-label',opt.label||(config.brand&&config.brand.name)||'');
  css.onload=css.onerror=()=>{if(dead||api)return;wrap.style.opacity='0';wrap.style.visibility='';api=AdsPreview(config,{root,box,stage,controls:opt.controls,lang,solo:opt.solo});wrap.style.transition='opacity .5s ease';requestAnimationFrame(()=>requestAnimationFrame(()=>{wrap.style.opacity='1'}))};
  root.replaceChildren(css,own,wrap);
  return {setLang(l){lang=l;if(api)api.setLang(l)},reset(){if(api)api.reset()},_can(d){return !!api&&api.can(d)},drop(){el.dispatchEvent(new CustomEvent('adhold'))},full(on){if(api)api.full(on);else el.toggleAttribute('data-full',on)},destroy(){dead=true;if(api)api.destroy();root.replaceChildren()}};
};

window.PH = PH;
window.AdsPreview = AdsPreview;
})();
