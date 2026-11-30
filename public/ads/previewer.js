/* tonight.design Ads Preview engine
   Shared by every /<brand>/ads/ page. A brand page loads this file,
   then calls AdsPreview({...config}). See README "Ads previews". */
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

function AdsPreview(CONFIG) {
document.body.innerHTML = MARKUP;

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
let st={ad:Object.keys(ADS)[0],pl:'feed',i:0,ui:true,lang:LANGS[0]};
const $=id=>document.getElementById(id);
const view=$('view'),screen=$('screen');

/* theme + brand */
document.title=CONFIG.title||((CONFIG.brand&&CONFIG.brand.name||'')+' · Ads preview');
const R=document.documentElement.style;
/* brand layer: theme tokens (camelCase keys become --kebab vars) and fonts */
for(const [k,v] of Object.entries(CONFIG.theme||{})){
  if(k==='grain'){R.setProperty('--grain',v?'url("/img/grain.png")':'none');continue}
  R.setProperty('--'+k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),v);
}
const F=CONFIG.fonts||{};
{const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Noto+Sans+Mono:wght@400;500;600&display=swap';document.head.appendChild(l)}
if(F.css){const l=document.createElement('link');l.rel='stylesheet';l.href=F.css;document.head.appendChild(l)}
if(F.faces){const st=document.createElement('style');st.textContent=F.faces.map(f=>`@font-face{font-family:"${f.family}";src:url("${f.src}") format("${f.format||'woff2'}");font-weight:${f.weight||400};font-style:${f.style||'normal'};font-display:swap}`).join('');document.head.appendChild(st)}
if(F.ui)R.setProperty('--ui',F.ui);
if(F.title)R.setProperty('--title',F.title);
const B=CONFIG.brand||{};
R.setProperty('--ava-bg',B.avatarBg||'#f3f1ec');R.setProperty('--ava-ink',B.avatarInk||'#26241f');
if(B.avatar)R.setProperty('--ava-img',`url("${B.avatar}")`);
const AVA=(s='')=>`<div class="ava" style="${s}">${B.avatar?'':esc(B.initials||'')}</div>`;
const BN=()=>esc(B.name||'');
if(B.logo)$('bname').innerHTML=`<img src="${B.logo}" alt="${esc(B.title||B.name||'')}">`;else $('bname').textContent=B.title||B.name||'';

/* build controls from CONFIG */
const camps=CONFIG.campaigns||[{id:'main',label:'Campaign'}];
for(const a of Object.values(ADS))if(!a.camp)a.camp=camps[0].id;
$('campSel').innerHTML=camps.map(c=>`<option value="${c.id}">${esc(c.label)}</option>`).join('');

function thumbOf(a,l){const set=a.vert||a.feed||{};const fr=set[l]||set[LANGS.find(x=>set[x])]||[];return fr[0]||null}
function kindOf(a,l){const set=a.vert||a.feed||{};const fr=set[l]||set[LANGS.find(x=>set[x])]||[];if(fr.some(f=>f.video))return 'Video';return fr.length>1?'Carousel · '+fr.length:'Image'}
function buildList(){
  $('cList').innerHTML=Object.entries(ADS).map(([k,a])=>{const f=thumbOf(a,st.lang),st0=f&&f.status;
    const nm=String(a.name).replace(/^Ad\s*\d+\s*·\s*/i,'');const num=(String(a.name).match(/^Ad\s*(\d+)/i)||[])[1];
    return `<button class="cbtn" data-ad="${k}" data-camp="${a.camp}"><span class="th" style="background-image:url('${f?f.src:''}')"></span><span class="tx"><span class="nm">${num?num+'. ':''}${esc(nm)}</span><span class="mt">${kindOf(a,st.lang)}${st0?' · '+(STATUS[st0]||st0):''}</span></span></button>`}).join('');
}
buildList();
$('lgSeg').innerHTML=LANGS.map(l=>`<button data-lg="${l}">${esc(CONFIG.languages[l])}</button>`).join('');
$('lgSeg').hidden=LANGS.length<2;

const t=k=>(TX[st.lang]||TX.en)[k];
const a0=()=>ADS[st.ad];
const has=(a,l)=>!!((a.feed||{})[l]||(a.vert||{})[l]);
const pick=o=>o?(o[st.lang]??o[LANGS.find(l=>o[l]!=null)]):null;
/* Feed falls back to the vertical creative, cropped to 4:5 in the middle, as Meta does */
function frames(){const a=a0(),k=st.pl==='feed'&&a.feed?'feed':'vert',set=a[k]||{};return set[st.lang]||set[LANGS.find(l=>set[l])]||[]}
const cap=()=>esc(pick(a0().cap)||'');
const ctaL=()=>esc(pick(a0().cta)||t('cta'));
const dotsHTML=(n,i)=>Array.from({length:n},(_,k)=>`<i class="${k===i?'on':''}"></i>`).join('');
const media=(f,alt='')=>f.video?`<video src="${f.video}"${f.src?` poster="${f.src}"`:''} muted loop playsinline autoplay preload="metadata" aria-label="${esc(alt)}"></video>`:`<img src="${f.src}" alt="${esc(alt)}" draggable="false">`;
const imgs=(fr,alt=true)=>fr.map(f=>`<div>${media(f,alt?(f.label||''):'')}</div>`).join('');

let renderAbort=null,heatTimer=null;
function render(){
  try{history.replaceState(null,'','#'+st.ad+'-'+st.pl+'-'+st.lang)}catch(e){}
  if(renderAbort)renderAbort.abort();renderAbort=new AbortController();clearTimeout(heatTimer);
  const a=a0();
  const pls=a.places||['feed','stories','reels'];if(!pls.includes(st.pl)){st.pl=pls[0];try{history.replaceState(null,'','#'+st.ad+'-'+st.pl+'-'+st.lang)}catch(e){}}
  if(!has(a,st.lang))st.lang=LANGS.find(l=>has(a,l))||st.lang;
  $('campSel').value=a.camp;
  document.querySelectorAll('#cList .cbtn').forEach(b=>{b.hidden=b.dataset.camp!==a.camp;b.setAttribute('aria-pressed',b.dataset.ad===st.ad)});
  document.body.classList.toggle('one-ad',Object.values(ADS).filter(x=>x.camp===a.camp).length<2);
  document.body.classList.toggle('one-camp',camps.length<2);
  document.querySelectorAll('#plSeg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.pl===st.pl);b.disabled=!pls.includes(b.dataset.pl)});
  document.querySelectorAll('#lgSeg button').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.lg===st.lang);b.disabled=!has(a,b.dataset.lg)});
  screen.classList.toggle('noui',!st.ui);
  const fr=frames();
  $('status').style.color=st.pl==='feed'?'#111':'#fff';
  if(st.pl==='feed'){
    view.innerHTML=`<div class="feed">
      <div class="top ui"><span class="w">Instagram</span><span style="display:flex;gap:16px">${ic('heart')}${ic('send')}</span></div>
      <div class="ph ui"><div class="who">${AVA()}<div><div class="n">${BN()}</div><div class="s" style="color:#262626">${t('sp')}</div></div></div>${ic('more')}</div>
      <div class="media"><div class="snap" id="snap">${imgs(fr)}</div>${fr.length>1?`<div class="count ui" id="count">1/${fr.length}</div>`:''}</div>
      <div class="cta ui" id="cta"><span>${ctaL()}</span>${ic('chev','style="width:18px;height:18px"')}</div>
      <div class="acts ui">${ic('heart')}${ic('comment')}${ic('send')}${fr.length>1?`<div class="dots" id="dots">${dotsHTML(fr.length,0)}</div>`:''}<span class="sv">${ic('save')}</span></div>
      <div class="cap ui"><b>${BN()}</b> ${cap()} <span class="more">${t('more')}</span></div>
      <div class="meta ui">${t('cmts')}</div></div>`;
    bindSnap();heatTimer=setTimeout(heat,2500);
  } else if(st.pl==='stories'){
    view.innerHTML=`<div class="vert story">
      <div class="frame"><div class="strack" id="strack" style="transform:translateX(-${st.i*100}%)">${fr.map(f=>media(f)).join('')}</div></div>
      <div class="bars ui">${fr.map(()=>'<span><i></i></span>').join('')}</div>
      <div class="hd ui"><div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${t('sp')}</div></div></div><div style="display:flex;gap:14px">${ic('more')}${ic('x')}</div></div>
      <div class="tap l" id="tl"></div><div class="tap r" id="tr"></div>
      <div class="ctaw ui">${ic('up','style="width:18px;height:18px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.4))"')}<div class="pill">${ctaL()}</div></div>
      <div class="foot ui"><div class="reply">${t('msg')}</div>${ic('heart')}${ic('send')}</div></div>`;
    $('tl').onclick=()=>go(-1);$('tr').onclick=()=>go(1);paintBars();
  } else {
    view.innerHTML=`<div class="vert reels">
      <div class="snap" id="snap">${imgs(fr)}</div>
      <div class="grad ui"></div>
      <div class="hd ui"><span>Reels</span>${ic('cam')}</div>
      ${fr.length>1?`<div class="dots rdots ui" id="dots">${dotsHTML(fr.length,0)}</div>`:''}
      <div class="rcta ui" id="cta"><span>${ctaL()}</span>${ic('chev','style="width:18px;height:18px"')}</div>
      <div class="side ui"><div>${ic('heart')}<span>${t('like')}</span></div><div>${ic('comment')}<span>0</span></div><div>${ic('send')}</div><div>${ic('more')}</div></div>
      <div class="bot ui"><div class="who">${AVA('width:30px;height:30px')}<div><div class="n">${BN()}</div><div class="s">${t('sp')}</div></div></div>
        <div class="cap">${cap()}</div><div class="aud">${ic('audio','style="width:13px;height:13px"')} ${t('aud')}</div></div>
      <div class="tabbar ui">${ic('home')}${ic('search')}${ic('reel')}${ic('send')}${AVA('width:25px;height:25px')}</div></div>`;
    bindSnap();heatTimer=setTimeout(heat,2500);
  }
  if(st.i)scrollToIdx(st.i,false);
  {const on=document.querySelector('#cList .cbtn[aria-pressed=true]');if(on&&document.body.classList.contains('m')){const l=$('cList');l.scrollLeft=Math.max(0,on.offsetLeft-l.offsetLeft-10)}}
  if(document.body.classList.contains('m')){document.body.classList.remove('bar-off');window.scrollTo(0,0)}
  document.body.style.setProperty('--fill',st.pl==='feed'?(CONFIG.fillDark||'#111111'):(CONFIG.fillLight||'#efece8'));
  stripKey='';setTimeout(fit,0);
}
/* CTA turns from grey to a tone sampled from the current card, like Meta's live CTA */
function ctaTone(){
  try{const el=[...document.querySelectorAll('#snap > div > *')][st.i];if(!el||(el.tagName==='IMG'?!el.complete:el.readyState<2))return null;
    const c=document.createElement('canvas');c.width=c.height=16;const x=c.getContext('2d');x.drawImage(el,0,0,16,16);
    const d=x.getImageData(0,0,16,16).data;let r=0,g=0,b=0,n=0;for(let i=0;i<d.length;i+=4){r+=d[i];g+=d[i+1];b+=d[i+2];n++}
    r/=n*255;g/=n*255;b/=n*255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b);let h=0,s=0;const l=(mx+mn)/2;
    if(mx!==mn){const dd=mx-mn;s=l>.5?dd/(2-mx-mn):dd/(mx+mn);h=mx===r?(g-b)/dd+(g<b?6:0):mx===g?(b-r)/dd+2:(r-g)/dd+4;h*=60}
    return `hsl(${Math.round(h)} ${Math.round(Math.min(.5,Math.max(.22,s*1.6))*100)}% 40%)`}catch(e){return null}}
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
  const n=frames().length;if(!n)return;st.i=(st.i+dir+n)%n;
  if(st.pl==='stories'){$('strack').style.transform=`translateX(-${st.i*100}%)`;paintBars();layoutStrip();return}
  scrollToIdx(st.i);syncIdx();
}
function paintBars(){document.querySelectorAll('.story .bars i').forEach((b,k)=>{b.style.width=k<=st.i?'100%':'0'})}

