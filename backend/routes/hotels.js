// Hotel search and hotel details with live room availability.
const router = require('../asyncRouter')();
const db = require('../db');

// rooms of a room type still free between two dates (same rule as the trigger)
const AVAILABLE_ROOMS_SQL = `
  rt.total_rooms - COALESCE((
    SELECT SUM(hr.rooms_booked) FROM hotel_reservations hr
    WHERE hr.room_type_id = rt.room_type_id AND hr.status = 'Confirmed'
      AND hr.check_in_date < ? AND hr.check_out_date > ?), 0)`;

const defaultDates = (q) => {
  const ci = q.check_in || new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  const co = q.check_out || new Date(new Date(ci).getTime() + 2 * 86400000).toISOString().slice(0, 10);
  return [ci, co];
};

// GET /api/hotels?city=DXB&check_in=2026-12-01&check_out=2026-12-04&guests=2
router.get('/', async (req, res) => {
  const [checkIn, checkOut] = defaultDates(req.query);
  const params = [checkOut, checkIn];
  let filter = '';
  if (req.query.city) { filter = 'WHERE a.iata_code = ? OR a.city = ?'; params.push(req.query.city, req.query.city); }

  const [rows] = await db.query(
    `SELECT h.hotel_id, h.hotel_name, h.address, h.star_rating, h.guest_rating, h.description, h.amenities, h.image_url,
            a.city, a.country, a.iata_code,
            MIN(rt.price_per_night) AS price_from,
            SUM(${AVAILABLE_ROOMS_SQL}) AS rooms_left
     FROM hotels h
     JOIN airports a ON a.airport_id = h.airport_id
     JOIN room_types rt ON rt.hotel_id = h.hotel_id
     ${filter}
     GROUP BY h.hotel_id, h.hotel_name, h.address, h.star_rating, h.guest_rating, h.description, h.amenities, h.image_url,
              a.city, a.country, a.iata_code
     ORDER BY h.guest_rating DESC`,
    params
  );
  res.json(rows);
});

// GET /api/hotels/:id?check_in=...&check_out=...
router.get('/:id', async (req, res) => {
  const [checkIn, checkOut] = defaultDates(req.query);
  const [[hotel]] = await db.query(
    `SELECT h.*, a.city, a.country, a.iata_code FROM hotels h JOIN airports a ON a.airport_id = h.airport_id
     WHERE h.hotel_id = ?`, [req.params.id]
  );
  if (!hotel) return res.status(404).json({ error: 'Hotel not found' });
  const [rooms] = await db.query(
    `SELECT rt.*, ${AVAILABLE_ROOMS_SQL} AS rooms_left FROM room_types rt WHERE rt.hotel_id = ? ORDER BY price_per_night`,
    [checkOut, checkIn, req.params.id]
  );
  res.json({ hotel, rooms, check_in: checkIn, check_out: checkOut });
});

module.exports = router;
