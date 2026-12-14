// Accès à la base de données.
// En production : PostgreSQL via DATABASE_URL (Neon, Supabase, Render…).
// En local ou pour les tests, sans DATABASE_URL : PGlite (PostgreSQL embarqué, aucun logiciel à installer).
const fs = require('fs');
const path = require('path');

async function openDb({ url = process.env.DATABASE_URL, dataDir = process.env.PGLITE_DIR } = {}) {
  let query, close;
  if (url) {
    const { Pool } = require('pg');
    const ssl = /localhost|127\.0\.0\.1/.test(url) || /sslmode=disable/.test(url) ? false : { rejectUnauthorized: false };
    const pool = new Pool({ connectionString: url, ssl, max: 5 });
    query = async (sql, params = []) => (await pool.query(sql, params)).rows;
    close = () => pool.end();
    var exec = async sql => { await pool.query(sql); };
  } else {
    const { PGlite } = await import('@electric-sql/pglite');
    const pg = dataDir === 'memory' || !dataDir ? new PGlite() : new PGlite(dataDir);
    await pg.waitReady;
    query = async (sql, params = []) => (await pg.query(sql, params)).rows;
    close = () => pg.close();
    var exec = async sql => { await pg.exec(sql); };
  }
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await exec(schema);
  const one = async (sql, params) => (await query(sql, params))[0] || null;
  return { query, one, close };
}

module.exports = { openDb };
