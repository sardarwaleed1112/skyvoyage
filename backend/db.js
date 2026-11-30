// One shared MySQL connection pool for the whole API.
require('dotenv').config();
const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'skyvoyage',
  connectionLimit: 10,
  dateStrings: true,     // return DATETIME as '2026-12-01 08:30:00' (no timezone shifting)
  decimalNumbers: true,  // return DECIMAL prices as numbers, not strings
});

module.exports = pool;
