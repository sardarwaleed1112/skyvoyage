/* Hotel search + room booking modal */
const hq = new URLSearchParams(location.search);
const nightsBetween = (a, b) => Math.round((new Date(b) - new Date(a)) / 86400000);

function dates() { return { check_in: $('#checkIn').value, check_out: $('#checkOut').value }; }

async function searchHotels() {
  const { check_in, check_out } = dates();
  if (nightsBetween(check_in, check_out) < 1) return toast('Check-out must be after check-in', 'error');
  const city = $('#city').value;
  history.replaceState(null, '', 'hotels.html?' + new URLSearchParams({ city, check_in, check_out, guests: $('#guests').value }));
  $('#hotelGrid').innerHTML = '<div class="spinner"></div>';
  try {
    const hotels = await api('/hotels?' + new URLSearchParams({ city, check_in, check_out }));
    $('#hotelTitle').textContent = city ? `Hotels in ${$('#city').selectedOptions[0].textContent.replace(/ \(.*/, '')}` : 'All hotels';
    $('#hotelCount').textContent = `${hotels.length} hotel${hotels.length === 1 ? '' : 's'} · ${nightsBetween(check_in, check_out)} night(s)`;
    $('#hotelGrid').innerHTML = hotels.map((h, i) => `
      <article class="card hotel-card" data-tilt style="animation-delay:${i * 60}ms">
        <div class="hotel-img">${cityImg(h.image_url, h.hotel_name)}<span class="h-rating">${h.guest_rating}</span></div>
        <div class="hotel-body">
          <span class="stars-sm">${'★'.repeat(h.star_rating)}</span>
          <h3>${esc(h.hotel_name)}</h3>
          <p class="muted">${icon('pin', 14)} ${esc(h.city)}, ${esc(h.country)}</p>
          <div class="amenities">${(h.amenities || '').split(',').slice(0, 4).map((a) => `<span>${esc(a)}</span>`).join('')}</div>
          <div class="hotel-foot">
            <div><small class="muted">from</small> <strong>${fmt.money(h.price_from)}</strong><small class="muted">/night</small></div>
            <button class="btn btn-primary btn-sm" data-hotel="${h.hotel_id}" ${h.rooms_left > 0 ? '' : 'disabled'}>${h.rooms_left > 0 ? 'View rooms' : 'Sold out'}</button>
          </div>
        </div>
      </article>`).join('') || '<div class="card empty" style="grid-column:1/-1">No hotels in this city yet.</div>';
    initTilt('.hotel-card', 6);
    $$('[data-hotel]').forEach((b) => b.onclick = () => openHotel(b.dataset.hotel));
  } catch (e) { $('#hotelGrid').innerHTML = `<div class="card empty">${esc(e.message)}</div>`; }
}

