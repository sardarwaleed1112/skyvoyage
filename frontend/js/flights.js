/* Flight search results page */
const params = new URLSearchParams(location.search);
let allFlights = [];
let related = null;   // suggestions sent by the API when nothing matched
let sort = 'departure';
let timeFilter = 'all';

function readForm() {
  return {
    from: $('#from').value, to: $('#to').value, date: $('#date').value,
    passengers: $('#passengers').value || 1, cabin: $('#cabin').value, sort,
  };
}

function writeUrl(q) {
  const clean = Object.fromEntries(Object.entries(q).filter(([, v]) => v));
  history.replaceState(null, '', 'flights.html?' + new URLSearchParams(clean));
}

async function search() {
  const q = readForm();
  writeUrl(q);
  $('#results').innerHTML = '<div class="spinner"></div>';
  try {
    const data = await api('/flights/search?' + new URLSearchParams(q));
    allFlights = data.flights;
    related = data.related;
    renderDates(data.otherDates, q.date);
    renderAirlines();
    render();
  } catch (e) {
    $('#results').innerHTML = `<div class="card empty">${esc(e.message)}</div>`;
  }
}

function renderDates(dates, active) {
  const strip = $('#dateStrip');
  if (!dates?.length) { strip.innerHTML = ''; return; }
  strip.innerHTML = [...dates].sort((a, b) => a.date.localeCompare(b.date)).map((d) => `
    <button class="date-pill ${d.date === active ? 'active' : ''}" data-date="${d.date}">
      <small>${fmt.dayShort(d.date + ' 00:00')}</small><b>${fmt.money(d.from_price)}</b>
    </button>`).join('');
  $$('.date-pill', strip).forEach((b) => b.onclick = () => { $('#date').value = b.dataset.date; search(); });
}

function renderAirlines() {
  const airlines = [...new Map(allFlights.map((f) => [f.airline_code, f])).values()];
  $('#airlineList').innerHTML = airlines.map((f) => `
    <label><input type="checkbox" value="${f.airline_code}" checked> ${airlineBadge(f.airline_code, f.airline_color, 24)} ${esc(f.airline_name)}</label>`).join('')
    || '<span class="muted">—</span>';
  $$('#airlineList input').forEach((c) => c.onchange = render);
}

function matchesTime(f) {
  const h = Number(fmt.time(f.departure_datetime).slice(0, 2));
  if (timeFilter === 'morning') return h >= 5 && h < 12;
  if (timeFilter === 'afternoon') return h >= 12 && h < 18;
  if (timeFilter === 'night') return h >= 18 || h < 5;
  return true;
}

function render() {
  const q = readForm();
  const checked = new Set($$('#airlineList input:checked').map((c) => c.value));
  const list = allFlights.filter((f) => checked.has(f.airline_code) && matchesTime(f));
  const fromCity = $('#from').selectedOptions[0]?.textContent || 'Anywhere';
  const toCity = $('#to').selectedOptions[0]?.textContent || 'anywhere';
  $('#resultTitle').textContent = `${q.from ? fromCity : 'Anywhere'} → ${q.to ? toCity : 'Anywhere'}`;
  $('#resultCount').textContent = `${list.length} flight${list.length === 1 ? '' : 's'}${q.date ? ' on ' + fmt.date(q.date + ' 00:00') : ''}`;

  if (!list.length) {
    $('#results').innerHTML = `<div class="card empty">${icon('plane', 64)}<p><b>No flights found</b></p>
      <p>${q.date && $('#dateStrip').children.length ? 'Try one of the dates above.' : 'Try another date or route — or clear the date to see every upcoming flight.'}</p></div>`
      + relatedHtml(q);
    return;
  }

  $('#results').innerHTML = list.map((f, i) => flightCard(f, q, i)).join('');
}

function flightCard(f, q, i = 0) {
  return `
    <article class="card flight-card" style="animation-delay:${Math.min(i, 10) * 50}ms">
      <div class="fc-airline">
        ${airlineBadge(f.airline_code, f.airline_color)}
        <div><b>${esc(f.airline_name)}</b><small>${f.flight_number} · ${esc(f.aircraft_model)}</small></div>
      </div>
      <div>
        <div class="fc-route">
          <div class="fc-time"><strong>${fmt.time(f.departure_datetime)}</strong><small>${f.origin_code} · ${fmt.dayShort(f.departure_datetime)}</small></div>
          <div class="fc-line"><span>${icon('plane', 14)} ${fmt.duration(f.duration_minutes)} · Non-stop</span></div>
          <div class="fc-time right"><strong>${fmt.time(f.arrival_datetime)}</strong><small>${f.destination_code} · ${fmt.dayShort(f.arrival_datetime)}</small></div>
        </div>
        <div class="fc-extra">
          <span class="badge ${f.seats_left < 30 ? 'badge-red' : 'badge-green'}">${icon('seat', 13)} ${f.seats_left} ${q.cabin} seats left</span>
          ${f.has_wifi ? `<span class="badge badge-blue">${icon('wifi', 13)} Wi-Fi</span>` : ''}
          ${f.has_entertainment ? `<span class="badge badge-gray">${icon('tv', 13)} Entertainment</span>` : ''}
          <span class="badge badge-orange">${icon('star', 13)} ${f.airline_rating}</span>
        </div>
      </div>
      <div class="fc-price">
        <div><small>${q.cabin} per person</small><strong>${fmt.money(f.price)}</strong></div>
        <a class="btn btn-primary btn-sm" href="booking.html?flight=${f.flight_id}&passengers=${q.passengers}&cabin=${q.cabin}">Select seats ${icon('arrow', 16)}</a>
      </div>
    </article>`;
}

