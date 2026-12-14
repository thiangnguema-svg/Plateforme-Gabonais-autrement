// Tests de l'API : node --test
const test = require('node:test');
const assert = require('node:assert/strict');
process.env.ADMIN_EMAILS = 'admin@exemple.ga';
const { openDb } = require('../server/db');
const { createApp, seedProjects } = require('../server/app');

let server, base, db;
test.before(async () => {
  db = await openDb({ url: '', dataDir: 'memory' });
  await seedProjects(db);
  const app = createApp({ db, config: { authLimit: 1000, writeLimit: 1000 } });
  await new Promise(r => { server = app.listen(0, r); });
  base = `http://127.0.0.1:${server.address().port}`;
});
test.after(async () => { server.close(); await db.close(); });

function client() {
  let cookie = '';
  return async (method, path, body, headers = {}) => {
    const h = { 'X-GA': '1', ...headers };
    if (cookie) h.Cookie = cookie;
    let payload = body;
    if (body && !(body instanceof Buffer)) { h['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    const r = await fetch(base + path, { method, headers: h, body: payload });
    const sc = r.headers.get('set-cookie');
    if (sc) cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, body: ct.includes('json') ? await r.json() : await r.text() };
  };
}
const PWD = 'Motdepasse1!';
const PROFILE = { nom: 'Awa Ndong', metier: 'Comptable', skills: 'comptabilité, fiscalité', province: 'Estuaire', ville: 'Libreville', dispo: ['acc'], visible: true, partage: false, email: 'awa@exemple.ga', tel: '+241 77 00 00 00', pays: 'Gabon', quartier: 'Akébé', gps: { lat: 0.41, lng: 9.46 } };

test('contenus et projets initiaux', async () => {
  const c = client();
  const r = await c('GET', '/api/bootstrap');
  assert.equal(r.status, 200);
  assert.equal(r.body.me, null);
  assert.equal(r.body.projects[0].id, 'mbolo-savoir');
  assert.equal(r.body.projects.length, 7);
  assert.equal((await c('GET', '/api/content')).body.paymentLive, false);
});

test('CSRF : une écriture sans en-tête X-GA est refusée', async () => {
  const r = await fetch(base + '/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  assert.equal(r.status, 403);
});

test('inscription, mot de passe faible, connexion, profil privé', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/auth/register', { email: 'awa@exemple.ga', password: 'faible' })).status, 400);
  assert.equal((await c('POST', '/api/auth/register', { email: 'awa@exemple.ga', password: PWD })).status, 201);
  assert.equal((await c('POST', '/api/auth/register', { email: 'awa@exemple.ga', password: PWD })).status, 409);
  assert.equal((await c('PUT', '/api/profile', PROFILE)).status, 200);
  const me = (await c('GET', '/api/bootstrap')).body;
  assert.equal(me.me.email, 'awa@exemple.ga');
  assert.equal(me.me.role, 'membre');
  assert.equal(me.profile.nom, 'Awa Ndong');
  assert.deepEqual(me.profile.skills, ['Comptabilité', 'Fiscalité']);
  assert.equal(me.contact.quartier, 'Akébé');
  // Un visiteur voit le profil mais pas les coordonnées privées
  const anon = (await client()('GET', '/api/bootstrap')).body;
  const m = anon.members.find(x => x.nom === 'Awa Ndong');
  assert.ok(m);
  assert.equal(m.email, '');
  assert.ok(!JSON.stringify(anon).includes('Akébé'));
  // Mauvais mot de passe
  assert.equal((await client()('POST', '/api/auth/login', { email: 'awa@exemple.ga', password: 'Mauvais1!' })).status, 401);
  const c2 = client();
  assert.equal((await c2('POST', '/api/auth/login', { email: 'AWA@exemple.ga', password: PWD })).status, 200);
  assert.equal((await c2('GET', '/api/bootstrap')).body.me.email, 'awa@exemple.ga');
  await c2('POST', '/api/auth/logout');
  assert.equal((await c2('GET', '/api/bootstrap')).body.me, null);
});

test('photo : formats acceptés et refusés', async () => {
  const c = client();
  await c('POST', '/api/auth/register', { email: 'photo@exemple.ga', password: PWD });
  const jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(100)]);
  const up = await c('POST', '/api/photos', jpeg, { 'Content-Type': 'image/jpeg' });
  assert.equal(up.status, 201);
  assert.equal((await c('POST', '/api/photos', Buffer.from('<svg></svg>'), { 'Content-Type': 'image/png' })).status, 415);
  await c('PUT', '/api/profile', { ...PROFILE, nom: 'Photo Test', photo: up.body.id });
  const r = await fetch(base + '/api/photos/' + up.body.id);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/jpeg');
});

