/* =========================================================
   User dashboard - one page, views switched by the URL hash
   (#overview, #bookings, #favorites, #payments, #profile,
    #help, #rewards, #settings)
   ========================================================= */
if (!Auth.require()) throw new Error('not logged in');

const NAV = [
  { group: 'Basic' },
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'bookings', label: 'My Booking', icon: 'calendar' },
  { id: 'favorites', label: 'Favorite', icon: 'heart' },
  { id: 'payments', label: 'Payment', icon: 'wallet' },
  { group: 'Account' },
  { id: 'profile', label: 'Personal details', icon: 'idcard' },
  { group: 'Support' },
  { id: 'help', label: 'Help', icon: 'help' },
  { id: 'rewards', label: 'Rewards', icon: 'gift' },
  { id: 'settings', label: 'Setting', icon: 'settings' },
];

const TIERS = [
  { name: 'Blue', min: 0, perks: ['Earn 1 point per $1', 'Online check-in'] },
  { name: 'Silver', min: 1000, perks: ['Priority check-in', '+10% bonus points'] },
  { name: 'Gold', min: 5000, perks: ['Lounge access', 'Extra 10 kg baggage'] },
  { name: 'Platinum', min: 15000, perks: ['Free seat selection', 'Upgrade vouchers'] },
];
const tierOf = (pts) => [...TIERS].reverse().find((t) => pts >= t.min);

let me = null;
const view = () => $('#view');

/* ---------------- shell ---------------- */
function renderShell() {
  $('#sideLogo').innerHTML = LOGO_SVG + '<span>SkyVoyage</span>';
  $('#sideNav').innerHTML = NAV.slice(1).map((n) => n.group
    ? `<div class="side-group">${n.group}</div>`
    : `<a href="#${n.id}" class="side-link" data-view="${n.id}">${icon(n.icon)}${n.label}</a>`).join('');
  $('#logoutBtn').innerHTML = icon('logout') + 'Log out';
  $('#logoutBtn').onclick = () => Auth.logout();
  $('#searchIc').innerHTML = icon('search', 18);
  $('#menuBtn').innerHTML = icon('menu');
  const toggle = (open) => { $('#sidebar').classList.toggle('open', open); $('#sideBackdrop').classList.toggle('open', open); };
  $('#menuBtn').onclick = () => toggle(true);
  $('#sideBackdrop').onclick = () => toggle(false);
  $('#sideNav').addEventListener('click', () => toggle(false));
  $('#topSearch').addEventListener('keydown', async (e) => {
    if (e.key !== 'Enter') return;
    const term = e.target.value.trim().toLowerCase();
    const a = (await loadAirports()).find((x) => x.city.toLowerCase().includes(term) || x.iata_code.toLowerCase() === term);
    if (a) location.href = 'flights.html?to=' + a.iata_code;
    else toast('No city found for "' + e.target.value + '"', 'error');
  });
}

function renderMe() {
  $('#meAvatar').textContent = fmt.initials(me);
  $('#meName').textContent = `${me.first_name} ${me.last_name}`;
  $('#meEmail').textContent = me.email;
  $('#sidePoints').textContent = me.loyalty_points.toLocaleString();
  $('#sideTier').textContent = tierOf(me.loyalty_points).name + ' member';
}

async function refreshMe() {
  me = await api('/users/profile');
  renderMe();
}

const VIEWS = {};
async function route() {
  const id = (location.hash || '#overview').slice(1);
  const fn = VIEWS[id] || VIEWS.overview;
  $$('.side-link[data-view]').forEach((a) => a.classList.toggle('active', a.dataset.view === (VIEWS[id] ? id : 'overview')));
  view().innerHTML = '<div class="spinner"></div>';
  try {
    await fn();
    view().firstElementChild?.classList.add('view');
  } catch (e) {
    view().innerHTML = `<div class="panel empty">${esc(e.message)}</div>`;
  }
  scrollTo({ top: 0 });
}

