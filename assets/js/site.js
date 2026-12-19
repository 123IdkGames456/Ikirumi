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
    return games.filter(Boolean).sort((a,b) => new Date(b.createdDate || 0) - new Date(a.createdDate || 0));
  } catch { return []; }
}

function coverMarkup(g, className='game-cover') {
  return '<div class="' + className + '">' +
    (g.cover ? '<img src="' + escapeHtml(g.cover) + '" alt="' + escapeHtml(g.title || 'Game cover') + '">' : '<span class="image-hint">ADD COVER IMAGE</span>') +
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
  const d = new Date(s + 'T00:00:00');
  return Number.isNaN(d.getTime()) ? s : d.toLocaleDateString(undefined,{year:'numeric',month:'long',day:'numeric'});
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
  if (all) all.innerHTML = games.length ? games.map(card).join('') : '<p class="muted">Your games will appear here once you add them to the games folder and list them in games/games.json.</p>';

  const featured = document.getElementById('featured-games');
  if (featured) {
    if (!games.length) {
      featured.innerHTML = '<p class="muted">Add your first game in the games folder to feature it here.</p>';
    } else {
      let page = 0;
      const pages = Math.ceil(games.length / 3);
      const dots = document.getElementById('carousel-dots');
      const render = () => {
        const group = games.slice(page * 3, page * 3 + 3);
        featured.innerHTML = group.map(card).join('');
        featured.style.gridTemplateColumns = 'repeat(' + group.length + ',minmax(0,1fr))';
        featured.style.maxWidth = group.length < 3 ? (group.length * 360 + (group.length - 1) * 22) + 'px' : '';
        featured.style.marginInline = 'auto';
        featured.querySelectorAll('.game-card').forEach(el => { if (group.length < 3) el.style.maxWidth = '360px'; });
        if (dots) dots.innerHTML = pages > 1 ? Array.from({length:pages},(_,i) => '<button aria-label="Show game group ' + (i+1) + '" class="' + (i===page?'active':'') + '" data-page="' + i + '"></button>').join('') : '';
      };
      render();
      if (dots) dots.addEventListener('click', e => {
        const b = e.target.closest('button[data-page]');
        if (b) { page = Number(b.dataset.page); render(); }
      });
      if (pages > 1) setInterval(() => { page = (page + 1) % pages; render(); }, 3000);
    }
  }

  const detail = document.getElementById('game-detail');
  if (detail) {
    const slug = new URLSearchParams(location.search).get('game');
    const g = games.find(x => x.slug === slug);
    if (!g) {
      detail.innerHTML = '<a class="back-link" href="games.html">← All games</a><h1 class="page-title">Game not found</h1><p class="muted">This game may not have been added yet.</p>';
    } else {
      document.title = 'Ikirumi — ' + g.title;
      detail.innerHTML = '<a class="back-link" href="games.html">← All games</a><p class="eyebrow">MY GAME</p><h1 class="page-title">' + escapeHtml(g.title) + '</h1>' +
        (g.cover ? '<div class="detail-cover"><img src="' + escapeHtml(g.cover) + '" alt="' + escapeHtml(g.title) + ' cover"></div>' : '<div class="detail-cover"><span class="image-hint">ADD COVER IMAGE</span></div>') +
        '<p class="detail-date">Created ' + escapeHtml(formatDate(g.createdDate)) + '</p>';
    }
  }
}
window.addEventListener('DOMContentLoaded', init);