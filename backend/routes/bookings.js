// Flight + hotel bookings for the logged-in user. Every booking is written
// inside a database TRANSACTION so a half-finished booking can never exist.
const router = require('../asyncRouter')();
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

const randomDigits = (n) => Array.from({ length: n }, () => Math.floor(Math.random() * 10)).join('');
const ticketNumber = () => '176' + randomDigits(10);
const transactionRef = () => 'TXN' + Date.now().toString().slice(-7) + randomDigits(3);

function checkPayment(payment = {}) {
  const methods = ['Credit Card', 'Debit Card', 'PayPal', 'Bank Transfer'];
  if (!methods.includes(payment.method)) return 'Choose a payment method';
  const digits = String(payment.card_number || '').replace(/\D/g, '');
  if (payment.method.includes('Card') && digits.length < 12) return 'Enter a valid card number';
  return null;
}

// ---------------------------------------------------------------------
// POST /api/bookings/flight
// body: { flight_id, contact_email, contact_phone,
//         passengers: [{ first_name, last_name, dob, passport_number, passenger_type, meal_preference, seat_id }],
//         payment: { method, card_number } }
// ---------------------------------------------------------------------
router.post('/flight', async (req, res) => {
  const { flight_id, passengers = [], contact_email, contact_phone, payment } = req.body;
  if (!flight_id || !passengers.length) return res.status(400).json({ error: 'Select at least one seat' });
  if (passengers.some((p) => !p.first_name || !p.last_name || !p.seat_id)) {
    return res.status(400).json({ error: 'Every passenger needs a first name, last name and seat' });
  }
  const seatIds = passengers.map((p) => Number(p.seat_id));
  if (new Set(seatIds).size !== seatIds.length) return res.status(400).json({ error: 'Each passenger needs a different seat' });
  const paymentError = checkPayment(payment);
  if (paymentError) return res.status(400).json({ error: paymentError });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [[flight]] = await conn.query(
      `SELECT flight_id, status, departure_datetime FROM flights WHERE flight_id = ? FOR UPDATE`, [flight_id]
    );
    if (!flight) throw Object.assign(new Error('Flight not found'), { status: 404 });
    if (flight.status !== 'Scheduled' && flight.status !== 'Delayed') {
      throw Object.assign(new Error('This flight can no longer be booked'), { status: 409 });
    }

    // price of each chosen seat (and make sure it belongs to this flight's aircraft)
    const [seatRows] = await conn.query(
      `SELECT s.seat_id, s.seat_number,
              CASE s.seat_class WHEN 'First' THEN f.price_first
                                WHEN 'Business' THEN f.price_business
                                ELSE f.price_economy + IF(s.is_exit_row, 35, 0) END AS price
       FROM flights f JOIN seats s ON s.aircraft_id = f.aircraft_id
       WHERE f.flight_id = ? AND s.seat_id IN (?)`,
      [flight_id, seatIds]
    );
    if (seatRows.length !== seatIds.length) throw Object.assign(new Error('One of the seats is not on this aircraft'), { status: 400 });

    // seats already taken? (locks those ticket rows until we commit)
    const [taken] = await conn.query(
      `SELECT s.seat_number FROM tickets t JOIN seats s ON s.seat_id = t.seat_id
       WHERE t.flight_id = ? AND t.seat_id IN (?) AND t.status <> 'Cancelled' FOR UPDATE`,
      [flight_id, seatIds]
    );
    if (taken.length) {
      throw Object.assign(new Error(`Sorry, seat ${taken.map((t) => t.seat_number).join(', ')} was just booked by someone else`), { status: 409 });
    }

    const priceOf = Object.fromEntries(seatRows.map((s) => [s.seat_id, Number(s.price)]));
    const total = seatIds.reduce((sum, id) => sum + priceOf[id], 0);

    const [[{ ref }]] = await conn.query('SELECT fn_generate_reference() AS ref');
    const [[user]] = await conn.query('SELECT email, phone FROM users WHERE user_id = ?', [req.user.user_id]);
    const [booking] = await conn.query(
      `INSERT INTO bookings (booking_reference, user_id, booking_type, total_amount, status, contact_email, contact_phone)
       VALUES (?, ?, 'Flight', ?, 'Confirmed', ?, ?)`,
      [ref, req.user.user_id, total, contact_email || user.email, contact_phone || user.phone]
    );

    for (const p of passengers) {
      await conn.query(
        `INSERT INTO tickets (ticket_number, booking_id, flight_id, seat_id, passenger_first_name, passenger_last_name,
                              passenger_dob, passenger_type, passport_number, meal_preference, price)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [ticketNumber(), booking.insertId, flight_id, p.seat_id, p.first_name.trim(), p.last_name.trim(),
         p.dob || null, p.passenger_type || 'Adult', p.passport_number || null, p.meal_preference || 'Standard',
         priceOf[p.seat_id]]
      );
    }

    const digits = String(payment.card_number || '').replace(/\D/g, '');
    await conn.query(
      `INSERT INTO payments (booking_id, amount, payment_method, card_last_four, transaction_ref) VALUES (?, ?, ?, ?, ?)`,
      [booking.insertId, total, payment.method, digits ? digits.slice(-4) : null, transactionRef()]
    );

    await conn.commit();
    res.status(201).json({ booking_id: booking.insertId, booking_reference: ref, total_amount: total });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') { err.status = 409; err.message = 'One of your seats was just booked by someone else. Please pick another.'; }
    throw err;
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------
// POST /api/bookings/hotel
// body: { room_type_id, check_in, check_out, rooms, guests, payment }
// The trigger trg_hotel_reservations_check_availability rejects over-booking.
// ---------------------------------------------------------------------
router.post('/hotel', async (req, res) => {
  const { room_type_id, check_in, check_out, rooms = 1, guests = 1, payment } = req.body;
  if (!room_type_id || !check_in || !check_out) return res.status(400).json({ error: 'Choose a room and your dates' });
  if (new Date(check_out) <= new Date(check_in)) return res.status(400).json({ error: 'Check-out must be after check-in' });
  const paymentError = checkPayment(payment);
  if (paymentError) return res.status(400).json({ error: paymentError });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const [[room]] = await conn.query('SELECT * FROM room_types WHERE room_type_id = ?', [room_type_id]);
    if (!room) throw Object.assign(new Error('Room not found'), { status: 404 });
    if (guests > room.max_guests * rooms) {
      throw Object.assign(new Error(`${room.type_name} fits ${room.max_guests} guests per room`), { status: 400 });
    }
    const nights = Math.round((new Date(check_out) - new Date(check_in)) / 86400000);
    const total = Number((room.price_per_night * nights * rooms).toFixed(2));

    const [[{ ref }]] = await conn.query('SELECT fn_generate_reference() AS ref');
    const [[user]] = await conn.query('SELECT email, phone FROM users WHERE user_id = ?', [req.user.user_id]);
    const [booking] = await conn.query(
      `INSERT INTO bookings (booking_reference, user_id, booking_type, total_amount, status, contact_email, contact_phone)
       VALUES (?, ?, 'Hotel', ?, 'Confirmed', ?, ?)`,
      [ref, req.user.user_id, total, user.email, user.phone]
    );
    await conn.query(
      `INSERT INTO hotel_reservations (booking_id, room_type_id, check_in_date, check_out_date, rooms_booked, guests, price)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [booking.insertId, room_type_id, check_in, check_out, rooms, guests, total]
    );
    const digits = String(payment.card_number || '').replace(/\D/g, '');
    await conn.query(
      `INSERT INTO payments (booking_id, amount, payment_method, card_last_four, transaction_ref) VALUES (?, ?, ?, ?, ?)`,
      [booking.insertId, total, payment.method, digits ? digits.slice(-4) : null, transactionRef()]
    );
    await conn.commit();
    res.status(201).json({ booking_id: booking.insertId, booking_reference: ref, total_amount: total });
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ---------------------------------------------------------------------
// GET /api/bookings  -> all bookings of the user, newest first
// ---------------------------------------------------------------------
router.get('/', async (req, res) => {
  const [bookings] = await db.query(
    `SELECT * FROM v_booking_summary WHERE user_id = ? ORDER BY created_at DESC`, [req.user.user_id]
  );
  const flightIds = bookings.filter((b) => b.flight_id).map((b) => b.flight_id);
  const resIds = bookings.filter((b) => b.reservation_id).map((b) => b.reservation_id);

  const [flights] = flightIds.length
    ? await db.query('SELECT * FROM v_flight_details WHERE flight_id IN (?)', [flightIds]) : [[]];
  const [stays] = resIds.length
    ? await db.query(
      `SELECT hr.*, rt.type_name, h.hotel_id, h.hotel_name, h.star_rating, h.image_url, a.city, a.country
       FROM hotel_reservations hr
       JOIN room_types rt ON rt.room_type_id = hr.room_type_id
       JOIN hotels h ON h.hotel_id = rt.hotel_id
       JOIN airports a ON a.airport_id = h.airport_id
       WHERE hr.reservation_id IN (?)`, [resIds]) : [[]];
  const [seats] = flightIds.length
    ? await db.query(
      `SELECT t.booking_id, GROUP_CONCAT(s.seat_number ORDER BY s.seat_number SEPARATOR ', ') AS seats,
              MIN(s.seat_class) AS seat_class
       FROM tickets t JOIN seats s ON s.seat_id = t.seat_id
       JOIN bookings b ON b.booking_id = t.booking_id
       WHERE b.user_id = ? GROUP BY t.booking_id`, [req.user.user_id]) : [[]];

  res.json(bookings.map((b) => ({
    ...b,
    flight: flights.find((f) => f.flight_id === b.flight_id) || null,
    stay: stays.find((s) => s.reservation_id === b.reservation_id) || null,
    seats: seats.find((s) => s.booking_id === b.booking_id) || null,
  })));
});

// ---------------------------------------------------------------------
// GET /api/bookings/:ref  -> one booking with tickets (e-ticket page)
// ---------------------------------------------------------------------
router.get('/:ref', async (req, res) => {
  const [[booking]] = await db.query(
    'SELECT * FROM bookings WHERE booking_reference = ? AND user_id = ?', [req.params.ref, req.user.user_id]
  );
  if (!booking) return res.status(404).json({ error: 'Booking not found' });

  const [tickets] = await db.query(
    `SELECT t.*, s.seat_number, s.seat_class FROM tickets t JOIN seats s ON s.seat_id = t.seat_id
     WHERE t.booking_id = ? ORDER BY s.seat_number`, [booking.booking_id]
  );
  const [[flight]] = tickets.length
    ? await db.query('SELECT * FROM v_flight_details WHERE flight_id = ?', [tickets[0].flight_id]) : [[null]];
  const [[stay]] = await db.query(
    `SELECT hr.*, rt.type_name, rt.bed_type, h.*, a.city, a.country
     FROM hotel_reservations hr JOIN room_types rt ON rt.room_type_id = hr.room_type_id
     JOIN hotels h ON h.hotel_id = rt.hotel_id JOIN airports a ON a.airport_id = h.airport_id
     WHERE hr.booking_id = ?`, [booking.booking_id]
  );
  const [payments] = await db.query('SELECT * FROM payments WHERE booking_id = ?', [booking.booking_id]);
  res.json({ booking, tickets, flight: flight || null, stay: stay || null, payments });
});

// POST /api/bookings/:id/cancel  -> uses stored procedure sp_cancel_booking
router.post('/:id/cancel', async (req, res) => {
  await db.query('CALL sp_cancel_booking(?, ?)', [req.params.id, req.user.user_id]);
  res.json({ message: 'Booking cancelled and payment refunded' });
});

module.exports = router;