/* ---------------- OVERVIEW ---------------- */
VIEWS.overview = async () => {
  const [{ stats, nextTrip }, popular, airports, favs] = await Promise.all([
    api('/users/overview'), api('/flights/popular'), loadAirports(), api('/users/favorites'),
  ]);
  const favIds = new Set(favs.map((f) => f.airport_id));
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  view().innerHTML = `
  <div>
    <div class="ov-grid">
      <section class="welcome">
        <span class="cloud" style="width:180px;height:60px;left:8%;top:60%"></span>
        <span class="cloud" style="width:240px;height:70px;right:20%;top:30%"></span>
        <h2>${greet}, ${esc(me.first_name)}!</h2>
        <p>Where would you like to go next?</p>
        <img src="img/plane-top.svg" alt="">
        <form class="quick-search" id="quickSearch">
          <div class="qs-tabs">
            <button type="button" class="qs-tab active" data-mode="flight">${icon('plane', 16)} Flight</button>
            <button type="button" class="qs-tab" data-mode="hotel">${icon('hotel', 16)} Hotel</button>
          </div>
          <div class="field"><label>Destination</label><select id="qsTo">${airports.map((a) => `<option value="${a.iata_code}" ${a.iata_code === 'BKK' ? 'selected' : ''}>${esc(a.city)}</option>`).join('')}</select></div>
          <div class="field"><label>Date</label><input type="date" id="qsDate" value="${fmt.isoDate(new Date(Date.now() + 2 * 86400000))}"></div>
          <button class="btn btn-blue" type="submit">${icon('search', 16)} Search</button>
        </form>
      </section>
      <div class="stat-grid">
        ${statCard('ticket', '#2563ff', stats.active_bookings, 'Active bookings')}
        ${statCard('globe', '#10b981', stats.countries, 'Countries visited')}
        ${statCard('wallet', '#ff6b1a', fmt.money(stats.total_spent), 'Total spent')}
        ${statCard('gift', '#a855f7', stats.loyalty_points.toLocaleString(), 'Loyalty points')}
      </div>
    </div>

    ${nextTrip ? nextTripCard(nextTrip) : `
      <div class="panel" style="margin-top:22px;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap">
        <div><h3 style="margin:0">No upcoming trips</h3><p class="muted">Your next adventure is a few clicks away.</p></div>
        <a href="flights.html" class="btn btn-primary">Find a flight</a></div>`}

    <section class="panel" style="margin-top:22px">
      <h3>Travelers Spot</h3>
      <div class="spot-tabs" id="spotTabs">
        ${['Popular', 'Asia', 'Europe', 'North America', 'Oceania', 'Africa'].map((t, i) => `<button class="chip ${i ? '' : 'active'}" data-t="${t}">${t}</button>`).join('')}
      </div>
      <div class="spot-grid" id="spotGrid"></div>
    </section>
  </div>`;

  // quick search
  let mode = 'flight';
  $$('.qs-tab').forEach((b) => b.onclick = () => { mode = b.dataset.mode; $$('.qs-tab').forEach((x) => x.classList.toggle('active', x === b)); });
  $('#quickSearch').onsubmit = (e) => {
    e.preventDefault();
    const to = $('#qsTo').value, date = $('#qsDate').value;
    location.href = mode === 'flight' ? `flights.html?to=${to}&date=${date}`
      : `hotels.html?city=${to}&check_in=${date}&check_out=${fmt.isoDate(new Date(new Date(date).getTime() + 3 * 86400000))}`;
  };

  // travelers spot
  const popularIds = popular.map((p) => p.airport_id);
  const showSpots = (tab) => {
    const list = tab === 'Popular'
      ? popularIds.map((id) => airports.find((a) => a.airport_id === id)).filter(Boolean)
      : airports.filter((a) => a.continent === tab);
    $('#spotGrid').innerHTML = list.slice(0, 8).map((a) => `
      <div class="spot" data-tilt data-code="${a.iata_code}">
        ${cityImg(a.image_url, a.city)}
        <button class="fav-btn ${favIds.has(a.airport_id) ? 'on' : ''}" data-fav="${a.airport_id}" aria-label="Favourite">${icon('heart', 18)}</button>
        <div class="spot-info"><b>${esc(a.city)}</b><small>${esc(a.country)}</small></div>
      </div>`).join('') || '<p class="muted">No cities here yet.</p>';
    initTilt('.spot', 8);
  };
  showSpots('Popular');
  $$('#spotTabs .chip').forEach((c) => c.onclick = () => { $$('#spotTabs .chip').forEach((x) => x.classList.toggle('active', x === c)); showSpots(c.dataset.t); });
  $('#spotGrid').onclick = async (e) => {
    const fav = e.target.closest('[data-fav]');
    if (fav) {
      const id = Number(fav.dataset.fav);
      const on = !favIds.has(id);
      try {
        if (on) { await api('/users/favorites', { method: 'POST', body: { airport_id: id } }); favIds.add(id); }
        else { await api('/users/favorites/' + id, { method: 'DELETE' }); favIds.delete(id); }
        fav.classList.toggle('on', on);
        toast(on ? 'Added to favourites ♥' : 'Removed from favourites');
      } catch (err) { toast(err.message, 'error'); }
      return;
    }
    const spot = e.target.closest('.spot');
    if (spot) location.href = 'flights.html?to=' + spot.dataset.code;
  };
};

