/* Flight details + interactive seat map + checkout */
const qs = new URLSearchParams(location.search);
const flightId = qs.get('flight');
const wanted = Math.max(1, Number(qs.get('passengers') || 1));
let data;                 // { flight, aircraft, airline, seats }
const selected = new Map(); // seat_id -> seat
let cabinFilter = 'All';

async function load() {
  if (!flightId) { location.href = 'flights.html'; return; }
  try {
    data = await api('/flights/' + flightId);
  } catch (e) {
    $('#loading').innerHTML = `<div class="empty">${esc(e.message)}</div>`;
    return;
  }
  $('#loading').classList.add('hidden');
  $('#layout').classList.remove('hidden');
  renderSummary();
  renderAircraft();
  renderCabinTabs();
  renderSeatMap();
  // seats remembered across the login redirect
  (qs.get('seats') || '').split(',').filter(Boolean).forEach((id) => {
    const s = data.seats.find((x) => x.seat_id === Number(id) && x.seat_status === 'Available');
    if (s) selected.set(s.seat_id, s);
  });
  refreshSelection();
  setupCheckout();
}

function renderSummary() {
  const f = data.flight;
  document.title = `${f.origin_code} → ${f.destination_code} · ${f.flight_number} — SkyVoyage`;
  $('#pageTitle').textContent = `${f.origin_city} → ${f.destination_city}`;
  $('#pageSub').textContent = `${f.airline_name} ${f.flight_number} · ${fmt.dayShort(f.departure_datetime)} · select ${wanted} seat${wanted > 1 ? 's' : ''}`;
  const free = data.seats.filter((s) => s.seat_status === 'Available').length;
  $('#summary').innerHTML = `
    <div class="fs-top">
      <div class="fc-airline">${airlineBadge(f.airline_code, f.airline_color, 54)}
        <div><b style="font-size:1.1rem">${esc(f.airline_name)}</b><small>${f.flight_number} · ${esc(f.aircraft_model)}</small></div></div>
      <span class="badge ${f.status === 'Scheduled' ? 'badge-green' : 'badge-orange'}">${f.status}</span>
    </div>
    <div class="fs-route">
      <div><div class="code">${f.origin_code}</div><div class="meta">${esc(f.origin_airport)}</div>
        <b>${fmt.time(f.departure_datetime)}</b> <span class="muted">${fmt.dayShort(f.departure_datetime)}</span></div>
      <div class="fc-line"><span>${icon('plane', 14)} ${fmt.duration(f.duration_minutes)} · ${f.distance_km.toLocaleString()} km</span></div>
      <div style="text-align:right"><div class="code">${f.destination_code}</div><div class="meta">${esc(f.destination_airport)}</div>
        <b>${fmt.time(f.arrival_datetime)}</b> <span class="muted">${fmt.dayShort(f.arrival_datetime)}</span></div>
    </div>
    <div class="fs-facts">
      <div class="fact"><small>Terminal / Gate</small><b>T${f.terminal} · ${f.gate}</b></div>
      <div class="fact"><small>Seats free</small><b>${free} of ${data.seats.length}</b></div>
      <div class="fact"><small>Economy from</small><b>${fmt.money(f.price_economy)}</b></div>
      <div class="fact"><small>${f.price_first ? 'First' : f.price_business ? 'Business' : 'Top fare'}</small><b>${fmt.money(f.price_first || f.price_business || f.price_economy)}</b></div>
    </div>`;
}

