// Airports, airlines, flight search, flight details and seat map.
const router = require('../asyncRouter')();
const db = require('../db');

// GET /api/flights/airports  -> list for the From / To dropdowns
router.get('/airports', async (req, res) => {
  const [rows] = await db.query(
    'SELECT airport_id, iata_code, airport_name, city, country, continent, image_url FROM airports ORDER BY city'
  );
  res.json(rows);
});

// GET /api/flights/airlines
router.get('/airlines', async (req, res) => {
  const [rows] = await db.query('SELECT * FROM airlines ORDER BY airline_name');
  res.json(rows);
});

// GET /api/flights/stats  -> numbers for the landing page counters
router.get('/stats', async (req, res) => {
  const [[stats]] = await db.query(
    `SELECT (SELECT COUNT(*) FROM airports) AS airports,
            (SELECT COUNT(*) FROM airlines) AS airlines,
            (SELECT COUNT(*) FROM flights WHERE departure_datetime > NOW()) AS flights,
            (SELECT COUNT(*) FROM seats) AS seats,
            (SELECT COUNT(*) FROM tickets WHERE status <> 'Cancelled') AS passengers`
  );
  res.json(stats);
});

// GET /api/flights/popular  -> destination cards on the landing page
router.get('/popular', async (req, res) => {
  const limit = Math.min(24, Math.max(1, Number(req.query.limit) || 8));
  const [rows] = await db.query('SELECT * FROM v_popular_destinations ORDER BY tickets_sold DESC LIMIT ?', [limit]);
  res.json(rows);
});

// GET /api/flights/deals  -> cheapest upcoming flights
router.get('/deals', async (req, res) => {
  const [rows] = await db.query(
    `SELECT * FROM v_flight_details
     WHERE departure_datetime > NOW() + INTERVAL 1 DAY AND status = 'Scheduled'
     ORDER BY price_economy / distance_km LIMIT 60`
  );
  // keep only the best deal of each route
  const seen = new Set();
  res.json(rows.filter((f) => !seen.has(f.flight_number) && seen.add(f.flight_number)).slice(0, 6));
});

// GET /api/flights/search?from=KHI&to=DXB&date=2026-12-01&passengers=2&cabin=Economy
// If no flight exists on that exact date, the response also lists the nearest dates that have one.
router.get('/search', async (req, res) => {
  const { from, to, date, passengers = 1, cabin = 'Economy', airline, sort = 'departure' } = req.query;
  const cabinCol = { Economy: 'price_economy', Business: 'price_business', First: 'price_first' }[cabin] || 'price_economy';

  const where = [`status IN ('Scheduled','Delayed')`, 'departure_datetime > NOW()', `${cabinCol} IS NOT NULL`];
  const params = [];
  if (from) { where.push('origin_code = ?'); params.push(from); }
  if (to)   { where.push('destination_code = ?'); params.push(to); }
  if (airline) { where.push('airline_code = ?'); params.push(airline); }

  const orderBy = { price: `${cabinCol}`, duration: 'duration_minutes', departure: 'departure_datetime' }[sort] || 'departure_datetime';

  const dateWhere = date ? [...where, 'DATE(departure_datetime) = ?'] : where;
  const dateParams = date ? [...params, date] : params;
  const [flights] = await db.query(
    `SELECT *, ${cabinCol} AS price, fn_available_seats(flight_id, ?) AS seats_left
     FROM v_flight_details
     WHERE ${dateWhere.join(' AND ')}
     HAVING seats_left >= ?
     ORDER BY ${orderBy}
     LIMIT 60`,
    [cabin, ...dateParams, Number(passengers)]
  );

  let otherDates = [];
  if (date && from && to) {
    [otherDates] = await db.query(
      `SELECT DATE_FORMAT(departure_datetime, '%Y-%m-%d') AS date, MIN(${cabinCol}) AS from_price
       FROM v_flight_details WHERE ${where.join(' AND ')}
       GROUP BY DATE_FORMAT(departure_datetime, '%Y-%m-%d')
       ORDER BY ABS(DATEDIFF(MIN(departure_datetime), ?)) LIMIT 7`,
      [...params, date]
    );
  }
  // Nothing found? Offer related flights instead of an empty page.
  let related = { connections: [], fromOrigin: [], toDestination: [] };
  if (!flights.length && (from || to)) related = await relatedFlights({ from, to, date, cabinCol, passengers: Number(passengers), cabin });

  res.json({ flights, otherDates, related });
});

