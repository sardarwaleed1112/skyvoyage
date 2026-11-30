// SkyVoyage API + static frontend.  Start with:  npm start  ->  http://localhost:5000
require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Copy .env.example to .env first.');
  process.exit(1);
}

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/flights', require('./routes/flights'));
app.use('/api/hotels', require('./routes/hotels'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/users', require('./routes/users'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Unknown API route' }));

// the frontend folder is served as plain static files
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// one place that turns errors into JSON
app.use((err, req, res, next) => {
  // SIGNAL SQLSTATE '45000' from our triggers / procedures = business rule broken
  if (err.sqlState === '45000') return res.status(409).json({ error: err.sqlMessage });
  if (err.code === 'ECONNREFUSED' || err.code === 'ER_ACCESS_DENIED_ERROR' || err.code === 'ER_BAD_DB_ERROR') {
    console.error('Database connection problem:', err.message);
    return res.status(500).json({ error: 'Cannot reach the database. Is MySQL running and is .env correct?' });
  }
  if (!err.status) console.error(err);
  res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong on the server' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`SkyVoyage running on http://localhost:${PORT}`));