function renderAircraft() {
  const a = data.aircraft, al = data.airline;
  const cabins = [
    a.first_rows ? `First ${a.first_layout} × ${a.first_rows} rows` : null,
    a.business_rows ? `Business ${a.business_layout} × ${a.business_rows} rows` : null,
    `Economy ${a.economy_layout} × ${a.economy_rows} rows`,
  ].filter(Boolean);
  $('#aircraft').innerHTML = `
    <div class="aircraft-visual">
      <span class="badge badge-blue reg">${esc(a.registration_no)}</span>
      <img src="img/plane-top.svg" alt="${esc(a.manufacturer)} ${esc(a.model_name)}">
    </div>
    <div>
      <span class="section-tag">${esc(al.airline_name)} · ${esc(al.alliance === 'None' ? 'Independent' : al.alliance)}</span>
      <h2 style="color:var(--navy)">${esc(a.manufacturer)} ${esc(a.model_name)}</h2>
      <p class="muted">${a.body_type} · ${a.engine_count} engines · built ${a.manufactured_year} · airline rated ${al.rating}★ (since ${al.founded_year})</p>
      <div class="spec-grid">
        <div class="spec"><small>Range</small><b>${a.range_km.toLocaleString()} km</b></div>
        <div class="spec"><small>Cruise speed</small><b>${a.cruise_speed_kmh} km/h</b></div>
        <div class="spec"><small>Length</small><b>${a.length_m} m</b></div>
        <div class="spec"><small>Wingspan</small><b>${a.wingspan_m} m</b></div>
        <div class="spec"><small>Total seats</small><b>${data.seats.length}</b></div>
        <div class="spec"><small>On board</small><b>${a.has_wifi ? 'Wi-Fi' : 'No Wi-Fi'} · ${a.has_entertainment ? 'Screens' : 'No screens'}</b></div>
      </div>
      <p class="note" style="margin-top:12px">Cabin layout: ${cabins.join(' · ')}</p>
    </div>`;
}

function renderCabinTabs() {
  const classes = ['All', ...new Set(data.seats.map((s) => s.seat_class))];
  const pref = qs.get('cabin');
  if (pref && classes.includes(pref)) cabinFilter = pref;
  $('#cabinTabs').innerHTML = classes.map((c) => {
    const free = data.seats.filter((s) => (c === 'All' || s.seat_class === c) && s.seat_status === 'Available').length;
    return `<button class="chip ${c === cabinFilter ? 'active' : ''}" data-c="${c}">${c} · ${free} free</button>`;
  }).join('');
  $$('#cabinTabs .chip').forEach((b) => b.onclick = () => {
    cabinFilter = b.dataset.c;
    $$('#cabinTabs .chip').forEach((x) => x.classList.toggle('active', x === b));
    $$('.seat').forEach((el) => el.classList.toggle('dim', cabinFilter !== 'All' && el.dataset.class !== cabinFilter));
    const first = $(`.seat[data-class="${cabinFilter}"]`);
    if (first) first.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });
}

