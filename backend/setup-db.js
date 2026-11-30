/**
 * Creates the "skyvoyage" database and fills it with dummy data by running
 * the SQL files in ../database in order. Usage:  npm run db:setup
 *
 * (You can also run the same files yourself in MySQL Workbench or with
 *  `mysql -u root -p < ../database/01_schema.sql` etc.)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

const FILES = ['01_schema.sql', '02_views_procedures_triggers.sql', '03_seed_data.sql'];

// Split a .sql file into statements, honouring "DELIMITER $$" blocks the
// same way the mysql command-line client does.
function splitStatements(sql) {
  const statements = [];
  let delimiter = ';';
  let buffer = '';
  for (const line of sql.split(/\r?\n/)) {
    const trimmed = line.trim();
    const match = trimmed.match(/^DELIMITER\s+(\S+)/i);
    if (match) { delimiter = match[1]; continue; }
    if (trimmed.startsWith('--')) {        // comment line: keep it, never ends a statement
      if (buffer.trim() !== '') buffer += line + '\n';
      continue;
    }
    buffer += line + '\n';
    if (trimmed.endsWith(delimiter)) {
      const stmt = buffer.trim().slice(0, -delimiter.length).trim();
      if (stmt) statements.push(stmt);
      buffer = '';
    }
  }
  if (buffer.trim()) statements.push(buffer.trim());
  return statements;
}

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
  });
  for (const file of FILES) {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'database', file), 'utf8');
    const statements = splitStatements(sql);
    process.stdout.write(`Running ${file} (${statements.length} statements)... `);
    const started = Date.now();
    for (const stmt of statements) {
      try {
        await conn.query(stmt);
      } catch (err) {
        console.error(`\n\nFailed in ${file}:\n${stmt.slice(0, 400)}\n\n${err.message}`);
        process.exit(1);
      }
    }
    console.log(`done in ${((Date.now() - started) / 1000).toFixed(1)}s`);
  }
  const [[counts]] = await conn.query(`
    SELECT (SELECT COUNT(*) FROM skyvoyage.flights)  AS flights,
           (SELECT COUNT(*) FROM skyvoyage.seats)    AS seats,
           (SELECT COUNT(*) FROM skyvoyage.tickets)  AS tickets,
           (SELECT COUNT(*) FROM skyvoyage.hotels)   AS hotels`);
  console.log('\nDatabase ready:', counts);
  console.log('Demo login: demo@skyvoyage.com / password123');
  await conn.end();
})().catch((err) => { console.error(err.message); process.exit(1); });