function statCard(ic, color, value, label) {
  return `<div class="stat"><div class="s-ic" style="background:color-mix(in srgb, ${color} 14%, white);color:${color}">${icon(ic)}</div>
    <strong>${value}</strong><small>${label}</small></div>`;
}

function nextTripCard(t) {
  const days = Math.max(0, Math.ceil((new Date(t.departure_datetime.replace(' ', 'T')) - Date.now()) / 86400000));
  return `
  <section class="next-trip">
    <div class="nt-main">
      <span class="badge" style="background:rgba(255,255,255,.15);color:#fff">Next trip · ${t.booking_reference}</span>
      <div class="route">
        <div><strong>${t.origin_code}</strong><small>${esc(t.origin_city)}</small></div>
        <div class="line"><span>✈</span></div>
        <div><strong>${t.destination_code}</strong><small>${esc(t.destination_city)}</small></div>
      </div>
      <div class="nt-facts">
        <div><small>Flight</small><b>${t.flight_number}</b></div>
        <div><small>Departs</small><b>${fmt.dayShort(t.departure_datetime)} ${fmt.time(t.departure_datetime)}</b></div>
        <div><small>Seats</small><b>${t.seats}</b></div>
        <div><small>Gate</small><b>T${t.terminal} · ${t.gate}</b></div>
        <div><small>Aircraft</small><b>${esc(t.aircraft_model)}</b></div>
      </div>
    </div>
    <div class="nt-side">
      <div class="countdown"><strong>${days}</strong><span>day${days === 1 ? '' : 's'} to go</span></div>
      <button class="btn btn-orange btn-sm" style="margin-top:12px" onclick="showTicket('${t.booking_reference}')">View ticket</button>
    </div>
  </section>`;
}