// Draw rows of seats inside the fuselage. Aisles come from the cabin layout ("3-4-3" etc.)
function renderSeatMap() {
  const a = data.aircraft;
  const layouts = { First: a.first_layout, Business: a.business_layout, Economy: a.economy_layout };
  const byClass = {};
  data.seats.forEach((s) => (byClass[s.seat_class] ||= []).push(s));
  let html = '';

  for (const cls of ['First', 'Business', 'Economy']) {
    const seats = byClass[cls];
    if (!seats) continue;
    const groups = layouts[cls].split('-').map(Number);
    const aisleAfter = new Set(groups.slice(0, -1).map((_, i) => groups.slice(0, i + 1).reduce((x, y) => x + y, 0)));
    const price = cls === 'First' ? data.flight.price_first : cls === 'Business' ? data.flight.price_business : data.flight.price_economy;
    html += `<div class="cabin-label"><span><b>${cls}</b> · ${layouts[cls]} · from ${fmt.money(price)}</span></div>`;

    const rows = {};
    seats.forEach((s) => (rows[s.seat_row] ||= []).push(s));
    for (const [row, rowSeats] of Object.entries(rows)) {
      rowSeats.sort((x, y) => x.seat_letter.localeCompare(y.seat_letter));
      if (rowSeats[0].is_exit_row) html += `<div class="exit-mark">◀ EXIT · EXTRA LEGROOM · EXIT ▶</div>`;
      html += `<div class="seat-row"><span class="row-num">${row}</span>`;
      rowSeats.forEach((s, i) => {
        const booked = s.seat_status !== 'Available';
        html += `<button class="seat ${cls} ${booked ? 'booked' : ''} ${s.is_exit_row ? 'exit' : ''} ${cabinFilter !== 'All' && cls !== cabinFilter ? 'dim' : ''}"
          data-id="${s.seat_id}" data-class="${cls}" ${booked ? 'aria-disabled="true"' : ''}
          aria-label="Seat ${s.seat_number} ${booked ? 'booked' : 'available'}">${s.seat_letter}</button>`;
        if (aisleAfter.has(i + 1)) html += '<span class="aisle"></span>';
      });
      html += `<span class="row-num">${row}</span></div>`;
    }
  }
  const map = $('#seatMap');
  map.innerHTML = html;

  // listeners are attached once; they always look up the latest data.seats
  if (map._wired) return;
  map._wired = true;
  const seatById = { get: (id) => data.seats.find((s) => s.seat_id === id) };
  const tip = $('#tip');
  map.addEventListener('click', (e) => {
    const el = e.target.closest('.seat');
    if (!el) return;
    const s = seatById.get(Number(el.dataset.id));
    if (s.seat_status !== 'Available') return toast(`Seat ${s.seat_number} is already booked`, 'error');
    if (selected.has(s.seat_id)) selected.delete(s.seat_id);
    else {
      if (selected.size >= 9) return toast('You can book up to 9 seats at once', 'error');
      selected.set(s.seat_id, s);
    }
    refreshSelection();
  });
  map.addEventListener('mouseover', (e) => {
    const el = e.target.closest('.seat');
    if (!el) return;
    const s = seatById.get(Number(el.dataset.id));
    const where = [s.is_window ? 'Window' : null, s.is_aisle ? 'Aisle' : null, s.is_exit_row ? 'Extra legroom' : null].filter(Boolean).join(' · ') || 'Middle';
    tip.innerHTML = `<b>Seat ${s.seat_number}</b> · ${s.seat_class}<br>${where}<br>${s.seat_status === 'Available' ? fmt.money(s.price) : '<span style="color:#fca5a5">Booked</span>'}`;
    const r = el.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - 230, r.right + 10) + 'px';
    tip.style.top = r.top - 10 + 'px';
    tip.classList.add('show');
  });
  map.addEventListener('mouseout', (e) => { if (e.target.closest('.seat')) tip.classList.remove('show'); });
}

function refreshSelection() {
  $$('.seat').forEach((el) => el.classList.toggle('selected', selected.has(Number(el.dataset.id))));
  const seats = [...selected.values()];
  const left = wanted - seats.length;
  $('#seatHint').textContent = left > 0 ? `Select ${left} more seat${left > 1 ? 's' : ''} — click a blue seat.`
    : `${seats.length} seat${seats.length > 1 ? 's' : ''} selected. Click a green seat to remove it.`;

  $('#picked').innerHTML = seats.length ? seats.map((s) => `
    <div class="picked-item"><span><span class="seat-tag">${s.seat_number}</span>${s.seat_class}${s.is_window ? ' · Window' : s.is_aisle ? ' · Aisle' : ''}</span>
      <span>${fmt.money(s.price)} <button data-remove="${s.seat_id}" aria-label="Remove">×</button></span></div>`).join('')
    : '<p class="muted">No seats selected yet. Pick seats on the plane map.</p>';
  $$('[data-remove]').forEach((b) => b.onclick = () => { selected.delete(Number(b.dataset.remove)); refreshSelection(); });

  $('#total').textContent = fmt.money(seats.reduce((sum, s) => sum + Number(s.price), 0));
  const loggedIn = !!Auth.token;
  $('#bookForm').classList.toggle('hidden', !seats.length || !loggedIn);
  $('#loginBtn').classList.toggle('hidden', !seats.length || loggedIn);
  $('#loginBtn').href = 'login.html?next=' + encodeURIComponent(`booking.html?flight=${flightId}&passengers=${wanted}&seats=${seats.map((s) => s.seat_id).join(',')}`);
  renderPaxForms(seats);
}