async function relatedFlights({ from, to, date, cabinCol, passengers, cabin }) {
  const day = date || new Date().toISOString().slice(0, 10);
  const out = { connections: [], fromOrigin: [], toDestination: [] };

  // 1) one-stop connections: leg 1 lands at X, leg 2 leaves X 1-24 hours later (a self-join on the view)
  if (from && to) {
    [out.connections] = await db.query(
      `SELECT l1.flight_id AS leg1_id, l2.flight_id AS leg2_id,
              l1.origin_code, l1.destination_code AS via_code, l1.destination_city AS via_city, l2.destination_code,
              l1.departure_datetime, l2.arrival_datetime,
              TIMESTAMPDIFF(MINUTE, l1.arrival_datetime, l2.departure_datetime) AS layover_minutes,
              TIMESTAMPDIFF(MINUTE, l1.departure_datetime, l2.arrival_datetime) AS total_minutes,
              l1.flight_number AS leg1_number, l2.flight_number AS leg2_number,
              l1.airline_code AS leg1_airline, l1.airline_color AS leg1_color, l1.airline_name AS leg1_airline_name,
              l2.airline_code AS leg2_airline, l2.airline_color AS leg2_color, l2.airline_name AS leg2_airline_name,
              l1.${cabinCol} + l2.${cabinCol} AS price
       FROM v_flight_details l1
       JOIN v_flight_details l2
         ON l2.origin_code = l1.destination_code
        AND l2.departure_datetime BETWEEN l1.arrival_datetime + INTERVAL 1 HOUR AND l1.arrival_datetime + INTERVAL 24 HOUR
       WHERE l1.origin_code = ? AND l2.destination_code = ?
         AND l1.departure_datetime > NOW()
         AND DATE(l1.departure_datetime) BETWEEN ? - INTERVAL 1 DAY AND ? + INTERVAL 2 DAY
         AND l1.status IN ('Scheduled','Delayed') AND l2.status IN ('Scheduled','Delayed')
         AND l1.${cabinCol} IS NOT NULL AND l2.${cabinCol} IS NOT NULL
       ORDER BY ABS(DATEDIFF(l1.departure_datetime, ?)), total_minutes
       LIMIT 4`,
      [from, to, day, day, day]
    );
  }

  // 2) other flights leaving the same origin, 3) other flights arriving at the same destination
  const nearby = (col, code) => db.query(
    `SELECT *, ${cabinCol} AS price, fn_available_seats(flight_id, ?) AS seats_left
     FROM v_flight_details
     WHERE ${col} = ? AND departure_datetime > NOW() AND status IN ('Scheduled','Delayed') AND ${cabinCol} IS NOT NULL
       AND DATE(departure_datetime) BETWEEN ? - INTERVAL 2 DAY AND ? + INTERVAL 3 DAY
     HAVING seats_left >= ?
     ORDER BY ABS(TIMESTAMPDIFF(HOUR, departure_datetime, ?)), departure_datetime
     LIMIT 4`,
    [cabin, code, day, day, passengers, day + ' 12:00:00']
  ).then(([rows]) => rows);
  if (from) out.fromOrigin = await nearby('origin_code', from);
  if (to) out.toDestination = await nearby('destination_code', to);
  return out;
}

// GET /api/flights/:id  -> full flight + aircraft details + seat map
router.get('/:id', async (req, res) => {
  const [[flight]] = await db.query('SELECT * FROM v_flight_details WHERE flight_id = ?', [req.params.id]);
  if (!flight) return res.status(404).json({ error: 'Flight not found' });

  const [[aircraft]] = await db.query(
    `SELECT m.*, a.registration_no, a.manufactured_year, a.has_wifi, a.has_entertainment
     FROM aircraft a JOIN aircraft_models m ON m.model_id = a.model_id
     WHERE a.aircraft_id = ?`,
    [flight.aircraft_id]
  );
  const [[airline]] = await db.query('SELECT * FROM airlines WHERE airline_id = ?', [flight.airline_id]);

  // stored procedure returns [rows, okPacket]
  const [[seats]] = await db.query('CALL sp_flight_seat_map(?)', [flight.flight_id]);
  res.json({ flight, aircraft, airline, seats });
});

module.exports = router;
