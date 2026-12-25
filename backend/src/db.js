const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : false,
});
// First run on a Task-1 database: drop the old flat tables, then create the v2 schema.
async function init() {
  const v2 = await pool.query("SELECT to_regclass('public.courses') AS t");
  if (!v2.rows[0].t) {
    await pool.query('DROP TABLE IF EXISTS submissions, assignment_groups, group_members, assignments, groups, users CASCADE');
  }
  await pool.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
}
module.exports = { pool, query: (q, p) => pool.query(q, p), init };