$('campSel').onchange=e=>{const c=e.target.value;if(a0().camp===c)return;st.ad=Object.keys(ADS).find(k=>ADS[k].camp===c);st.i=0;render()};
$('cList').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.ad=b.dataset.ad;st.i=0;render()};
$('lgSeg').onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;st.lang=b.dataset.lg;buildList();render()};
$('plSeg').onclick=e=>{const b=e.target.closest('button');if(!b)return;st.pl=b.dataset.pl;st.i=0;render()};
window.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1)});
function fromHash(){const m=(location.hash||'').match(/^#([\w]+)-(feed|stories|reels)-(\w+)$/);
  if(m&&ADS[m[1]]){st.ad=m[1];st.pl=m[2];if(LANGS.includes(m[3]))st.lang=m[3];st.i=0}}
window.addEventListener('hashchange',()=>{fromHash();render()});
let vhW=0,vhMax=0;
function fit(){
  const vw=window.innerWidth,vh=window.innerHeight,mobile=vw<=760;
  document.body.classList.toggle('m',mobile);document.documentElement.classList.toggle('m',mobile);
  let s;
  if(mobile){
    /* full width. Height = the whole phone screen (the bar slides away), but never less than the content:
       a true 9:16 frame plus the reply bar for Stories and Reels, the whole post for Feed.
       Use the tallest height seen at this width so the browser's address bar hiding doesn't make it jump. */
    if(vw!==vhW){vhW=vw;vhMax=vh}else vhMax=Math.max(vhMax,vh);
    R.setProperty('--barh',document.querySelector('aside').offsetHeight+'px');
    s=vw/340;
    let need=604+64;
    if(st.pl==='feed'){const f=view.querySelector('.feed');need=0;if(f)for(const el of f.children)need=Math.max(need,el.offsetTop+el.offsetHeight);need+=8}
    const ph=Math.max(vhMax/s,need);
    R.setProperty('--ph',ph.toFixed(1)+'px');R.setProperty('--rb',(ph-604).toFixed(1)+'px');
  }else{
    /* fit the screen into the space it actually has, never above 100%, with a margin all round */
    R.setProperty('--ph','760px');R.setProperty('--rb','106px');
    document.body.classList.remove('bar-off');
    const m=document.querySelector('main'),pad=48;
    s=Math.max(.35,Math.min(1,(m.clientHeight-pad)/760,(m.clientWidth-pad)/340));
  }
  $('pwrap').style.setProperty('--s',s.toFixed(3));layoutStrip();
}
/* phones: the control bar slides up as soon as you scroll down, and comes back only at the top of the page,
   so scrolling back up to see the top of a story never puts the bar over the ad */
window.addEventListener('scroll',()=>{if(!document.body.classList.contains('m'))return;
  document.body.classList.toggle('bar-off',window.scrollY>24)},{passive:true});
/* re-fit whenever the space changes: window size, browser zoom, panel growing as fonts load */
if(window.ResizeObserver){const ro=new ResizeObserver(()=>fit());ro.observe(document.querySelector('main'));ro.observe(document.querySelector('aside'))}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fit);
window.addEventListener('load',fit);
/* neighbouring cards shown either side of the phone */
let stripKey='';
function mediaEl(){return st.pl==='feed'?document.querySelector('.feed .media'):st.pl==='stories'?document.querySelector('.story .frame'):document.querySelector('.reels .snap')}
function layoutStrip(){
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
window.addEventListener('resize',fit);
fromHash();render();fit();
}

window.PH = PH;
window.AdsPreview = AdsPreview;
})();