// "No flights found" is followed by connecting flights and nearby alternatives
function relatedHtml(q) {
  if (!related) return '';
  const city = (sel) => ($(sel).selectedOptions[0]?.textContent || '').replace(/ \(.*/, '');
  let html = '';
  if (related.connections.length) {
    html += `<h3 class="related-title">${icon('swap', 18)} Connecting flights · 1 stop</h3>` + related.connections.map((c, i) => `
      <article class="card flight-card" style="animation-delay:${i * 60}ms">
        <div class="fc-airline">
          <div class="badge-pair">${airlineBadge(c.leg1_airline, c.leg1_color, 38)}${airlineBadge(c.leg2_airline, c.leg2_color, 38)}</div>
          <div><b>${c.leg1_airline === c.leg2_airline ? esc(c.leg1_airline_name) : 'Two airlines'}</b><small>${c.leg1_number} + ${c.leg2_number}</small></div>
        </div>
        <div>
          <div class="fc-route">
            <div class="fc-time"><strong>${fmt.time(c.departure_datetime)}</strong><small>${c.origin_code} · ${fmt.dayShort(c.departure_datetime)}</small></div>
            <div class="fc-line"><span>${icon('plane', 14)} ${fmt.duration(c.total_minutes)} · via ${c.via_code}</span></div>
            <div class="fc-time right"><strong>${fmt.time(c.arrival_datetime)}</strong><small>${c.destination_code} · ${fmt.dayShort(c.arrival_datetime)}</small></div>
          </div>
          <div class="fc-extra"><span class="badge badge-orange">${icon('clock', 13)} ${fmt.duration(c.layover_minutes)} layover in ${esc(c.via_city)}</span></div>
        </div>
        <div class="fc-price">
          <div><small>${q.cabin} both legs</small><strong>${fmt.money(c.price)}</strong></div>
          <div class="leg-btns">
            <a class="btn btn-primary btn-sm" href="booking.html?flight=${c.leg1_id}&passengers=${q.passengers}&cabin=${q.cabin}">Leg 1 seats</a>
            <a class="btn btn-ghost btn-sm" href="booking.html?flight=${c.leg2_id}&passengers=${q.passengers}&cabin=${q.cabin}">Leg 2 seats</a>
          </div>
        </div>
      </article>`).join('');
  }
  if (related.fromOrigin.length) html += `<h3 class="related-title">${icon('plane', 18)} Other flights from ${esc(city('#from'))}</h3>` + related.fromOrigin.map((f, i) => flightCard(f, q, i)).join('');
  if (related.toDestination.length) html += `<h3 class="related-title">${icon('pin', 18)} Other flights to ${esc(city('#to'))}</h3>` + related.toDestination.map((f, i) => flightCard(f, q, i)).join('');
  return html;
}

document.addEventListener('DOMContentLoaded', async () => {
  $('#swap').innerHTML = icon('swap', 15);
  $('#date').min = fmt.isoDate(new Date());
  $('#date').value = params.get('date') || '';
  $('#passengers').value = params.get('passengers') || 1;
  $('#cabin').value = params.get('cabin') || 'Economy';
  await Promise.all([
    fillAirportSelect($('#from'), 'Anywhere', params.get('from')),
    fillAirportSelect($('#to'), 'Anywhere', params.get('to')),
  ]);

  $('#searchForm').addEventListener('submit', (e) => { e.preventDefault(); search(); });
  $('#swap').onclick = () => { [$('#from').value, $('#to').value] = [$('#to').value, $('#from').value]; search(); };
  $$('#sortChips .chip').forEach((c) => c.onclick = () => {
    $$('#sortChips .chip').forEach((x) => x.classList.toggle('active', x === c));
    sort = c.dataset.sort; search();
  });
  $$('#timeChips .chip').forEach((c) => c.onclick = () => {
    $$('#timeChips .chip').forEach((x) => x.classList.toggle('active', x === c));
    timeFilter = c.dataset.time; render();
  });
  search();
});