/* ---------------- MY BOOKINGS ---------------- */
VIEWS.bookings = async () => {
  const bookings = await api('/bookings');
  const now = new Date();
  const when = (b) => b.flight ? b.flight.departure_datetime : b.stay ? b.stay.check_in_date + ' 00:00:00' : b.created_at;
  const isUpcoming = (b) => b.status === 'Confirmed' && new Date(when(b).replace(' ', 'T')) > now;
  const groups = {
    All: bookings,
    Upcoming: bookings.filter(isUpcoming),
    Completed: bookings.filter((b) => b.status === 'Completed' || (b.status === 'Confirmed' && !isUpcoming(b))),
    Cancelled: bookings.filter((b) => b.status === 'Cancelled'),
  };

  view().innerHTML = `
  <div>
    <h1 class="view-title">My Booking</h1>
    <p class="view-sub">${bookings.length} booking${bookings.length === 1 ? '' : 's'} — flights and hotel stays</p>
    <div class="tabs" id="bkTabs">${Object.entries(groups).map(([k, v], i) => `<button class="chip ${i ? '' : 'active'}" data-k="${k}">${k} (${v.length})</button>`).join('')}</div>
    <div id="bkList"></div>
  </div>`;

  const statusBadge = (s) => `<span class="badge ${{ Confirmed: 'badge-green', Completed: 'badge-blue', Cancelled: 'badge-red' }[s] || 'badge-gray'}">${s}</span>`;
  const renderList = (k) => {
    const list = groups[k];
    $('#bkList').innerHTML = list.map((b) => {
      const canCancel = isUpcoming(b);
      if (b.flight) {
        const f = b.flight;
        return `<article class="bk">
          <div class="bk-thumb">${cityImg(f.destination_image, f.destination_city)}</div>
          <div>
            <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap">${airlineBadge(f.airline_code, f.airline_color, 28)}<h4>${esc(f.origin_city)} → ${esc(f.destination_city)}</h4>${statusBadge(b.status)}</div>
            <div class="bk-meta">
              <span>${icon('plane', 14)} ${f.flight_number}</span>
              <span>${icon('calendar', 14)} ${fmt.dayShort(f.departure_datetime)} · ${fmt.time(f.departure_datetime)}</span>
              <span>${icon('seat', 14)} ${b.seats ? b.seats.seats : '-'}</span>
              <span>${icon('users', 14)} ${b.passenger_count} passenger${b.passenger_count > 1 ? 's' : ''}</span>
            </div>
          </div>
          <div class="bk-side"><small class="muted">Ref ${b.booking_reference}</small><strong>${fmt.money(b.total_amount)}</strong>
            <div class="bk-actions"><button class="btn btn-ghost btn-sm" onclick="showTicket('${b.booking_reference}')">View ticket</button>
            ${canCancel ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.booking_id}, '${b.booking_reference}')">Cancel</button>` : ''}</div></div>
        </article>`;
      }
      const s = b.stay;
      return `<article class="bk">
        <div class="bk-thumb">${s ? cityImg(s.image_url, s.hotel_name) : icon('hotel', 32)}</div>
        <div>
          <div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><h4>${esc(s?.hotel_name || 'Hotel')}</h4>${statusBadge(b.status)}</div>
          <div class="bk-meta">
            <span>${icon('pin', 14)} ${esc(s?.city)}, ${esc(s?.country)}</span>
            <span>${icon('calendar', 14)} ${s ? `${fmt.date(s.check_in_date + ' 00:00')} → ${fmt.date(s.check_out_date + ' 00:00')}` : ''}</span>
            <span>${icon('hotel', 14)} ${esc(s?.type_name)} · ${s?.nights} night${s?.nights > 1 ? 's' : ''}</span>
          </div>
        </div>
        <div class="bk-side"><small class="muted">Ref ${b.booking_reference}</small><strong>${fmt.money(b.total_amount)}</strong>
          <div class="bk-actions"><button class="btn btn-ghost btn-sm" onclick="showTicket('${b.booking_reference}')">Details</button>
          ${canCancel ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.booking_id}, '${b.booking_reference}')">Cancel</button>` : ''}</div></div>
      </article>`;
    }).join('') || `<div class="panel empty">${icon('ticket', 64)}<p>Nothing here yet.</p><a href="flights.html" class="btn btn-primary" style="margin-top:12px">Book a flight</a></div>`;
  };
  renderList('All');
  $$('#bkTabs .chip').forEach((c) => c.onclick = () => { $$('#bkTabs .chip').forEach((x) => x.classList.toggle('active', x === c)); renderList(c.dataset.k); });
};

async function showTicket(ref) {
  const { booking, tickets, flight, stay, payments } = await api('/bookings/' + ref);
  const pay = payments[0];
  let body = '';
  if (flight) {
    body = tickets.map((t) => `
      <div class="eticket">
        <div class="et-top">
          <div class="et-route"><strong>${flight.origin_code}</strong><span style="color:var(--orange)">✈</span><strong>${flight.destination_code}</strong></div>
          <div style="text-align:right"><small style="color:#b8bdf0">E-ticket</small><br><b>${t.ticket_number}</b></div>
        </div>
        <div class="et-body">
          <div><small>Passenger</small><b>${esc(t.passenger_first_name)} ${esc(t.passenger_last_name)}</b></div>
          <div><small>Flight</small><b>${flight.flight_number}</b></div>
          <div><small>Seat</small><b>${t.seat_number} · ${t.seat_class}</b></div>
          <div><small>Status</small><b>${t.status}</b></div>
          <div><small>Departure</small><b>${fmt.dayShort(flight.departure_datetime)} ${fmt.time(flight.departure_datetime)}</b></div>
          <div><small>Arrival</small><b>${fmt.time(flight.arrival_datetime)}</b></div>
          <div><small>Terminal · Gate</small><b>T${flight.terminal} · ${flight.gate}</b></div>
          <div><small>Meal</small><b>${t.meal_preference}</b></div>
        </div>
        <div class="et-bar"></div>
      </div>`).join('');
  } else if (stay) {
    body = `<div class="eticket"><div class="et-top"><b>${esc(stay.hotel_name)}</b><span>${'★'.repeat(stay.star_rating)}</span></div>
      <div class="et-body">
        <div><small>Room</small><b>${esc(stay.type_name)}</b></div><div><small>Bed</small><b>${esc(stay.bed_type)}</b></div>
        <div><small>Check-in</small><b>${fmt.date(stay.check_in_date + ' 00:00')}</b></div><div><small>Check-out</small><b>${fmt.date(stay.check_out_date + ' 00:00')}</b></div>
        <div><small>Rooms</small><b>${stay.rooms_booked}</b></div><div><small>Guests</small><b>${stay.guests}</b></div>
        <div><small>Nights</small><b>${stay.nights}</b></div><div><small>Address</small><b style="white-space:normal">${esc(stay.address)}</b></div>
      </div></div>`;
  }
  openModal(`
    <div class="modal-head"><div><h2 style="color:var(--navy)">Booking ${booking.booking_reference}</h2>
      <p class="muted">${booking.booking_type} · ${booking.status} · booked ${fmt.date(booking.created_at)}</p></div>
      <button class="modal-close" data-close>×</button></div>
    ${body}
    ${pay ? `<p class="note">Payment ${pay.transaction_ref}: ${fmt.money(pay.amount)} by ${pay.payment_method}${pay.card_last_four ? ' •••• ' + pay.card_last_four : ''} — <b>${pay.status}</b></p>` : ''}
    <button class="btn btn-ghost btn-sm" style="margin-top:14px" onclick="window.print()">Print</button>`, { width: 720 });
}

async function cancelBooking(id, ref) {
  const m = openModal(`
    <div class="modal-head"><h2 style="color:var(--navy)">Cancel booking ${ref}?</h2><button class="modal-close" data-close>×</button></div>
    <p class="muted">Your seats or room will be released and the payment refunded. This cannot be undone.</p>
    <div style="display:flex;gap:10px;margin-top:20px;justify-content:flex-end">
      <button class="btn btn-ghost" data-close>Keep booking</button>
      <button class="btn btn-danger" id="confirmCancel">Yes, cancel</button>
    </div>`, { width: 480 });
  $('#confirmCancel', m).onclick = async () => {
    try {
      await api(`/bookings/${id}/cancel`, { method: 'POST' });
      closeModal();
      toast('Booking cancelled and refunded', 'success');
      await refreshMe();
      route();
    } catch (e) { toast(e.message, 'error'); }
  };
}

/* ---------------- FAVORITES ---------------- */
VIEWS.favorites = async () => {
  const favs = await api('/users/favorites');
  view().innerHTML = `
  <div>
    <h1 class="view-title">Favorite</h1>
    <p class="view-sub">Destinations you saved. Tap the heart on any city to add more.</p>
    <div class="spot-grid">${favs.map((f) => `
      <div class="spot" data-tilt style="height:280px">
        ${cityImg(f.image_url, f.city)}
        <button class="fav-btn on" data-remove="${f.airport_id}" aria-label="Remove">${icon('heart', 18)}</button>
        <div class="spot-info"><b>${esc(f.city)}</b><small>${esc(f.country)} · ${f.hotel_count} hotel${f.hotel_count === 1 ? '' : 's'}</small>
          <div style="display:flex;gap:6px;margin-top:10px">
            <a class="btn btn-sm" style="background:#fff;color:var(--navy)" href="flights.html?to=${f.iata_code}">Flights ${f.cheapest_fare ? 'from ' + fmt.money(f.cheapest_fare) : ''}</a>
            ${f.hotel_count ? `<a class="btn btn-sm" style="background:rgba(255,255,255,.2);color:#fff" href="hotels.html?city=${f.iata_code}">Hotels</a>` : ''}
          </div></div>
      </div>`).join('') || `<div class="panel empty" style="grid-column:1/-1">${icon('heart', 64)}<p>No favourites yet. Save cities from the Overview page.</p></div>`}
    </div>
  </div>`;
  initTilt('.spot', 6);
  $$('[data-remove]').forEach((b) => b.onclick = async () => {
    await api('/users/favorites/' + b.dataset.remove, { method: 'DELETE' });
    toast('Removed from favourites');
    route();
  });
};

/* ---------------- PAYMENTS ---------------- */
VIEWS.payments = async () => {
  const rows = await api('/users/payments');
  const paid = rows.filter((r) => r.status === 'Paid').reduce((s, r) => s + r.amount, 0);
  const refunded = rows.filter((r) => r.status === 'Refunded').reduce((s, r) => s + r.amount, 0);
  view().innerHTML = `
  <div>
    <h1 class="view-title">Payment</h1>
    <p class="view-sub">Every payment and refund on your account.</p>
    <div class="stat-grid" style="grid-template-columns:repeat(3,1fr);margin-bottom:22px">
      ${statCard('wallet', '#2563ff', fmt.money(paid), 'Total paid')}
      ${statCard('check', '#10b981', rows.length, 'Transactions')}
      ${statCard('logout', '#ef4444', fmt.money(refunded), 'Refunded')}
    </div>
    <div class="panel table-wrap">
      <table>
        <thead><tr><th>Date</th><th>Transaction</th><th>Booking</th><th>Type</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>${rows.map((r) => `<tr>
          <td>${fmt.date(r.paid_at)}</td><td>${r.transaction_ref}</td><td><a href="#" onclick="showTicket('${r.booking_reference}');return false" style="color:var(--blue);font-weight:600">${r.booking_reference}</a></td>
          <td>${r.booking_type}</td><td>${r.payment_method}${r.card_last_four ? ' •••• ' + r.card_last_four : ''}</td>
          <td><b>${fmt.money(r.amount)}</b></td>
          <td><span class="badge ${r.status === 'Paid' ? 'badge-green' : r.status === 'Refunded' ? 'badge-orange' : 'badge-red'}">${r.status}</span></td></tr>`).join('')
          || '<tr><td colspan="7" class="empty">No payments yet</td></tr>'}</tbody>
      </table>
    </div>
  </div>`;
};

/* ---------------- PROFILE ---------------- */
VIEWS.profile = async () => {
  await refreshMe();
  const v = (k) => esc(me[k] ?? '');
  const sel = (k, opts) => opts.map((o) => `<option ${me[k] === o ? 'selected' : ''}>${o}</option>`).join('');
  view().innerHTML = `
  <div>
    <h1 class="view-title">Personal details</h1>
    <p class="view-sub">Saved details are filled in automatically when you book. Member since ${fmt.date(me.created_at)}.</p>
    <form id="profileForm">
      <section class="panel">
        <h3>${icon('user', 18)} About you</h3>
        <div class="form-grid">
          <div class="field"><label>First name</label><input name="first_name" value="${v('first_name')}" required></div>
          <div class="field"><label>Last name</label><input name="last_name" value="${v('last_name')}" required></div>
          <div class="field"><label>Email (login)</label><input value="${v('email')}" disabled></div>
          <div class="field"><label>Phone</label><input name="phone" value="${v('phone')}"></div>
          <div class="field"><label>Date of birth</label><input type="date" name="date_of_birth" value="${v('date_of_birth')}"></div>
          <div class="field"><label>Gender</label><select name="gender"><option value="">—</option>${sel('gender', ['Male', 'Female', 'Other'])}</select></div>
        </div>
      </section>
      <section class="panel">
        <h3>${icon('idcard', 18)} Travel document</h3>
        <div class="form-grid">
          <div class="field"><label>Nationality</label><input name="nationality" value="${v('nationality')}"></div>
          <div class="field"><label>Passport number</label><input name="passport_number" value="${v('passport_number')}"></div>
          <div class="field"><label>Passport expiry</label><input type="date" name="passport_expiry" value="${v('passport_expiry')}"></div>
        </div>
      </section>
      <section class="panel">
        <h3>${icon('pin', 18)} Address</h3>
        <div class="form-grid">
          <div class="field full"><label>Street address</label><input name="address" value="${v('address')}"></div>
          <div class="field"><label>City</label><input name="city" value="${v('city')}"></div>
          <div class="field"><label>Country</label><input name="country" value="${v('country')}"></div>
        </div>
      </section>
      <div style="margin-top:22px;display:flex;gap:10px"><button class="btn btn-primary" type="submit">Save changes</button></div>
    </form>
  </div>`;
  $('#profileForm').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/users/profile', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) });
      await refreshMe();
      Auth.save(Auth.token, { ...Auth.user, first_name: me.first_name, last_name: me.last_name });
      toast('Profile saved', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
};

/* ---------------- REWARDS ---------------- */
VIEWS.rewards = async () => {
  await refreshMe();
  const pts = me.loyalty_points;
  const tier = tierOf(pts);
  const next = TIERS[TIERS.indexOf(tier) + 1];
  const pct = next ? ((pts - tier.min) / (next.min - tier.min)) * 100 : 100;
  view().innerHTML = `
  <div>
    <h1 class="view-title">Rewards</h1>
    <p class="view-sub">Every $1 you pay earns 1 point — added automatically by a database trigger.</p>
    <section class="tier-card">
      <span class="tier">${tier.name} member</span>
      <strong>${pts.toLocaleString()}</strong><span>points</span>
      <div class="progress"><i style="width:0" id="bar"></i></div>
      <small>${next ? `${(next.min - pts).toLocaleString()} points to ${next.name}` : 'Top tier reached — thank you for flying with us!'}</small>
    </section>
    <div class="tier-row">${TIERS.map((t) => `
      <div class="tier-step ${t === tier ? 'current' : ''}"><h4>${t.name}</h4><small class="muted">${t.min.toLocaleString()}+ points</small>
        <ul>${t.perks.map((p) => `<li>${p}</li>`).join('')}</ul></div>`).join('')}
    </div>
  </div>`;
  requestAnimationFrame(() => setTimeout(() => { $('#bar').style.width = pct + '%'; }, 50));
};

/* ---------------- HELP ---------------- */
VIEWS.help = async () => {
  const faq = [
    ['How do I choose my seat?', 'Open any flight from the search page. The plane map shows every seat: blue seats are free, red seats are taken. Click a blue seat — it turns green — then fill in the passenger details.'],
    ['Can two people book the same seat?', 'No. The tickets table has a UNIQUE key on (flight, active seat), so the database itself rejects a second booking of the same seat, even if two people click at the same moment.'],
    ['How do I cancel a booking?', 'Go to My Booking, find an upcoming trip and press Cancel. The seats are released, the payment is marked refunded and the loyalty points are taken back.'],
    ['How are loyalty points calculated?', 'A trigger on the payments table adds 1 point per dollar when a payment is made, and removes them again on refund.'],
    ['Is my card stored?', 'No. Only the last four digits are kept, and this demo never charges anything.'],
  ];
  view().innerHTML = `
  <div>
    <h1 class="view-title">Help</h1>
    <p class="view-sub">Answers to common questions. Still stuck? Email support@skyvoyage.test</p>
    ${faq.map(([q, a], i) => `<details ${i ? '' : 'open'}><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </div>`;
};

/* ---------------- SETTINGS ---------------- */
VIEWS.settings = async () => {
  view().innerHTML = `
  <div>
    <h1 class="view-title">Setting</h1>
    <p class="view-sub">Security and account.</p>
    <section class="panel" style="max-width:560px">
      <h3>${icon('shield', 18)} Change password</h3>
      <form id="pwForm" style="display:grid;gap:14px">
        <div class="field"><label>Current password</label><input type="password" name="current_password" required autocomplete="current-password"></div>
        <div class="field"><label>New password</label><input type="password" name="new_password" minlength="6" required autocomplete="new-password"></div>
        <button class="btn btn-primary" type="submit" style="justify-self:start">Update password</button>
      </form>
    </section>
    <section class="panel" style="max-width:560px">
      <h3>${icon('logout', 18)} Session</h3>
      <p class="muted" style="margin-bottom:14px">Log out of SkyVoyage on this device.</p>
      <button class="btn btn-danger" onclick="Auth.logout()">Log out</button>
    </section>
  </div>`;
  $('#pwForm').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api('/users/password', { method: 'PUT', body: Object.fromEntries(new FormData(e.target)) });
      e.target.reset();
      toast('Password changed', 'success');
    } catch (err) { toast(err.message, 'error'); }
  };
};

/* ---------------- start ---------------- */
document.addEventListener('DOMContentLoaded', async () => {
  renderShell();
  try { await refreshMe(); } catch { return; }
  addEventListener('hashchange', route);
  route();
});
