// Démarrage du serveur : node server/index.js (ou npm start)
const { openDb } = require('./db');
const { createApp, seedProjects } = require('./app');

(async () => {
  if (process.env.NODE_ENV === 'production' && !process.env.DATABASE_URL) {
    console.error('DATABASE_URL manquant : en production, la plateforme doit utiliser une base PostgreSQL (voir docs/DEPLOIEMENT.md).');
    process.exit(1);
  }
  if (!process.env.DATABASE_URL && !process.env.PGLITE_DIR) process.env.PGLITE_DIR = './data/pglite';
  if (!process.env.DATABASE_URL) {
    require('fs').mkdirSync(process.env.PGLITE_DIR, { recursive: true });
    console.log(`Base locale (PGlite) : ${process.env.PGLITE_DIR}. Définissez DATABASE_URL pour utiliser PostgreSQL.`);
  }
  const db = await openDb();
  await seedProjects(db);
  const app = createApp({ db });
  const port = +(process.env.PORT || 3000);
  app.listen(port, () => console.log(`Gabonais Autrement en ligne sur http://localhost:${port}`));
})().catch(e => { console.error(e); process.exit(1); });
