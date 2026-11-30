/* =========================================================
   SkyVoyage - shared JavaScript used by every page:
   API calls, login state, navbar/footer, toasts, modals,
   formatting helpers and the 3D scroll / hover effects.
   ========================================================= */
const API = '/api';

// ---------- login state (JWT kept in localStorage) ----------
const Auth = {
  get token() { try { return localStorage.getItem('sv_token'); } catch { return null; } },
  get user() { try { return JSON.parse(localStorage.getItem('sv_user') || 'null'); } catch { return null; } },
  save(token, user) { try { localStorage.setItem('sv_token', token); localStorage.setItem('sv_user', JSON.stringify(user)); } catch {} },
  logout() { try { localStorage.removeItem('sv_token'); localStorage.removeItem('sv_user'); } catch {} location.href = 'index.html'; },
  // send to login page and come back here afterwards
  require() {
    if (!this.token) { location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return false; }
    return true;
  },
};

// ---------- fetch wrapper ----------
async function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
  const res = await fetch(API + path, {
    ...options,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && Auth.token) { Auth.logout(); }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

// ---------- formatting ----------
const fmt = {
  money: (n) => '$' + Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 }),
  time: (dt) => dt ? dt.slice(11, 16) : '',
  date: (dt) => dt ? new Date(dt.replace(' ', 'T')).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '',
  dayShort: (dt) => new Date(dt.replace(' ', 'T')).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }),
  duration: (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`,
  initials: (u) => ((u?.first_name || '?')[0] + (u?.last_name || '')[0]).toUpperCase(),
  isoDate: (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10),
};
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- icons (inline SVG, Lucide-style strokes) ----------
const ICONS = {
  plane: '<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>',
  hotel: '<path d="M3 21V7l9-4 9 4v14"/><path d="M9 21v-6h6v6"/><path d="M8 10h.01M12 10h.01M16 10h.01"/>',
  swap: '<path d="m16 3 4 4-4 4"/><path d="M20 7H4"/><path d="m8 21-4-4 4-4"/><path d="M4 17h16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
  arrow: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a7 7 0 0 1 14 0v1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  wifi: '<path d="M5 13a10 10 0 0 1 14 0"/><path d="M8.5 16.5a5 5 0 0 1 7 0"/><path d="M2 8.82a15 15 0 0 1 20 0"/><path d="M12 20h.01"/>',
  tv: '<rect x="2" y="7" width="20" height="15" rx="2"/><path d="m17 2-5 5-5-5"/>',
  star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  wallet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
  help: '<circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><path d="M12 17h.01"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
  settings: '<path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
  idcard: '<rect x="2" y="5" width="20" height="14" rx="2"/><circle cx="8" cy="12" r="2"/><path d="M14 10h4M14 14h4"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  seat: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14"/><path d="M5 12v6h14v-6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
};
const icon = (name, size = 20, extra = '') =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${ICONS[name] || ''}</svg>`;

const LOGO_SVG = `<svg viewBox="0 0 40 40" fill="none">
  <path d="M20 38s13-11.5 13-22A13 13 0 0 0 7 16c0 10.5 13 22 13 22z" fill="#2563ff"/>
  <path d="M12 18.5l17-7.5-6 15-3.2-5.5L12 18.5z" fill="#fff"/>
  <path d="M19.8 20.5 29 11" stroke="#141b7a" stroke-width="1.6"/></svg>`;

// ---------- navbar + footer injected on every public page ----------
function renderNav(active) {
  const el = $('#nav');
  if (!el) return;
  const u = Auth.user;
  const link = (href, label, key) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`;
  el.innerHTML = `
    <nav class="nav" id="navbar">
      <a href="index.html" class="logo">${LOGO_SVG}<span>SKYVOYAGE</span></a>
      <div class="nav-links" id="navLinks">
        ${link('index.html', 'Home', 'home')}
        ${link('flights.html', 'Flights', 'flights')}
        ${link('hotels.html', 'Hotels', 'hotels')}
      </div>
      <div class="nav-actions">
        ${u ? `<a href="dashboard.html" class="nav-user"><span>${esc(u.first_name)}</span><div class="avatar">${fmt.initials(u)}</div></a>`
            : `<a href="login.html" class="btn btn-ghost btn-sm">Log in</a>`}
        <a href="flights.html" class="btn btn-primary btn-sm">Book Now</a>
        <button class="nav-toggle" aria-label="Menu" onclick="document.getElementById('navLinks').classList.toggle('open')">${icon('menu')}</button>
      </div>
    </nav>`;
  const nav = $('#navbar');
  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
}

function renderFooter() {
  const el = $('#footer');
  if (!el) return;
  el.innerHTML = `
    <footer class="footer">
      <div class="container">
        <div class="footer-grid">
          <div>
            <a href="index.html" class="logo">${LOGO_SVG}<span>SKYVOYAGE</span></a>
            <p>Flights and hotels across 24 cities on 6 continents, booked seat-by-seat in a few clicks.</p>
          </div>
          <div><h4>Explore</h4><ul><li><a href="flights.html">Flights</a></li><li><a href="hotels.html">Hotels</a></li><li><a href="index.html#destinations">Destinations</a></li></ul></div>
          <div><h4>Account</h4><ul><li><a href="login.html">Log in</a></li><li><a href="login.html#register">Create account</a></li><li><a href="dashboard.html#bookings">My bookings</a></li></ul></div>
          <div id="support"><h4>Support</h4><ul><li><a href="dashboard.html#help">Help centre</a></li><li>support@skyvoyage.test</li><li>+92 21 111 759 759</li></ul></div>
        </div>
        <div class="footer-bottom">© ${new Date().getFullYear()} SkyVoyage</div>
      </div>
    </footer>`;
}

// ---------- toast ----------
function toast(message, type = '') {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; document.body.appendChild(wrap); }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = message;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3800);
}

// ---------- modal ----------
function openModal(html, { width } = {}) {
  closeModal();
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `<div class="modal" style="${width ? `width:min(${width}px,100%)` : ''}">${html}</div>`;
  back.addEventListener('click', (e) => { if (e.target === back || e.target.closest('[data-close]')) closeModal(); });
  document.body.appendChild(back);
  requestAnimationFrame(() => back.classList.add('open'));
  return back.querySelector('.modal');
}
function closeModal() {
  $$('.modal-backdrop').forEach((m) => { m.classList.remove('open'); setTimeout(() => m.remove(), 300); });
}
addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

// ---------- airports dropdown helper ----------
let _airports;
async function loadAirports() {
  if (!_airports) _airports = await api('/flights/airports');
  return _airports;
}
function fillAirportSelect(select, placeholder, value) {
  return loadAirports().then((list) => {
    select.innerHTML = `<option value="">${placeholder}</option>` +
      list.map((a) => `<option value="${a.iata_code}" ${a.iata_code === value ? 'selected' : ''}>${esc(a.city)} (${a.iata_code})</option>`).join('');
  });
}

const airlineBadge = (code, color, size = 46) =>
  `<div class="airline-logo" style="background:${color};width:${size}px;height:${size}px;font-size:${size / 3.4}px">${esc(code)}<img src="img/airlines/${esc(code)}.png" alt="${esc(code)} logo" loading="lazy" onerror="this.remove()"></div>`;

// image with a gradient fallback when the photo cannot load
const cityImg = (url, alt = '') => !url ? '' :
  `<img src="${esc(url)}" alt="${esc(alt)}" loading="lazy" onerror="this.style.display='none'">`;

// ---------- 3D effects ----------
function initReveal() {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.15 });
  $$('[data-reveal]').forEach((el) => io.observe(el));
}

// cards tilt toward the mouse (with a moving shine)
function initTilt(selector = '[data-tilt]', max = 12) {
  if (matchMedia('(hover: none)').matches) return;
  $$(selector).forEach((card) => {
    if (card._tilt) return;
    card._tilt = true;
    card.style.transformStyle = 'preserve-3d';
    card.addEventListener('mousemove', (e) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(900px) rotateY(${x * max}deg) rotateX(${-y * max}deg) translateZ(10px)`;
      card.style.setProperty('--mx', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--my', `${(y + 0.5) * 100}%`);
    });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderNav(document.body.dataset.page);
  renderFooter();
  initReveal();
  initTilt();
});
