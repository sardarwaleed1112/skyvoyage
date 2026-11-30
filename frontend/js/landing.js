/* =========================================================
   Landing page behaviour
   1. Hero search form
   2. Scroll-driven hero: the navy contrail under the tail grows
      until it fills the screen, the plane flies away upward
   3. Mouse parallax on the plane
   4. Full-width destination slider, deals, hotels, airline marquee
   ========================================================= */
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------------- 1. SEARCH FORM ---------------- */
function initSearch() {
  $('.ic-plane').outerHTML = icon('plane', 16);
  $('.ic-hotel').outerHTML = icon('hotel', 16);
  $('.ic-search').outerHTML = icon('search', 16);
  $('#swapBtn').innerHTML = icon('swap', 15);

  const from = $('#sFrom'), to = $('#sTo'), date = $('#sDate'), ret = $('#sReturn');
  const tomorrow = new Date(Date.now() + 86400000);
  date.value = fmt.isoDate(tomorrow);
  date.min = fmt.isoDate(new Date());
  ret.min = date.value;
  fillAirportSelect(from, 'Origin', 'KHI');
  fillAirportSelect(to, 'Destination', 'DXB');

  let mode = 'flights';
  $$('.search-tabs .tab[data-mode]').forEach((tab) => tab.addEventListener('click', () => {
    mode = tab.dataset.mode;
    $$('.search-tabs .tab[data-mode]').forEach((t) => t.classList.toggle('active', t === tab));
    // hotels only need a city + dates + guests
    $('#tripTypes').style.display = mode === 'hotels' ? 'none' : '';
    from.closest('.sf').style.visibility = mode === 'hotels' ? 'hidden' : '';
    $('#swapBtn').style.visibility = mode === 'hotels' ? 'hidden' : '';
    to.closest('.sf').querySelector('small').textContent = mode === 'hotels' ? 'City' : 'To';
    ret.disabled = mode === 'flights' && !$('input[name=trip][value=round]').checked;
    ret.closest('.sf').querySelector('small').textContent = mode === 'hotels' ? 'Check-out' : 'Return';
    date.closest('.sf').querySelector('small').textContent = mode === 'hotels' ? 'Check-in' : 'Depart';
    from.required = mode === 'flights';
  }));
  $$('input[name=trip]').forEach((r) => r.addEventListener('change', () => { ret.disabled = r.value !== 'round' || !r.checked; }));
  date.addEventListener('change', () => { ret.min = date.value; if (ret.value && ret.value <= date.value) ret.value = ''; });

  $('#swapBtn').addEventListener('click', () => { [from.value, to.value] = [to.value, from.value]; });

  $('#search').addEventListener('submit', (e) => {
    e.preventDefault();
    if (mode === 'hotels') {
      const out = ret.value || fmt.isoDate(new Date(new Date(date.value).getTime() + 2 * 86400000));
      location.href = `hotels.html?city=${to.value}&check_in=${date.value}&check_out=${out}&guests=${$('#sPax').value}`;
      return;
    }
    if (from.value === to.value) return toast('Origin and destination must be different', 'error');
    const q = new URLSearchParams({ from: from.value, to: to.value, date: date.value, passengers: $('#sPax').value });
    if (!ret.disabled && ret.value) q.set('return', ret.value);
    location.href = 'flights.html?' + q;
  });

  $('#startBtn').addEventListener('click', (e) => {
    e.preventDefault();
    $('#search').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.04)' }, { transform: 'scale(1)' }], { duration: 500 });
    $('#sFrom').focus();
  });
}

