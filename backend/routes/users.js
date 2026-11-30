// Dashboard data for the logged-in user: overview, profile, favourites, payments.
const router = require('../asyncRouter')();
const bcrypt = require('bcryptjs');
const db = require('../db');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);

const PROFILE_FIELDS = ['first_name', 'last_name', 'phone', 'date_of_birth', 'gender', 'nationality',
  'passport_number', 'passport_expiry', 'address', 'city', 'country'];

// GET /api/users/overview -> numbers + next trip for the dashboard home
router.get('/overview', async (req, res) => {
  const id = req.user.user_id;
  const [[stats]] = await db.query(
    `SELECT
       (SELECT COUNT(*) FROM bookings WHERE user_id = ?)                                   AS total_bookings,
       (SELECT COUNT(*) FROM bookings WHERE user_id = ? AND status <> 'Cancelled')         AS active_bookings,
       (SELECT COALESCE(SUM(p.amount),0) FROM payments p JOIN bookings b ON b.booking_id = p.booking_id
         WHERE b.user_id = ? AND p.status = 'Paid')                                         AS total_spent,
       (SELECT COUNT(DISTINCT f.destination_country) FROM tickets t
         JOIN bookings b ON b.booking_id = t.booking_id
         JOIN v_flight_details f ON f.flight_id = t.flight_id
         WHERE b.user_id = ? AND t.status <> 'Cancelled')                                   AS countries,
       (SELECT loyalty_points FROM users WHERE user_id = ?)                                 AS loyalty_points`,
    [id, id, id, id, id]
  );
  const [[nextTrip]] = await db.query(
    `SELECT b.booking_reference, b.booking_id, f.*,
            (SELECT GROUP_CONCAT(s.seat_number ORDER BY s.seat_number SEPARATOR ', ')
             FROM tickets t2 JOIN seats s ON s.seat_id = t2.seat_id
             WHERE t2.booking_id = b.booking_id AND t2.status <> 'Cancelled') AS seats
     FROM bookings b
     JOIN v_flight_details f ON f.flight_id = (SELECT MIN(t.flight_id) FROM tickets t
                                               WHERE t.booking_id = b.booking_id AND t.status <> 'Cancelled')
     WHERE b.user_id = ? AND b.status = 'Confirmed' AND f.departure_datetime > NOW()
     ORDER BY f.departure_datetime LIMIT 1`,
    [id]
  );
  res.json({ stats, nextTrip: nextTrip || null });
});

// GET /api/users/profile
router.get('/profile', async (req, res) => {
  const [[user]] = await db.query(
    `SELECT user_id, email, role, loyalty_points, created_at, ${PROFILE_FIELDS.join(', ')}
     FROM users WHERE user_id = ?`, [req.user.user_id]
  );
  res.json(user);
});

// PUT /api/users/profile
router.put('/profile', async (req, res) => {
  const updates = PROFILE_FIELDS.filter((f) => f in req.body);
  if (!updates.length) return res.status(400).json({ error: 'Nothing to update' });
  if ('first_name' in req.body && !req.body.first_name) return res.status(400).json({ error: 'First name cannot be empty' });
  if ('last_name' in req.body && !req.body.last_name) return res.status(400).json({ error: 'Last name cannot be empty' });
  await db.query(
    `UPDATE users SET ${updates.map((f) => `${f} = ?`).join(', ')} WHERE user_id = ?`,
    [...updates.map((f) => (req.body[f] === '' ? null : req.body[f])), req.user.user_id]
  );
  res.json({ message: 'Profile saved' });
});

// PUT /api/users/password
router.put('/password', async (req, res) => {
  const { current_password, new_password } = req.body;
  if (!new_password || new_password.length < 6) return res.status(400).json({ error: 'New password must be at least 6 characters' });
  const [[user]] = await db.query('SELECT password_hash FROM users WHERE user_id = ?', [req.user.user_id]);
  if (!(await bcrypt.compare(current_password || '', user.password_hash))) {
    return res.status(400).json({ error: 'Current password is wrong' });
  }
  await db.query('UPDATE users SET password_hash = ? WHERE user_id = ?', [await bcrypt.hash(new_password, 10), req.user.user_id]);
  res.json({ message: 'Password changed' });
});

// GET /api/users/payments
router.get('/payments', async (req, res) => {
  const [rows] = await db.query(
    `SELECT p.*, b.booking_reference, b.booking_type FROM payments p
     JOIN bookings b ON b.booking_id = p.booking_id
     WHERE b.user_id = ? ORDER BY p.paid_at DESC`, [req.user.user_id]
  );
  res.json(rows);
});

// Favourite destinations
router.get('/favorites', async (req, res) => {
  const [rows] = await db.query(
    `SELECT fv.favorite_id, a.*,
            (SELECT MIN(f.price_economy) FROM flights f JOIN routes r ON r.route_id = f.route_id
             WHERE r.destination_airport_id = a.airport_id AND f.departure_datetime > NOW()) AS cheapest_fare,
            (SELECT COUNT(*) FROM hotels h WHERE h.airport_id = a.airport_id) AS hotel_count
     FROM favorites fv JOIN airports a ON a.airport_id = fv.airport_id
     WHERE fv.user_id = ? ORDER BY fv.created_at DESC`, [req.user.user_id]
  );
  res.json(rows);
});

router.post('/favorites', async (req, res) => {
  await db.query('INSERT IGNORE INTO favorites (user_id, airport_id) VALUES (?, ?)', [req.user.user_id, req.body.airport_id]);
  res.status(201).json({ message: 'Added to favourites' });
});

router.delete('/favorites/:airportId', async (req, res) => {
  await db.query('DELETE FROM favorites WHERE user_id = ? AND airport_id = ?', [req.user.user_id, req.params.airportId]);
  res.json({ message: 'Removed from favourites' });
});

module.exports = router;