test('contributions, votes, liens, masquage par un administrateur', async () => {
  const u = client(), a = client();
  await u('POST', '/api/auth/register', { email: 'membre@exemple.ga', password: PWD });
  await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  assert.equal((await a('GET', '/api/bootstrap')).body.me.role, 'admin');
  const c = await u('POST', '/api/contributions', { ev: 'assises', type: 'Idée', txt: 'Créer une coopérative' });
  assert.equal(c.status, 201);
  assert.deepEqual((await a('POST', `/api/contributions/${c.body.id}/vote`)).body, { voted: true });
  const l = await u('POST', '/api/links', { titre: 'Article', url: 'javascript:alert(1)', cat: 'Santé' });
  assert.equal(l.status, 400);
  const l2 = await u('POST', '/api/links', { titre: 'Article', url: 'https://exemple.ga/a', cat: 'Santé' });
  assert.equal(l2.status, 201);
  let b = (await client()('GET', '/api/bootstrap')).body;
  assert.equal(b.contributions.find(x => x.id === c.body.id).votes, 1);
  // Un membre ne peut pas modérer
  assert.equal((await u('POST', '/api/admin/moderation', { key: 'contrib:' + c.body.id, statut: 'masque' })).status, 403);
  assert.equal((await u('GET', '/api/admin')).status, 403);
  assert.equal((await a('POST', '/api/admin/moderation', { key: 'contrib:' + c.body.id, statut: 'masque' })).status, 200);
  b = (await client()('GET', '/api/bootstrap')).body;
  assert.ok(!b.contributions.some(x => x.id === c.body.id));
  // Un membre ne peut pas supprimer le lien d'un autre
  const other = client();
  await other('POST', '/api/auth/register', { email: 'autre@exemple.ga', password: PWD });
  assert.equal((await other('DELETE', '/api/links/' + l2.body.id)).status, 404);
  assert.equal((await a('DELETE', '/api/links/' + l2.body.id)).status, 200);
});

test('projet proposé, approuvé puis publié ; proposition d\'aide', async () => {
  const u = client(), a = client();
  await u('POST', '/api/auth/register', { email: 'porteur@exemple.ga', password: PWD });
  await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD });
  assert.equal((await u('POST', '/api/submissions', { titre: 'Atelier couture', desc: 'Former 20 jeunes' })).status, 409);
  await u('PUT', '/api/profile', { ...PROFILE, nom: 'Jean Porteur' });
  const s = await u('POST', '/api/submissions', { titre: 'Atelier couture', cat: 'Emploi des jeunes', province: 'Nyanga', montant: 3000000, desc: 'Former 20 jeunes', skills: 'couture, gestion' });
  assert.equal(s.status, 201);
  assert.equal((await a('POST', '/api/admin/moderation', { key: 'projet:' + s.body.id, statut: 'refuse' })).status, 400);
  assert.equal((await a('POST', '/api/admin/moderation', { key: 'projet:' + s.body.id, statut: 'approuve', note: 'Bravo' })).status, 200);
  const b = (await u('GET', '/api/bootstrap')).body;
  const p = b.projects.find(x => x.id === 'c-' + s.body.id);
  assert.ok(p);
  assert.equal(p.porteur, 'Jean Porteur');
  assert.equal(b.mySubs[0].statut, 'approuve');
  const e = await u('POST', '/api/engagements', { projet: p.id, besoin: 'couture', format: 'À distance', dispo: 'Mission ponctuelle', message: 'Je peux aider' });
  assert.equal(e.status, 201);
  const anon = (await client()('GET', '/api/bootstrap')).body;
  assert.ok(anon.engagements.some(x => x.id === e.body.id));
  assert.ok(!JSON.stringify(anon).includes('Je peux aider'));
  const ad = (await a('GET', '/api/admin')).body;
  assert.equal(ad.props[e.body.id], 'Je peux aider');
  assert.ok(ad.journal.length >= 1);
  // Annulation : le projet est retiré
  await a('DELETE', '/api/admin/moderation/' + encodeURIComponent('projet:' + s.body.id));
  assert.ok(!(await u('GET', '/api/bootstrap')).body.projects.some(x => x.id === 'c-' + s.body.id));
});

test('dons en mode démo : enregistrés mais non comptés', async () => {
  const c = client();
  assert.equal((await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 100, method: 'mm' })).status, 400);
  const d = await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 10000, method: 'mm', phone: '+24177000000' });
  assert.equal(d.status, 201);
  assert.equal(d.body.demo, true);
  const p = (await c('GET', '/api/bootstrap')).body.projects.find(x => x.id === 'mbolo-savoir');
  assert.equal(p.collecte, 0);
});