/* ---------------- 2. SCROLL-DRIVEN HERO ---------------- */
function initHeroScroll() {
  const section = $('#heroScroll');
  const stage = $('#heroStage');
  const svg = $('#trail');
  const path = $('#trailPath');
  const planeWrap = $('#planeWrap');
  const plane = $('#plane');
  const after = $('#heroAfter');
  // each element: how far it slides away while fading out (px)
  const fading = [
    [$('.hero-title.solid'), 0, -140], [$('.hero-title.outline'), 0, -140],
    [$('.hero-left'), -180, 0], [$('.hero-stats'), 180, 0],
    [$('.hero-search'), -80, 160], [$('.hero-badge'), 140, 100],
  ].filter(([el]) => el);

  let W = 0, H = 0, tailY = 0, counted = false;

  function measure() {
    W = stage.clientWidth;
    H = stage.clientHeight;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // tail sits at 624/640 of the plane image height; start the trail just above it so the join hides under the fuselage
    tailY = planeWrap.offsetTop + plane.offsetTop + plane.offsetHeight * (600 / 640);
    update();
  }

  function trailPath(tipY, baseW, k) {
    const cx = W / 2, bottom = H + 4, h = bottom - tipY, neck = 4;
    return `M${cx - neck},${tipY}
            C${cx - neck - k},${tipY + h * 0.55} ${cx - baseW / 2},${bottom - h * 0.1} ${cx - baseW / 2},${bottom}
            L${cx + baseW / 2},${bottom}
            C${cx + baseW / 2},${bottom - h * 0.1} ${cx + neck + k},${tipY + h * 0.55} ${cx + neck},${tipY} Z`;
  }

  function update() {
    const r = section.getBoundingClientRect();
    const p = clamp(-r.top / (r.height - innerHeight));           // 0 -> 1 over the whole hero section
    const g = clamp((p - 0.03) / 0.55);
    const t = g * g * (1.6 - 0.6 * g);                              // trail growth: opens slowly, then sweeps over the screen
    const baseW = Math.max(110, W * 0.13);

    path.setAttribute('d', trailPath(lerp(tailY, -H * 0.9, t), lerp(baseW, W * 2.6, t), lerp(3, W * 0.7, t)));

    planeWrap.style.transform = `translateY(${-t * H * 1.2}px) scale(${1 - t * 0.35})`;

    const fade = clamp(1 - t * 2.4);
    for (const [el, dx, dy] of fading) {
      el.style.opacity = fade;
      el.style.transform = `translate(${(1 - fade) * dx}px, ${(1 - fade) * dy}px)`;
      el.style.visibility = fade < 0.02 ? 'hidden' : '';
    }

    const a = clamp((p - 0.42) / 0.2);
    after.style.opacity = a;
    after.style.transform = `translateY(${(1 - a) * 50}px) scale(${0.94 + a * 0.06})`;
    after.style.pointerEvents = a > 0.5 ? 'auto' : 'none';
    if (a > 0.4 && !counted) { counted = true; runCounters(); }
  }

  let ticking = false;
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(() => { update(); ticking = false; }); }
  }, { passive: true });
  addEventListener('resize', measure);
  if (plane.complete) measure(); else plane.addEventListener('load', measure);
  measure();

  /* mouse parallax: the plane banks toward the cursor */
  if (!matchMedia('(hover: none)').matches) {
    stage.addEventListener('mousemove', (e) => {
      const x = e.clientX / W - 0.5, y = e.clientY / H - 0.5;
      plane.style.transform = `perspective(1200px) rotateY(${x * 14}deg) rotateX(${-y * 10}deg) translate(${x * 16}px, ${y * 10}px)`;
    });
    stage.addEventListener('mouseleave', () => { plane.style.transform = ''; });
  }
}

function runCounters() {
  $$('.counters strong').forEach((el) => {
    const target = Number(el.dataset.count);
    const start = performance.now();
    const step = (now) => {
      const k = clamp((now - start) / 1400);
      el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))).toLocaleString() + (k === 1 && target > 100 ? '+' : '');
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

async function loadStats() {
  try {
    const s = await api('/flights/stats');
    $('#cAirports').dataset.count = s.airports;
    $('#cAirlines').dataset.count = s.airlines;
    $('#cFlights').dataset.count = s.flights;
    $('#cSeats').dataset.count = s.seats;
  } catch { /* keep defaults */ }
}

/* ---------------- 3. FULL-WIDTH DESTINATION SLIDER ---------------- */
async function initDestSlider() {
  const track = $('#destTrack');
  let list;
  try { list = await api('/flights/popular?limit=16'); } catch { return; }
  let favs = new Set();
  if (Auth.token) { try { favs = new Set((await api('/users/favorites')).map((f) => f.airport_id)); } catch {} }

  track.innerHTML = list.map((d) => `
    <div class="dest" data-code="${d.iata_code}">
      ${cityImg(d.image_url, d.city)}
      <span class="dest-code">${d.iata_code}</span>
      <button class="fav-btn ${favs.has(d.airport_id) ? 'on' : ''}" data-airport="${d.airport_id}" aria-label="Save ${esc(d.city)}">${icon('heart', 18)}</button>
      <div class="dest-info">
        <h3>${esc(d.city)}</h3><p>${esc(d.country)} · ${esc(d.continent)}</p>
        <span class="dest-price">from ${fmt.money(d.cheapest_fare)}</span>
      </div>
    </div>`).join('');

  // progress bar under the slider
  const bar = $('#destBar');
  const updateBar = () => {
    const max = track.scrollWidth - track.clientWidth;
    const visible = track.clientWidth / track.scrollWidth;
    bar.style.width = visible * 100 + '%';
    bar.style.transform = `translateX(${max ? (track.scrollLeft / max) * (1 / visible - 1) * 100 : 0}%)`;
  };
  track.addEventListener('scroll', updateBar, { passive: true });
  addEventListener('resize', updateBar);
  updateBar();

  // arrows move by one card
  const step = () => track.querySelector('.dest').offsetWidth + 22;
  $('#destPrev').onclick = () => track.scrollBy({ left: -step() });
  $('#destNext').onclick = () => {
    if (track.scrollLeft + track.clientWidth >= track.scrollWidth - 5) track.scrollTo({ left: 0 });
    else track.scrollBy({ left: step() });
  };

  // drag with the mouse (touch already scrolls natively)
  let down = false, startX = 0, startLeft = 0, moved = 0;
  track.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse') return;
    down = true; moved = 0; startX = e.clientX; startLeft = track.scrollLeft;
  });
  addEventListener('pointermove', (e) => {
    if (!down) return;
    const dx = e.clientX - startX;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 5) track.classList.add('dragging');
    track.scrollLeft = startLeft - dx;
  });
  addEventListener('pointerup', () => { down = false; track.classList.remove('dragging'); });

  // gentle autoplay, paused while the user is interacting
  let paused = false;
  track.addEventListener('mouseenter', () => { paused = true; });
  track.addEventListener('mouseleave', () => { paused = false; });
  track.addEventListener('touchstart', () => { paused = true; }, { passive: true });
  setInterval(() => { if (!paused && !down && !document.hidden) $('#destNext').click(); }, 4000);

  track.addEventListener('click', async (e) => {
    if (moved > 5) { moved = 0; return; } // that was a drag, not a click
    const fav = e.target.closest('.fav-btn');
    if (fav) {
      e.stopPropagation();
      if (!Auth.token) return toast('Log in to save favourite destinations');
      const on = fav.classList.toggle('on');
      try {
        if (on) await api('/users/favorites', { method: 'POST', body: { airport_id: fav.dataset.airport } });
        else await api('/users/favorites/' + fav.dataset.airport, { method: 'DELETE' });
        toast(on ? 'Saved to favourites ♥' : 'Removed from favourites');
      } catch (err) { fav.classList.toggle('on'); toast(err.message, 'error'); }
      return;
    }
    const card = e.target.closest('.dest');
    if (card) location.href = 'flights.html?to=' + card.dataset.code;
  });
}