async function openHotel(id) {
  const { check_in, check_out } = dates();
  const nights = nightsBetween(check_in, check_out);
  const { hotel, rooms } = await api(`/hotels/${id}?` + new URLSearchParams({ check_in, check_out }));
  let chosen = rooms.find((r) => r.rooms_left > 0);

  const modal = openModal(`
    <div class="modal-head"><div><span class="stars-sm" style="color:#f5a524">${'★'.repeat(hotel.star_rating)}</span>
      <h2 style="color:var(--navy)">${esc(hotel.hotel_name)}</h2><p class="muted">${esc(hotel.address)}</p></div>
      <button class="modal-close" data-close>×</button></div>
    <p>${esc(hotel.description)}</p>
    <p class="note" style="margin-top:6px">Check-in from ${hotel.check_in_time.slice(0, 5)} · check-out until ${hotel.check_out_time.slice(0, 5)} · ${fmt.date(check_in + ' 00:00')} → ${fmt.date(check_out + ' 00:00')} (${nights} night${nights > 1 ? 's' : ''})</p>
    <div class="room-list">${rooms.map((r) => `
      <div class="room ${r.rooms_left > 0 ? '' : 'soldout'} ${chosen && r.room_type_id === chosen.room_type_id ? 'active' : ''}" data-room="${r.room_type_id}">
        <div><b>${esc(r.type_name)}</b><br><small class="muted">${esc(r.bed_type)} · up to ${r.max_guests} guests · ${r.rooms_left > 0 ? `${r.rooms_left} left` : 'sold out'}</small></div>
        <div style="text-align:right"><strong>${fmt.money(r.price_per_night)}</strong><br><small class="muted">per night</small></div>
      </div>`).join('')}</div>
    ${Auth.token ? `
    <form id="roomForm" style="display:grid;gap:12px">
      <div class="form-grid">
        <div class="field"><label>Rooms</label><input type="number" id="rRooms" min="1" max="5" value="1"></div>
        <div class="field"><label>Guests</label><input type="number" id="rGuests" min="1" max="10" value="${$('#guests').value}"></div>
        <div class="field"><label>Payment</label><select id="rMethod"><option>Credit Card</option><option>Debit Card</option><option>PayPal</option></select></div>
        <div class="field"><label>Card number (demo)</label><input id="rCard" placeholder="4242 4242 4242 4242"></div>
      </div>
      <div class="total-row"><span class="muted" id="rCalc"></span><strong id="rTotal"></strong></div>
      <button class="btn btn-primary btn-block" type="submit">Book this room</button>
    </form>` : `<a class="btn btn-primary btn-block" href="login.html?next=${encodeURIComponent(location.pathname.split('/').pop() + location.search)}">Log in to book</a>`}
  `, { width: 680 });

  const recalc = () => {
    if (!chosen || !$('#rTotal')) return;
    const n = Number($('#rRooms').value || 1);
    $('#rCalc').textContent = `${fmt.money(chosen.price_per_night)} × ${nights} night(s) × ${n} room(s)`;
    $('#rTotal').textContent = fmt.money(chosen.price_per_night * nights * n);
  };
  $$('.room', modal).forEach((el) => el.onclick = () => {
    chosen = rooms.find((r) => r.room_type_id === Number(el.dataset.room));
    $$('.room', modal).forEach((x) => x.classList.toggle('active', x === el));
    recalc();
  });
  const form = $('#roomForm', modal);
  if (!form) return;
  $('#rRooms').oninput = recalc;
  $('#rMethod').onchange = () => { $('#rCard').disabled = !$('#rMethod').value.includes('Card'); };
  recalc();
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!chosen) return toast('Choose a room', 'error');
    try {
      const res = await api('/bookings/hotel', {
        method: 'POST',
        body: {
          room_type_id: chosen.room_type_id, check_in, check_out,
          rooms: Number($('#rRooms').value), guests: Number($('#rGuests').value),
          payment: { method: $('#rMethod').value, card_number: $('#rCard').value },
        },
      });
      openModal(`<div class="success"><div class="tick">${icon('check', 42)}</div>
        <h2 style="color:var(--navy)">Room booked!</h2><p class="muted">Booking reference</p>
        <div class="ref">${res.booking_reference}</div><p>${esc(hotel.hotel_name)} · paid ${fmt.money(res.total_amount)}</p>
        <a class="btn btn-primary" style="margin-top:18px" href="dashboard.html#bookings">View my bookings</a></div>`);
      searchHotels();
    } catch (err) { toast(err.message, 'error'); }
  };
}

document.addEventListener('DOMContentLoaded', async () => {
  const tomorrow = new Date(Date.now() + 86400000);
  $('#checkIn').min = fmt.isoDate(new Date());
  $('#checkIn').value = hq.get('check_in') || fmt.isoDate(tomorrow);
  $('#checkOut').value = hq.get('check_out') || fmt.isoDate(new Date(tomorrow.getTime() + 3 * 86400000));
  $('#guests').value = hq.get('guests') || 2;
  await fillAirportSelect($('#city'), 'All cities', hq.get('city'));
  $('#hotelForm').onsubmit = (e) => { e.preventDefault(); searchHotels(); };
  $('#city').onchange = searchHotels;
  searchHotels();
});
