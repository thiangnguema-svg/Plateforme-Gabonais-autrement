// Accès à la base de données.
// En production : PostgreSQL via DATABASE_URL (Neon, Supabase, Render…).
// En local ou pour les tests, sans DATABASE_URL : PGlite (PostgreSQL embarqué, aucun logiciel à installer).
const fs = require('fs');
const path = require('path');

async function openDb({ url = process.env.DATABASE_URL, dataDir = process.env.PGLITE_DIR } = {}) {
  let query, close;
  if (url) {
    const { Pool } = require('pg');
    // Connexion chiffrée avec vérification du certificat (Neon, Supabase, Render ont des certificats valides).
    // Le paramètre sslmode de l'adresse est retiré : c'est l'option ssl ci-dessous qui fait foi
    // (évite l'avertissement de la bibliothèque pg sur le sens futur de sslmode=require).
    const local = /localhost|127\.0\.0\.1/.test(url) || /sslmode=disable/.test(url);
    const u = new URL(url);
    ['sslmode', 'uselibpqcompat'].forEach(k => u.searchParams.delete(k));
    const ssl = local ? false : { rejectUnauthorized: process.env.PGSSL_NO_VERIFY !== 'true' };
    const pool = new Pool({ connectionString: u.toString(), ssl, max: 5 });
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
