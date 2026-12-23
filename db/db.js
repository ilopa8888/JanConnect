const fs = require('node:fs');
const path = require('node:path');
const { Pool } = require('pg');

const ca = fs.readFileSync(
  path.join(__dirname, 'prod-ca-2021.crt'),
  'utf8'
);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  ssl: { ca, rejectUnauthorized: true },
});

module.exports = pool;