/* ---------------- 4. OTHER SECTIONS ---------------- */
function initMiniCabin() {
  const cells = [];
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 7; c++) {
      if (c === 3) { cells.push('<i class="gap"></i>'); continue; }
      const cls = r === 3 && (c === 0 || c === 1) ? 's' : (Math.sin(r * 7 + c * 3) > 0.35 ? 'b' : '');
      cells.push(`<i class="${cls}"></i>`);
    }
  }
  $('#miniCabin').innerHTML = cells.join('');
}

async function initMarquee() {
  try {
    const airlines = await api('/flights/airlines');
    const items = airlines.map((a) => `<div class="m-item">${airlineBadge(a.iata_code, a.brand_color, 40)}${esc(a.airline_name)}</div>`).join('');
    $('#marquee').innerHTML = items + items; // twice for a seamless loop
  } catch {}
}

async function initDeals() {
  const grid = $('#dealGrid');
  try {
    const deals = await api('/flights/deals');
    grid.innerHTML = deals.map((f, i) => `
      <a class="deal" href="booking.html?flight=${f.flight_id}" data-tilt data-reveal data-reveal-delay="${i % 3}">
        <div class="deal-img">${cityImg(f.destination_image, f.destination_city)}${airlineBadge(f.airline_code, f.airline_color)}</div>
        <div class="deal-body">
          <div class="deal-route">${f.origin_code} <span>✈</span> ${f.destination_code}</div>
          <p class="muted">${esc(f.origin_city)} to ${esc(f.destination_city)} · ${esc(f.airline_name)}</p>
          <div class="deal-meta">
            <div><small>${fmt.dayShort(f.departure_datetime)} · ${fmt.time(f.departure_datetime)}</small><small>${fmt.duration(f.duration_minutes)} · ${esc(f.aircraft_model)}</small></div>
            <div style="text-align:right"><small>Economy from</small><span class="price">${fmt.money(f.price_economy)}</span></div>
          </div>
        </div>
      </a>`).join('') || '<p class="empty">No deals right now.</p>';
    initReveal();
    initTilt('.deal', 8);
  } catch (e) { grid.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}

async function initHotels() {
  const strip = $('#hotelStrip');
  try {
    const hotels = (await api('/hotels')).slice(0, 3);
    strip.innerHTML = hotels.map((h, i) => `
      <a class="h-card" href="hotels.html?city=${h.iata_code}" data-tilt data-reveal data-reveal-delay="${i}">
        ${cityImg(h.image_url, h.hotel_name)}
        <div class="h-info">
          <span class="stars-sm">${'★'.repeat(h.star_rating)}</span>
          <h3>${esc(h.hotel_name)}</h3>
          <p>${esc(h.city)}, ${esc(h.country)}</p>
          <div class="row"><span>from <b>${fmt.money(h.price_from)}</b>/night</span><span class="h-rating">${h.guest_rating}</span></div>
        </div>
      </a>`).join('');
    initReveal();
    initTilt('.h-card', 6);
  } catch (e) { strip.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
}

document.addEventListener('DOMContentLoaded', () => {
  initSearch();
  initHeroScroll();
  initMiniCabin();
  loadStats();
  initDestSlider();
  initMarquee();
  initDeals();
  initHotels();
});
