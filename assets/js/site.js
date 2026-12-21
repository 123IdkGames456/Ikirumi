const SCRIPT_URL = document.currentScript?.src || location.href;
const ROOT = new URL('../../', SCRIPT_URL);
const url = p => new URL(p, ROOT).href;
const MANIFEST = 'games/games.json';
const STORE_KEY = 'ikirumi-game-customizations-v2';
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
const DEFAULT_PALETTE = ['#6d3a91','#d6b66d','#171020'];

function readEdits(){try{return JSON.parse(localStorage.getItem(STORE_KEY)||'{}')}catch{return {}}}
function saveEdits(v){try{localStorage.setItem(STORE_KEY,JSON.stringify(v));return true}catch{return false}}
function editsFor(slug){return readEdits()[slug]||{}}
function dateValue(v){const d=new Date(v);return Number.isNaN(d.getTime())?0:d.getTime()}
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function formatDate(s){if(!s)return 'Date not set';const v=String(s).replace(/^([0-9]{1,2}),([a-z]+),([0-9]{4})$/i,'$1 $2 $3');const d=new Date(v);return Number.isNaN(d.getTime())?String(s):d.toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'})}
function getPalette(g){const p=g.palette;return Array.isArray(p)&&p.length===3?p:DEFAULT_PALETTE}
function paletteVars(g){const p=getPalette(g);return '--game-a:'+esc(p[0])+';--game-b:'+esc(p[1])+';--game-c:'+esc(p[2])}
function applyEdits(g){const e=editsFor(g.slug);return {...g,description:e.description??g.description??'',palette:e.palette||getPalette(g)}}
async function loadGames(){
 try{
  const response=await fetch(url(MANIFEST),{cache:'no-store'});if(!response.ok)throw new Error('Could not load games list ('+response.status+')');
  const manifest=await response.json();const slugs=Array.isArray(manifest.games)?manifest.games:[];
  const items=await Promise.all(slugs.map(async slug=>{try{const r=await fetch(url('games/'+encodeURIComponent(slug)+'/game.json'),{cache:'no-store'});if(!r.ok)return null;const g=await r.json();return applyEdits({...g,slug,cover:g.cover?url('games/'+slug+'/'+g.cover):''})}catch(err){console.warn('Could not load game:',slug,err);return null}}));
  return items.filter(Boolean).sort((a,b)=>dateValue(b.createdDate)-dateValue(a.createdDate));
 }catch(err){console.error(err);return []}
}
function coverMarkup(g,cls='game-cover'){return '<div class="'+cls+'">'+(g.cover?'<img loading="lazy" decoding="async" src="'+esc(g.cover)+'" alt="'+esc(g.title||'Game cover')+'">':'<span class="image-hint">NO COVER IMAGE</span>')+'</div>'}
function card(g){return '<a class="game-card" style="'+paletteVars(g)+'" href="'+url('game.html?game='+encodeURIComponent(g.slug))+'">'+coverMarkup(g)+'<div class="game-card-info"><h3>'+esc(g.title||g.slug)+'</h3><time>'+esc(formatDate(g.createdDate))+'</time></div></a>'}
function initNavigation(){const nav=document.getElementById('site-nav');if(!nav)return;fetch(url('components/navbar.html')).then(r=>r.ok?r.text():'').then(t=>{if(t){nav.innerHTML=t;const active=/games?\.html$/.test(location.pathname)?'games':'home';nav.querySelector('[data-nav="'+active+'"]')?.classList.add('active')}}).catch(console.warn)}
async function discoverSideImages(slug){
 const folders=['side-images','side images'];
 for(const folder of folders){
  try{
   const api='https://api.github.com/repos/123IdkGames456/Ikirumi/contents/games/'+encodeURIComponent(slug)+'/'+encodeURIComponent(folder);
   const r=await fetch(api,{headers:{Accept:'application/vnd.github+json'}});
   if(!r.ok)continue;const files=await r.json();
   if(!Array.isArray(files))continue;
   const images=files.filter(f=>f.type==='file'&&IMAGE_EXT.test(f.name||'')).sort((a,b)=>a.name.localeCompare(b.name)).map(f=>f.download_url).filter(Boolean);
   if(images.length)return images;
  }catch(err){console.warn('Side image folder lookup failed:',err)}
 }
 return [];
}
function showImage(src,alt){const lb=document.getElementById('image-lightbox');if(!lb)return;lb.querySelector('img').src=src;lb.querySelector('img').alt=alt||'Game image';lb.classList.add('open');lb.setAttribute('aria-hidden','false')}
function closeImage(){const lb=document.getElementById('image-lightbox');if(lb){lb.classList.remove('open');lb.setAttribute('aria-hidden','true')}}
function renderDetail(root,g){
 document.title='Ikirumi — '+g.title;root.style.setProperty('--game-a',getPalette(g)[0]);root.style.setProperty('--game-b',getPalette(g)[1]);root.style.setProperty('--game-c',getPalette(g)[2]);root.classList.add('game-themed');
 root.innerHTML='<a class="back-link" href="games.html">← All games</a><section class="detail-top"><div class="detail-copy"><p class="eyebrow">GAME DETAILS</p><h1 class="page-title">'+esc(g.title)+'</h1><p class="detail-date">Created '+esc(formatDate(g.createdDate))+'</p><p class="detail-description">'+esc(g.description||'')+'</p></div>'+coverMarkup(g,'detail-cover')+'</section><section class="detail-panel" '+(g.description?'':'hidden')+'><h2>About this game</h2><p>'+esc(g.description)+'</p></section><section class="side-images-section" id="side-images-section" hidden><div class="section-heading"><h2>Game screenshots</h2><span class="muted" id="side-image-count"></span></div><div class="side-image-strip" id="side-image-strip"></div></section><section class="game-editor"><button class="editor-toggle" type="button" aria-expanded="false">Edit description & colours <span>＋</span></button><div class="editor-content" hidden><p class="muted">Description and colour changes are saved in this browser. The public description can also be set in <code>games/'+esc(g.slug)+'/game.json</code> using a "description" field.</p><label>Description<textarea id="edit-description" rows="5">'+esc(g.description)+'</textarea></label><h3>Game colours</h3><div class="color-editors">'+getPalette(g).map((c,i)=>'<label>Colour '+(i+1)+'<input type="color" id="edit-color-'+i+'" value="'+esc(c)+'"></label>').join('')+'</div><div class="editor-actions"><button type="button" class="save-game" id="save-game">Save changes</button><button type="button" class="reset-game" id="reset-game">Reset local edits</button></div><p class="editor-status" id="editor-status" role="status"></p></div></section><div class="image-lightbox" id="image-lightbox" aria-hidden="true"><button type="button" class="lightbox-close" aria-label="Close image">×</button><img alt=""></div>';
 const editor=root.querySelector('.editor-content');
 root.querySelector('.editor-toggle').addEventListener('click',e=>{const opening=editor.hidden;editor.hidden=!opening;e.currentTarget.setAttribute('aria-expanded',String(opening));e.currentTarget.querySelector('span').textContent=opening?'−':'＋'});
 root.querySelector('#save-game').addEventListener('click',()=>{const data=readEdits(),palette=[0,1,2].map(i=>root.querySelector('#edit-color-'+i).value),description=root.querySelector('#edit-description').value;data[g.slug]={...(data[g.slug]||{}),description,palette};const status=root.querySelector('#editor-status');if(!saveEdits(data)){status.textContent='Could not save: browser storage is unavailable.';return}g.description=description;g.palette=palette;root.style.setProperty('--game-a',palette[0]);root.style.setProperty('--game-b',palette[1]);root.style.setProperty('--game-c',palette[2]);root.querySelector('.detail-description').textContent=description;const panel=root.querySelector('.detail-panel');panel.hidden=!description;panel.querySelector('p').textContent=description;status.textContent='Saved on this device.'});
 root.querySelector('#reset-game').addEventListener('click',()=>{const data=readEdits();delete data[g.slug];saveEdits(data);location.reload()});
 const lb=root.querySelector('.image-lightbox');lb.addEventListener('click',e=>{if(e.target===lb||e.target.closest('.lightbox-close'))closeImage()});document.addEventListener('keydown',e=>{if(e.key==='Escape')closeImage()});
 discoverSideImages(g.slug).then(images=>{if(!images.length)return;const section=root.querySelector('#side-images-section'),strip=root.querySelector('#side-image-strip');strip.innerHTML=images.map((src,i)=>'<button class="side-image-thumb" type="button" data-index="'+i+'" aria-label="Open screenshot '+(i+1)+'"><img src="'+esc(src)+'" loading="lazy" alt="'+esc(g.title)+' screenshot '+(i+1)+'"></button>').join('');section.hidden=false;root.querySelector('#side-image-count').textContent=images.length+' images';strip.addEventListener('click',e=>{const b=e.target.closest('[data-index]');if(b)showImage(images[Number(b.dataset.index)],g.title+' screenshot')})});
}
async function init(){
 initNavigation();
 const hero=document.getElementById('hero-art');if(hero&&window.IKIRUMI_SETTINGS?.heroImage){hero.style.backgroundImage='url("'+url(window.IKIRUMI_SETTINGS.heroImage)+'")';hero.querySelector('.image-hint')?.remove()}
 const banner=document.getElementById('business-banner');if(banner&&window.IKIRUMI_SETTINGS?.apiBanner){banner.style.backgroundImage='url("'+url(window.IKIRUMI_SETTINGS.apiBanner)+'")';banner.querySelector('.image-hint')?.remove()}
 const games=await loadGames();
 const all=document.getElementById('all-games');if(all){const search=document.getElementById('game-search'),sort=document.getElementById('game-sort'),filters=document.getElementById('game-filters');let filter='all';const render=()=>{let list=[...games],term=(search?.value||'').trim().toLowerCase();if(term)list=list.filter(g=>(g.title||g.slug).toLowerCase().includes(term));if(filter==='recent')list=list.filter(g=>dateValue(g.createdDate)>Date.now()-31536000000);if(sort?.value==='oldest')list.sort((a,b)=>dateValue(a.createdDate)-dateValue(b.createdDate));else if(sort?.value==='az')list.sort((a,b)=>(a.title||a.slug).localeCompare(b.title||b.slug));else list.sort((a,b)=>dateValue(b.createdDate)-dateValue(a.createdDate));all.innerHTML=list.length?list.map(card).join(''):'<p class="empty-state">No games found. Check games/games.json.</p>'};search?.addEventListener('input',render);sort?.addEventListener('change',render);filters?.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;filters.querySelectorAll('.filter-tab').forEach(x=>x.classList.toggle('active',x===b));render()});render()}
 const featured=document.getElementById('featured-games');if(featured){featured.innerHTML=games.length?games.slice(0,3).map(card).join(''):'<p class="muted">No games added yet.</p>'}
 const detail=document.getElementById('game-detail');if(detail){const slug=new URLSearchParams(location.search).get('game'),g=games.find(x=>x.slug===slug);if(!g){detail.innerHTML='<a class="back-link" href="games.html">← All games</a><h1 class="page-title">Game not found</h1><p class="muted">Check the game slug in the URL and games/games.json.</p>';return}renderDetail(detail,g)}
}
window.addEventListener('DOMContentLoaded',()=>init().catch(err=>{console.error(err);const d=document.getElementById('game-detail');if(d)d.innerHTML='<h1 class="page-title">Could not load this game</h1><p class="muted">Please refresh the page and check the games folder.</p>'}));