test('réinitialisation du mot de passe', async () => {
  const c = client();
  await c('POST', '/api/auth/register', { email: 'oubli@exemple.ga', password: PWD });
  const logs = []; const orig = console.log; console.log = (...a) => logs.push(a.join(' '));
  try { assert.equal((await client()('POST', '/api/auth/forgot', { email: 'oubli@exemple.ga' })).status, 200); }
  finally { console.log = orig; }
  const token = (logs.join('\n').match(/#reinitialiser=([0-9a-f]{64})/) || [])[1];
  assert.ok(token);
  const n = client();
  assert.equal((await n('POST', '/api/auth/reset', { token, password: 'Nouveau2?mdp' })).status, 200);
  assert.equal((await n('POST', '/api/auth/reset', { token, password: 'Nouveau2?mdp' })).status, 400);
  assert.equal((await client()('POST', '/api/auth/login', { email: 'oubli@exemple.ga', password: 'Nouveau2?mdp' })).status, 200);
});

test('données ouvertes CSV', async () => {
  const r = await fetch(base + '/api/donnees/projets.csv');
  assert.equal(r.status, 200);
  assert.match(await r.text(), /Fonds Mbolo-Savoir/);
  const m = await fetch(base + '/api/donnees/membres.csv');
  assert.equal(m.status, 200);
});

test('connecteurs de paiement : E-Billing, PayPal, virement (prestataires simulés)', async () => {
  const realFetch = global.fetch, calls = [];
  Object.assign(process.env, { EBILLING_USERNAME: 'u', EBILLING_SHARED_KEY: 'k', EBILLING_CALLBACK_TOKEN: 'secret', PAYPAL_CLIENT_ID: 'id', PAYPAL_CLIENT_SECRET: 's', BANK_IBAN: 'FR76 0000', BANK_NAME: 'Banque' });
  global.fetch = async (url, opts) => {
    if (String(url).startsWith(base)) return realFetch(url, opts);
    calls.push({ url: String(url), body: opts.body });
    const J = o => new Response(JSON.stringify(o), { status: 200, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('billing-easy')) return J({ e_bill: { bill_id: '5550001' } });
    if (url.includes('/v1/oauth2/token')) return J({ access_token: 'tok' });
    if (url.endsWith('/v2/checkout/orders')) return J({ id: 'ORDER1', links: [{ rel: 'approve', href: 'https://www.sandbox.paypal.com/checkoutnow?token=ORDER1' }] });
    if (url.includes('/capture')) return J({ status: 'COMPLETED' });
    return new Response('{}', { status: 404 });
  };
  try {
    const c = client();
    // Mobile Money : numéro obligatoire, facture créée, formulaire vers le portail
    assert.equal((await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 5000, method: 'mm' })).status, 400);
    const mm = await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 5000, method: 'mm', phone: '077 12 34 56' });
    assert.equal(mm.status, 201);
    assert.equal(mm.body.demo, false);
    assert.equal(mm.body.form.fields.invoice_number, '5550001');
    assert.equal(JSON.parse(calls[0].body).external_reference, mm.body.id);
    // Notification : refusée sans la clé, acceptée avec ; montant contrôlé
    assert.equal((await c('POST', '/api/payments/ebilling/notify', { reference: mm.body.id, amount: 5000 })).status, 403);
    assert.equal((await c('POST', '/api/payments/ebilling/notify?cle=secret', { reference: mm.body.id, amount: 9999 })).status, 400);
    assert.equal((await c('POST', '/api/payments/ebilling/notify?cle=secret', { reference: mm.body.id, amount: 5000, billingid: '5550001', paymentsystem: 'airtelmoney' })).status, 200);
    assert.equal((await c('GET', '/api/donations/' + mm.body.id)).body.status, 'paye');
    let p = (await c('GET', '/api/bootstrap')).body.projects.find(x => x.id === 'mbolo-savoir');
    assert.equal(p.collecte, 5000);
    assert.equal(p.donateurs, 1);
    // PayPal : conversion en euros, redirection, capture au retour
    const pp = await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 65596, method: 'paypal' });
    assert.match(pp.body.redirectUrl, /paypal\.com/);
    const order = JSON.parse(calls.find(x => x.url.endsWith('/v2/checkout/orders')).body);
    assert.equal(order.purchase_units[0].amount.currency_code, 'EUR');
    assert.equal(order.purchase_units[0].amount.value, '100.00');
    const ret = await realFetch(`${base}/api/payments/paypal/retour?don=${pp.body.id}&token=ORDER1`, { redirect: 'manual' });
    assert.equal(ret.status, 302);
    assert.equal((await c('GET', '/api/donations/' + pp.body.id)).body.status, 'paye');
    // Virement : instructions, puis confirmation par un administrateur
    const v = await c('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 20000, method: 'vir' });
    assert.equal(v.body.instructions.iban, 'FR76 0000');
    const a = client();
    await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD });
    assert.equal((await c('POST', `/api/admin/donations/${v.body.id}/confirm`)).status, 401);
    assert.equal((await a('POST', `/api/admin/donations/${v.body.id}/confirm`)).status, 200);
    const ad = (await a('GET', '/api/admin')).body;
    assert.equal(ad.dons.total, 5000 + 65596 + 20000);
    p = (await c('GET', '/api/bootstrap')).body.projects.find(x => x.id === 'mbolo-savoir');
    assert.equal(p.collecte, 90596);
  } finally {
    global.fetch = realFetch;
    ['EBILLING_USERNAME', 'EBILLING_SHARED_KEY', 'EBILLING_CALLBACK_TOKEN', 'PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'BANK_IBAN', 'BANK_NAME'].forEach(k => delete process.env[k]);
  }
});