// one small form per selected seat; typed values survive re-renders
let profile = null;
function renderPaxForms(seats) {
  const box = $('#paxForms');
  const old = {};
  $$('.pax-card[data-seat]', box).forEach((c) => {
    old[c.dataset.seat] = Object.fromEntries($$('[name]', c).map((i) => [i.name, i.value]));
  });
  box.innerHTML = seats.map((s, i) => {
    const v = old[s.seat_id] || (i === 0 && profile ? {
      first_name: profile.first_name, last_name: profile.last_name, dob: profile.date_of_birth || '', passport_number: profile.passport_number || '',
    } : {});
    return `
      <div class="pax-card" data-seat="${s.seat_id}">
        <h4>Passenger ${i + 1} <span class="badge badge-green">Seat ${s.seat_number}</span></h4>
        <div class="form-grid">
          <div class="field"><label>First name</label><input name="first_name" required value="${esc(v.first_name)}"></div>
          <div class="field"><label>Last name</label><input name="last_name" required value="${esc(v.last_name)}"></div>
          <div class="field"><label>Date of birth</label><input name="dob" type="date" value="${esc(v.dob)}"></div>
          <div class="field"><label>Passport no.</label><input name="passport_number" value="${esc(v.passport_number)}"></div>
          <div class="field"><label>Type</label><select name="passenger_type">${['Adult', 'Child', 'Infant'].map((t) => `<option ${v.passenger_type === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
          <div class="field"><label>Meal</label><select name="meal_preference">${['Standard', 'Vegetarian', 'Vegan', 'Halal', 'Kosher', 'Gluten-free'].map((t) => `<option ${v.meal_preference === t ? 'selected' : ''}>${t}</option>`).join('')}</select></div>
        </div>
      </div>`;
  }).join('');
}

async function setupCheckout() {
  if (Auth.token) {
    try {
      profile = await api('/users/profile');
      $('#cEmail').value = profile.email;
      $('#cPhone').value = profile.phone || '';
      refreshSelection();
    } catch {}
  }
  $$('input[name=pay]').forEach((r) => r.onchange = () => {
    $('#cardField').classList.toggle('hidden', !r.value.includes('Card'));
  });

  $('#bookForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const passengers = $$('.pax-card[data-seat]').map((c) => ({
      seat_id: Number(c.dataset.seat),
      ...Object.fromEntries($$('[name]', c).map((i) => [i.name, i.value])),
    }));
    const method = $('input[name=pay]:checked').value;
    const btn = $('#payBtn');
    btn.disabled = true; btn.textContent = 'Booking…';
    try {
      const res = await api('/bookings/flight', {
        method: 'POST',
        body: {
          flight_id: Number(flightId), passengers, contact_email: $('#cEmail').value, contact_phone: $('#cPhone').value,
          payment: { method, card_number: $('#cardNo').value },
        },
      });
      openModal(`
        <div class="success">
          <div class="tick">${icon('check', 42)}</div>
          <h2 style="color:var(--navy)">You're booked!</h2>
          <p class="muted">Your booking reference</p>
          <div class="ref">${res.booking_reference}</div>
          <p>${passengers.length} seat${passengers.length > 1 ? 's' : ''} on ${data.flight.flight_number} · paid ${fmt.money(res.total_amount)}</p>
          <div style="display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap">
            <a class="btn btn-primary" href="dashboard.html#bookings">View my bookings</a>
            <a class="btn btn-ghost" href="hotels.html?city=${data.flight.destination_code}">Add a hotel in ${esc(data.flight.destination_city)}</a>
          </div>
        </div>`);
      // refresh map so the new seats show as booked
      selected.clear();
      data = await api('/flights/' + flightId);
      renderCabinTabs(); renderSeatMap(); refreshSelection();
    } catch (err) {
      toast(err.message, 'error');
      // someone else took a seat: reload the map
      if (/booked/.test(err.message)) {
        data = await api('/flights/' + flightId);
        for (const id of [...selected.keys()]) {
          if (data.seats.find((s) => s.seat_id === id)?.seat_status !== 'Available') selected.delete(id);
        }
        renderSeatMap(); refreshSelection();
      }
    } finally {
      btn.disabled = false; btn.textContent = 'Confirm & pay';
    }
  });
}

document.addEventListener('DOMContentLoaded', load);
