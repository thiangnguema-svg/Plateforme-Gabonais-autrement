// Donne le rôle administrateur à un compte existant : npm run make-admin -- adresse@exemple.com
const { openDb } = require('./db');
(async () => {
  const email = String(process.argv[2] || '').toLowerCase();
  if (!email) { console.error('Usage : npm run make-admin -- adresse@exemple.com'); process.exit(1); }
  if (!process.env.DATABASE_URL && !process.env.PGLITE_DIR) process.env.PGLITE_DIR = './data/pglite';
  const db = await openDb();
  const r = await db.query(`UPDATE users SET role = 'admin' WHERE email = $1 RETURNING id`, [email]);
  console.log(r.length ? `${email} est maintenant administrateur.` : `Aucun compte avec l'adresse ${email}.`);
  await db.close();
})();
