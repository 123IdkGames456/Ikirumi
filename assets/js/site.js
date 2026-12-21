const ROOT = new URL('../../', document.currentScript.src);
const url = (path) => new URL(path, ROOT).href;
const MANIFEST = 'games/games.json';

async function loadGames(){
  try {
    const r = await fetch(url(MANIFEST));
    if (!r.ok) return [];
    const data = await r.json();
    const entries = Array.isArray(data.games) ? data.games : [];
    const games = await Promise.all(entries.map(async slug => {
      try {
        const res = await fetch(url('games/' + slug + '/game.json'));
        if (!res.ok) return null;
        const g = await res.json();
        return {...g, slug, cover: g.cover ? url('games/' + slug + '/' + g.cover) : ''};
      } catch { return null; }
    }));
    return games.filter(Boolean).sort((a,b) => dateValue(b.createdDate) - dateValue(a.createdDate));
  } catch { return []; }
}
function dateValue(value){const d=new Date(value);return Number.isNaN(d.getTime())?0:d.getTime();}
function coverMarkup(g, className='game-cover') {
  return '<div class="' + className + '">' +
    (g.cover ? '<img loading="lazy" decoding="async" src="' + escapeHtml(g.cover) + '" alt="' + escapeHtml(g.title || 'Game cover') + '">' : '<span class="image-hint">NO COVER IMAGE</span>') +
    '</div>';
}
function card(g) {
  return '<a class="game-card" href="' + url('game.html?game=' + encodeURIComponent(g.slug)) + '">' +
    coverMarkup(g) +
    '<div class="game-card-info"><h3>' + escapeHtml(g.title || g.slug) + '</h3><time>' + escapeHtml(formatDate(g.createdDate)) + '</time></div></a>';
}
function escapeHtml(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
function formatDate(s) {
  if (!s) return 'Date not set';
  const normalized = String(s).replace(/^([0-9]{1,2}),([a-z]+),([0-9]{4})$/i,'$1 $2 $3');
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? String(s) : d.toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
}
async function init() {
  const nav = document.getElementById('site-nav');
  if (nav) {
    try {
      const r = await fetch(url('components/navbar.html'));
      if (r.ok) {
        nav.innerHTML = await r.text();
        const active = location.pathname.endsWith('games.html') ? 'games' : location.pathname.endsWith('game.html') ? 'games' : 'home';
        nav.querySelector('[data-nav="' + active + '"]')?.classList.add('active');
      }
    } catch {}
  }
  const hero = document.getElementById('hero-art');
  if (hero && window.IKIRUMI_SETTINGS?.heroImage) {
    hero.style.backgroundImage = 'url("' + url(window.IKIRUMI_SETTINGS.heroImage) + '")';
    hero.querySelector('.image-hint')?.remove();
  }
  const banner = document.getElementById('business-banner');
  if (banner && window.IKIRUMI_SETTINGS?.apiBanner) {
    banner.style.backgroundImage = 'url("' + url(window.IKIRUMI_SETTINGS.apiBanner) + '")';
    banner.querySelector('.image-hint')?.remove();
  }
  const games = await loadGames();
  const all = document.getElementById('all-games');
  if (all) {
    const search = document.getElementById('game-search');
    const sort = document.getElementById('game-sort');
    const filters = document.getElementById('game-filters');
    let filter = 'all';
    const renderAll = () => {
      let visible = [...games];
      const term = (search?.value || '').trim().toLowerCase();
      if (term) visible = visible.filter(g => (g.title || g.slug).toLowerCase().includes(term));
      if (filter === 'recent') visible = visible.filter(g => dateValue(g.createdDate) >= Date.now() - 1000*60*60*24*365);
      if (sort?.value === 'oldest') visible.sort((a,b)=>dateValue(a.createdDate)-dateValue(b.createdDate));
      else if (sort?.value === 'az') visible.sort((a,b)=>(a.title||a.slug).localeCompare(b.title||b.slug));
      else visible.sort((a,b)=>dateValue(b.createdDate)-dateValue(a.createdDate));
      all.innerHTML = visible.length ? visible.map(card).join('') : '<p class="empty-state">No games match that search. Try another name or filter.</p>';
    };
    search?.addEventListener('input',renderAll);
    sort?.addEventListener('change',renderAll);
    filters?.addEventListener('click',e=>{const b=e.target.closest('[data-filter]');if(!b)return;filter=b.dataset.filter;filters.querySelectorAll('.filter-tab').forEach(x=>x.classList.toggle('active',x===b));renderAll();});
    renderAll();
  }
  const featured = document.getElementById('featured-games');
  if (featured) {
    if (!games.length) featured.innerHTML = '<p class="muted">Add your first game in the games folder to feature it here.</p>';
    else {
      let page = 0;
      const pages = Math.ceil(games.length / 3);
      const dots = document.getElementById('carousel-dots');
      const render = () => {
        const group = games.slice(page * 3, page * 3 + 3);
        featured.innerHTML = group.map(card).join('');
        featured.style.gridTemplateColumns = 'repeat(' + group.length + ',minmax(0,1fr))';
        featured.style.maxWidth = group.length < 3 ? (group.length * 360 + (group.length - 1) * 22) + 'px' : '';
        featured.style.marginInline = 'auto';
        if (dots) dots.innerHTML = pages > 1 ? Array.from({length:pages},(_,i) => '<button aria-label="Show game group ' + (i+1) + '" class="' + (i===page?'active':'') + '" data-page="' + i + '"></button>').join('') : '';
      };
      render();
      dots?.addEventListener('click', e => {const b=e.target.closest('button[data-page]');if(b){page=Number(b.dataset.page);render();}});
      if (pages > 1) {
        let timer = setInterval(() => {page=(page+1)%pages;render();},5000);
        document.addEventListener('visibilitychange',()=>{if(document.hidden){clearInterval(timer);}else{clearInterval(timer);timer=setInterval(()=>{page=(page+1)%pages;render();},5000);}});
      }
    }
  }
  const detail = document.getElementById('game-detail');
  if (detail) {
    const slug = new URLSearchParams(location.search).get('game');
    const g = games.find(x => x.slug === slug);
    if (!g) detail.innerHTML = '<a class="back-link" href="games.html">← All games</a><h1 class="page-title">Game not found</h1><p class="muted">This game may not have been added yet.</p>';
    else {
      document.title = 'Ikirumi — ' + g.title;
      detail.innerHTML = '<a class="back-link" href="games.html">← All games</a><section class="detail-top"><div class="detail-copy"><p class="eyebrow">GAME DETAILS</p><h1 class="page-title">' + escapeHtml(g.title) + '</h1><p class="detail-date">Created ' + escapeHtml(formatDate(g.createdDate)) + '</p><p class="detail-description">' + escapeHtml(g.description || 'A game project made by Ikirumi. More details will be added as the project grows.') + '</p></div>' + coverMarkup(g,'detail-cover') + '</section><section class="detail-panel"><h2>About this game</h2><p>' + escapeHtml(g.description || 'Thanks for checking out this project. Check back for updates and more information.') + '</p></section>';
    }
  }
}
window.addEventListener('DOMContentLoaded', init);
