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

test('événements : proposition par un membre, validation, Zoom, demandes de connexion, suivi', async () => {
  const realFetch = global.fetch, calls = [];
  const u = client(), a = client(), autre = client();
  await u('POST', '/api/auth/register', { email: 'orga@exemple.ga', password: PWD });
  await autre('POST', '/api/auth/register', { email: 'public@exemple.ga', password: PWD });
  await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD });
  const debut = new Date(Date.now() + 10 * 60000).toISOString(); // dans 10 minutes : salle ouverte
  const ev = { titre: 'Atelier numérique', type: 'Atelier participatif', desc: 'Créer son site associatif', start: debut, duree: 60, intervenants: 'Awa' };
  assert.equal((await u('POST', '/api/events', ev)).status, 409); // profil obligatoire
  await u('PUT', '/api/profile', { ...PROFILE, nom: 'Orga Nisateur' });
  assert.equal((await u('POST', '/api/events', { ...ev, start: '2000-01-01T10:00:00Z' })).status, 400);
  // Une heure minimum à l'avance : on crée pour dans 2 h puis on avance la date en base pour tester l'ouverture de la salle
  const r = await u('POST', '/api/events', { ...ev, start: new Date(Date.now() + 2 * 3600000).toISOString() });
  assert.equal(r.status, 201);
  await db.query('UPDATE events SET starts_at = $2 WHERE id = $1', [r.body.id, debut]);
  // Non publié : invisible pour les autres, visible pour le porteur et l'admin
  assert.ok(!(await autre('GET', '/api/bootstrap')).body.events.some(e => e.id === r.body.id));
  assert.equal((await u('GET', '/api/bootstrap')).body.events.find(e => e.id === r.body.id).publie, false);
  assert.equal((await autre('POST', `/api/events/${r.body.id}/register`)).status, 404);
  // Validation avec Zoom simulé : la réunion est créée automatiquement
  Object.assign(process.env, { ZOOM_ACCOUNT_ID: 'acc', ZOOM_CLIENT_ID: 'cid', ZOOM_CLIENT_SECRET: 'sec', ZOOM_WEBHOOK_SECRET: 'whsec' });
  require('../server/zoom')._reset();
  global.fetch = async (url, opts) => {
    if (String(url).startsWith(base)) return realFetch(url, opts);
    calls.push({ url: String(url), body: opts.body });
    const J = o => new Response(JSON.stringify(o), { status: 201, headers: { 'Content-Type': 'application/json' } });
    if (url.includes('zoom.us/oauth/token')) return J({ access_token: 'ztok', expires_in: 3600 });
    if (url.includes('/v2/users/me/meetings')) return J({ id: 98765, join_url: 'https://zoom.us/j/98765?pwd=x', start_url: 'https://zoom.us/s/98765', password: 'x' });
    return new Response('{}', { status: 404 });
  };
  try {
    assert.equal((await u('POST', '/api/admin/moderation', { key: 'event:' + r.body.id, statut: 'approuve' })).status, 403);
    const ok = await a('POST', '/api/admin/moderation', { key: 'event:' + r.body.id, statut: 'approuve' });
    assert.equal(ok.body.zoom, 'cree');
    const meeting = JSON.parse(calls.find(c => c.url.includes('/meetings')).body);
    assert.equal(meeting.topic, 'Atelier numérique');
    assert.equal(meeting.timezone, 'Africa/Libreville');
    // Publié : le lien n'est jamais dans les données publiques
    const pub = (await client()('GET', '/api/bootstrap')).body;
    const e = pub.events.find(x => x.id === r.body.id);
    assert.ok(e && e.publie && e.lienPret);
    assert.ok(!JSON.stringify(pub).includes('zoom.us/j/98765'));
    // Rejoindre : connexion obligatoire, puis lien renvoyé et demande enregistrée
    assert.equal((await client()('POST', `/api/events/${r.body.id}/join`)).status, 401);
    const j = await autre('POST', `/api/events/${r.body.id}/join`);
    assert.equal(j.body.url, 'https://zoom.us/j/98765?pwd=x');
    await autre('POST', `/api/events/${r.body.id}/join`);
    // Notification Zoom signée : validation de l'adresse, puis participant connecté
    const crypto = require('crypto');
    const send = async obj => { const raw = JSON.stringify(obj), ts = String(Math.floor(Date.now() / 1000));
      const sig = 'v0=' + crypto.createHmac('sha256', 'whsec').update(`v0:${ts}:${raw}`).digest('hex');
      return realFetch(base + '/api/zoom/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-zm-request-timestamp': ts, 'x-zm-signature': sig }, body: raw }); };
    const v = await (await send({ event: 'endpoint.url_validation', payload: { plainToken: 'abc' } })).json();
    assert.equal(v.encryptedToken, crypto.createHmac('sha256', 'whsec').update('abc').digest('hex'));
    assert.equal((await send({ event: 'meeting.participant_joined', payload: { object: { id: 98765, participant: { user_name: 'Awa', email: 'awa@exemple.ga', participant_uuid: 'p1', join_time: new Date().toISOString() } } } })).status, 200);
    const bad = await realFetch(base + '/api/zoom/webhook', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-zm-request-timestamp': String(Math.floor(Date.now() / 1000)), 'x-zm-signature': 'v0=faux' }, body: '{}' });
    assert.equal(bad.status, 401);
    // Tableau de bord administrateur
    const ad = (await a('GET', '/api/admin')).body.evStats[r.body.id];
    assert.deepEqual([ad.inscrits, ad.demandes, ad.demandeurs, ad.connexions, ad.enLigne], [1, 2, 1, 1, 1]);
    const det = (await a('GET', '/api/admin/events/' + r.body.id)).body;
    assert.equal(det.inscrits[0].email, 'public@exemple.ga');
    assert.equal(det.participants[0].nom, 'Awa');
    await send({ event: 'meeting.participant_left', payload: { object: { id: 98765, participant: { participant_uuid: 'p1', leave_time: new Date().toISOString() } } } });
    assert.equal((await a('GET', '/api/admin')).body.evStats[r.body.id].enLigne, 0);
    // Lien manuel (Google Meet, Teams…) et contribution sur cet événement
    assert.equal((await a('POST', `/api/admin/events/${r.body.id}/link`, { lien: 'javascript:x' })).status, 400);
    assert.equal((await a('POST', `/api/admin/events/${r.body.id}/link`, { lien: 'https://meet.google.com/abc' })).status, 200);
    assert.equal((await autre('POST', '/api/contributions', { ev: r.body.id, type: 'Idée', txt: 'Super' })).status, 201);
  } finally {
    global.fetch = realFetch;
    ['ZOOM_ACCOUNT_ID', 'ZOOM_CLIENT_ID', 'ZOOM_CLIENT_SECRET', 'ZOOM_WEBHOOK_SECRET'].forEach(k => delete process.env[k]);
  }
  // Sans Zoom : création refusée avec un message clair ; l'événement d'exemple refuse les connexions trop tôt
  assert.equal((await a('POST', `/api/admin/events/${r.body.id}/zoom`)).status, 409);
  assert.equal((await autre('POST', '/api/events/dossier/join')).status, 409);
});

test('rôles sur un projet, mise en relation mentor-bénéficiaire, rendez-vous et respect des engagements', async () => {
  const a = client(), mentor = client(), boursier = client(), autre = client();
  if ((await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD })).status !== 200) await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  const ids = {};
  for (const [c, mail, nom, type] of [[mentor, 'r-mentor@exemple.ga', 'Marc Mentor', 'accompagnateur'], [boursier, 'r-boursier@exemple.ga', 'Béa Boursière', 'porteur'], [autre, 'r-autre@exemple.ga', 'Autre Membre', 'les_deux']]) {
    await c('POST', '/api/auth/register', { email: mail, password: PWD });
    ids[mail] = (await c('GET', '/api/bootstrap')).body.me.id;
    assert.equal((await c('PUT', '/api/profile', { ...PROFILE, nom, type, email: mail })).status, 200);
  }
  assert.equal((await mentor('GET', '/api/bootstrap')).body.profile.type, 'accompagnateur');
  const mId = ids['r-mentor@exemple.ga'], bId = ids['r-boursier@exemple.ga'];
  // Seul un administrateur attribue un rôle
  const role = { projet: 'mbolo-savoir', uid: mId, role: 'mentor', benef: bId, mission: 'Mentorat professionnel', frequence: 'mensuel', debut: new Date(Date.now() - 75 * 864e5).toISOString().slice(0, 10) };
  assert.equal((await mentor('POST', '/api/admin/roles', role)).status, 403);
  assert.equal((await a('POST', '/api/admin/roles', { ...role, role: 'pirate' })).status, 400);
  assert.equal((await a('POST', '/api/admin/roles', { ...role, benef: mId })).status, 400);
  const r = await a('POST', '/api/admin/roles', role);
  assert.equal(r.status, 201);
  // 75 jours sans rendez-vous tenu pour un rythme mensuel : en retard
  let esp = (await mentor('GET', '/api/espace')).body;
  assert.equal(esp.roles.length, 1);
  assert.equal(esp.roles[0].suivi.etat, 'en_retard');
  assert.equal(esp.roles[0].benefNom, 'Béa Boursière');
  assert.equal(esp.roles[0].benefEmail, 'r-boursier@exemple.ga');
  // La personne accompagnée voit son mentor ; un autre membre ne voit rien
  const eb = (await boursier('GET', '/api/espace')).body;
  assert.equal(eb.roles[0].nom, 'Marc Mentor');
  assert.equal((await autre('GET', '/api/espace')).body.roles.length, 0);
  assert.equal((await autre('POST', `/api/roles/${r.body.id}/suivis`, { start: new Date().toISOString() })).status, 404);
  // Rendez-vous passé avec compte rendu (tenu), puis rendez-vous à venir
  const passe = await mentor('POST', `/api/roles/${r.body.id}/suivis`, { start: new Date(Date.now() - 2 * 864e5).toISOString(), duree: 60, format: 'Visio', objet: 'Point de rentrée', cr: 'Inscription validée' });
  assert.equal(passe.status, 201);
  const futur = await boursier('POST', `/api/roles/${r.body.id}/suivis`, { start: new Date(Date.now() + 20 * 864e5).toISOString(), objet: 'Révisions' });
  assert.equal(futur.status, 201);
  assert.equal((await mentor('PUT', `/api/suivis/${futur.body.id}`, { statut: 'tenu' })).status, 400); // pas encore eu lieu
  esp = (await mentor('GET', '/api/espace')).body;
  const s = esp.roles[0].suivi;
  assert.equal(s.etat, 'a_jour');
  assert.equal(s.realises, 1);
  assert.equal(s.attendus, 2);
  assert.equal(s.taux, 50);
  assert.ok(s.prochain);
  // Confirmation par l'autre participant uniquement
  assert.equal((await mentor('POST', `/api/suivis/${passe.body.id}/confirm`)).status, 409);
  assert.equal((await boursier('POST', `/api/suivis/${passe.body.id}/confirm`)).status, 200);
  assert.ok((await boursier('GET', '/api/espace')).body.roles[0].suivis.find(x => x.id === passe.body.id).confirme);
  // Suppression : seulement par la personne qui l'a créé
  assert.equal((await mentor('DELETE', `/api/suivis/${futur.body.id}`)).status, 403);
  assert.equal((await boursier('DELETE', `/api/suivis/${futur.body.id}`)).status, 200);
  // Équipe publique du projet, tableau administrateur, suspension
  const pub = (await client()('GET', '/api/bootstrap')).body;
  assert.ok(pub.equipes.some(e => e.projet === 'mbolo-savoir' && e.uid === mId && e.role === 'mentor'));
  assert.ok(!pub.equipes.some(e => e.uid === bId));
  assert.equal((await a('GET', '/api/admin')).body.roles.find(x => x.id === r.body.id).suivi.realises, 1);
  assert.equal((await a('PUT', `/api/admin/roles/${r.body.id}`, { statut: 'suspendu' })).status, 200);
  assert.equal((await mentor('GET', '/api/espace')).body.roles[0].suivi.etat, 'suspendu');
  assert.equal((await mentor('POST', `/api/roles/${r.body.id}/suivis`, { start: new Date().toISOString() })).status, 409);
  // Donateur régulier : l'engagement se mesure aux dons payés ; l'espace liste aussi les dons et événements
  const d = await a('POST', '/api/admin/roles', { projet: 'mbolo-savoir', uid: ids['r-autre@exemple.ga'], role: 'donateur', frequence: 'mensuel', montant: 10000, debut: new Date().toISOString().slice(0, 10) });
  assert.equal(d.status, 201);
  await autre('POST', '/api/donations', { projet: 'mbolo-savoir', amount: 10000, method: 'mm', phone: '+24177000000' });
  const ea = (await autre('GET', '/api/espace')).body;
  assert.equal(ea.roles[0].role, 'donateur');
  assert.equal(ea.roles[0].suivi.etat, 'a_jour');
  assert.equal(ea.dons.length, 1);
  assert.equal(ea.dons[0].statut, 'demo');
  assert.equal((await a('DELETE', `/api/admin/roles/${d.body.id}`)).status, 200);
  assert.equal((await autre('GET', '/api/espace')).body.roles.length, 0);
});

test('compléments : réponse du porteur avec documents, publiés avec le projet', async () => {
  const a = client(), p = client(), x = client();
  if ((await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD })).status !== 200) await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  await p('POST', '/api/auth/register', { email: 'd-porteur@exemple.ga', password: PWD });
  await p('PUT', '/api/profile', { ...PROFILE, nom: 'Paul Porteur', type: 'porteur' });
  await x('POST', '/api/auth/register', { email: 'd-autre@exemple.ga', password: PWD });
  const sub = (await p('POST', '/api/submissions', { titre: 'Forage solidaire', desc: 'Un forage pour le village', montant: 2000000 })).body.id;
  await a('POST', '/api/admin/moderation', { key: 'projet:' + sub, statut: 'complements', note: 'Joignez le devis' });
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
  const up = (c, pid, buf, nom) => c('POST', `/api/projets/${pid}/documents?nom=${encodeURIComponent(nom)}&titre=${encodeURIComponent('Devis du foreur')}`, buf, { 'Content-Type': 'application/pdf' });
  assert.equal((await up(x, 'c-' + sub, pdf, 'devis.pdf')).status, 403);
  assert.equal((await up(p, 'c-' + sub, Buffer.from('<html><script>alert(1)</script>'), 'devis.pdf')).status, 415);
  const d = await up(p, 'c-' + sub, pdf, 'devis.pdf');
  assert.equal(d.status, 201);
  assert.equal((await p('POST', `/api/submissions/${sub}/reponse`, { texte: 'Voici le devis demandé.' })).status, 201);
  assert.equal((await x('POST', `/api/submissions/${sub}/reponse`, { texte: 'pirate' })).status, 404);
  // Avant publication : visible du porteur et de l'admin, pas du public
  assert.equal((await client()('GET', '/api/documents/' + d.body.id)).status, 404);
  assert.equal((await p('GET', '/api/documents/' + d.body.id)).status, 200);
  const mine = (await p('GET', '/api/bootstrap')).body.mySubs.find(s => s.id === sub);
  assert.equal(mine.docs.length, 1); assert.equal(mine.reponses[0].texte, 'Voici le devis demandé.');
  const adm = (await a('GET', '/api/admin')).body.subs.find(s => s.id === sub);
  assert.equal(adm.docs[0].titre, 'Devis du foreur'); assert.equal(adm.reponses.length, 1);
  // Après approbation : document public sur la fiche du projet
  await a('POST', '/api/admin/moderation', { key: 'projet:' + sub, statut: 'approuve' });
  const proj = (await client()('GET', '/api/bootstrap')).body.projects.find(x => x.id === 'c-' + sub);
  assert.equal(proj.docs[0].nom, 'devis.pdf');
  const r = await fetch(base + '/api/documents/' + d.body.id);
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'application/pdf'); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  // L'équipe peut documenter un projet existant ; un autre membre ne peut rien supprimer
  assert.equal((await up(a, 'mbolo-savoir', pdf, 'statuts.pdf')).status, 201);
  assert.equal((await x('DELETE', '/api/documents/' + d.body.id)).status, 404);
  assert.equal((await p('DELETE', '/api/documents/' + d.body.id)).status, 200);
});

test('vote de la communauté sur une sélection de projets', async () => {
  const a = client(), m1 = client(), m2 = client(), sansProfil = client();
  if ((await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD })).status !== 200) await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  for (const [c, mail] of [[m1, 'v-un@exemple.ga'], [m2, 'v-deux@exemple.ga']]) { await c('POST', '/api/auth/register', { email: mail, password: PWD }); await c('PUT', '/api/profile', { ...PROFILE, type: 'accompagnateur' }); }
  await sansProfil('POST', '/api/auth/register', { email: 'v-trois@exemple.ga', password: PWD });
  const cloture = new Date(Date.now() + 7 * 864e5).toISOString();
  assert.equal((await m1('POST', '/api/admin/scrutins', { titre: 'x', projets: ['manioc', 'biblio'], cloture })).status, 403);
  assert.equal((await a('POST', '/api/admin/scrutins', { titre: 'Prochain projet', projets: ['manioc'], cloture })).status, 400);
  const sc = await a('POST', '/api/admin/scrutins', { titre: 'Prochain projet soutenu', desc: 'Choisissez', projets: ['manioc', 'biblio', 'api'], cloture, anciens: true });
  assert.equal(sc.status, 201);
  const id = sc.body.id;
  // Membre avec profil : vote, peut changer d'avis ; résultats cachés au public pendant le vote
  assert.equal((await m1('POST', `/api/scrutins/${id}/vote`, { projet: 'inconnu' })).status, 400);
  assert.equal((await m1('POST', `/api/scrutins/${id}/vote`, { projet: 'manioc' })).status, 200);
  assert.equal((await m1('POST', `/api/scrutins/${id}/vote`, { projet: 'biblio' })).status, 200);
  assert.equal((await m2('POST', `/api/scrutins/${id}/vote`, { projet: 'biblio' })).status, 200);
  assert.equal((await sansProfil('POST', `/api/scrutins/${id}/vote`, { projet: 'biblio' })).status, 409);
  assert.equal((await client()('POST', `/api/scrutins/${id}/vote`, { projet: 'biblio' })).status, 401);
  let pub = (await m1('GET', '/api/bootstrap')).body.scrutins.find(s => s.id === id);
  assert.equal(pub.etat, 'ouvert'); assert.equal(pub.participants, 2); assert.equal(pub.resultats, null); assert.equal(pub.monVote, 'biblio');
  assert.equal((await a('GET', '/api/bootstrap')).body.scrutins.find(s => s.id === id).resultats.biblio, 2);
  // Inscrit après l'ouverture : refusé
  const tard = client(); await tard('POST', '/api/auth/register', { email: 'v-tard@exemple.ga', password: PWD }); await tard('PUT', '/api/profile', PROFILE);
  assert.equal((await tard('POST', `/api/scrutins/${id}/vote`, { projet: 'biblio' })).status, 403);
  // Clôture, résultats publics, projet retenu
  assert.equal((await a('PUT', `/api/admin/scrutins/${id}`, { gagnant: 'biblio' })).status, 409);
  assert.equal((await a('PUT', `/api/admin/scrutins/${id}`, { action: 'cloturer' })).status, 200);
  assert.equal((await m2('POST', `/api/scrutins/${id}/vote`, { projet: 'manioc' })).status, 409);
  assert.equal((await a('PUT', `/api/admin/scrutins/${id}`, { gagnant: 'biblio' })).status, 200);
  pub = (await client()('GET', '/api/bootstrap')).body.scrutins.find(s => s.id === id);
  assert.equal(pub.etat, 'clos'); assert.deepEqual(pub.resultats, { manioc: 0, biblio: 2, api: 0 }); assert.equal(pub.gagnant, 'biblio');
});

test('suivre les activités d\'un membre', async () => {
  const a = client(), b = client(), cache = client();
  await a('POST', '/api/auth/register', { email: 'f-a@exemple.ga', password: PWD }); await a('PUT', '/api/profile', { ...PROFILE, nom: 'Alice Suiveuse' });
  await b('POST', '/api/auth/register', { email: 'f-b@exemple.ga', password: PWD }); await b('PUT', '/api/profile', { ...PROFILE, nom: 'Bruno Suivi' });
  await cache('POST', '/api/auth/register', { email: 'f-c@exemple.ga', password: PWD }); await cache('PUT', '/api/profile', { ...PROFILE, nom: 'Caché', visible: false });
  const ida = (await a('GET', '/api/bootstrap')).body.me.id, idb = (await b('GET', '/api/bootstrap')).body.me.id, idc = (await cache('GET', '/api/bootstrap')).body.me.id;
  assert.equal((await client()('POST', '/api/follows/' + idb)).status, 401);
  assert.equal((await a('POST', '/api/follows/' + ida)).status, 400);
  assert.equal((await a('POST', '/api/follows/' + idc)).status, 404);
  assert.equal((await a('POST', '/api/follows/' + idb)).status, 200);
  assert.equal((await a('POST', '/api/follows/' + idb)).status, 200); // sans doublon
  let boot = (await a('GET', '/api/bootstrap')).body;
  assert.deepEqual(boot.follows, [idb]); assert.equal(boot.abonnes[idb], 1);
  assert.equal((await client()('GET', '/api/bootstrap')).body.abonnes[idb], 1);
  assert.equal((await a('DELETE', '/api/follows/' + idb)).status, 200);
  boot = (await a('GET', '/api/bootstrap')).body;
  assert.deepEqual(boot.follows, []); assert.equal(boot.abonnes[idb], undefined);
});

test('données de démonstration : création puis suppression complète, sans toucher aux vraies données', async () => {
  const a = client(), m = client();
  if ((await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD })).status !== 200) await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  await m('POST', '/api/auth/register', { email: 'demo-vrai@exemple.ga', password: PWD }); await m('PUT', '/api/profile', { ...PROFILE, nom: 'Vrai Membre' });
  const avant = (await a('GET', '/api/bootstrap')).body;
  const counts = async () => Object.fromEntries(await Promise.all(['users', 'profiles', 'events', 'projects', 'contributions', 'links', 'moderation', 'scrutins', 'follows', 'project_roles', 'suivis', 'project_docs', 'submissions', 'engagements'].map(async t => [t, (await db.one(`SELECT COUNT(*)::int AS n FROM ${t}`)).n])));
  const c0 = await counts();
  assert.equal((await m('POST', '/api/admin/demo')).status, 403);
  const r = await a('POST', '/api/admin/demo');
  assert.equal(r.status, 201); assert.equal(r.body.membres, 24);
  assert.equal((await a('POST', '/api/admin/demo')).status, 409);
  const pub = (await client()('GET', '/api/bootstrap')).body;
  assert.equal(pub.members.filter(x => x.demo).length, 24);
  assert.ok(pub.events.filter(e => e.publie).length >= avant.events.filter(e => e.publie).length + 4);
  assert.ok(pub.scrutins.some(s => s.titre.startsWith('Vote de démonstration')));
  assert.ok(Object.values(pub.abonnes).some(n => n >= 10));
  assert.equal((await a('GET', '/api/admin')).body.demo, 24);
  // Un compte fictif ne peut pas se connecter
  assert.equal((await client()('POST', '/api/auth/login', { email: 'aicha.mboumba@demo.invalid', password: PWD })).status, 401);
  const d = await a('DELETE', '/api/admin/demo');
  assert.equal(d.status, 200); assert.equal(d.body.membres, 24);
  assert.deepEqual(await counts(), c0);
  assert.ok((await a('GET', '/api/bootstrap')).body.members.some(x => x.nom === 'Vrai Membre'));
});

test('image d\'illustration d\'un projet : porteur et équipe seulement, visible sur la carte', async () => {
  const a = client(), p = client(), x = client();
  if ((await a('POST', '/api/auth/login', { email: 'admin@exemple.ga', password: PWD })).status !== 200) await a('POST', '/api/auth/register', { email: 'admin@exemple.ga', password: PWD });
  await p('POST', '/api/auth/register', { email: 'i-porteur@exemple.ga', password: PWD });
  await p('PUT', '/api/profile', { ...PROFILE, nom: 'Inès Porteuse', type: 'porteur' });
  await x('POST', '/api/auth/register', { email: 'i-autre@exemple.ga', password: PWD });
  const sub = (await p('POST', '/api/submissions', { titre: 'Jardin scolaire', desc: 'Un potager pour l\'école', montant: 500000 })).body.id;
  await a('POST', '/api/admin/moderation', { key: 'projet:' + sub, statut: 'approuve' });
  const pid = 'c-' + sub, jpeg = Buffer.concat([Buffer.from([0xFF, 0xD8, 0xFF, 0xE0]), Buffer.alloc(200)]);
  const put = (c, id, buf) => c('PUT', `/api/projets/${id}/image`, buf, { 'Content-Type': 'image/jpeg' });
  assert.equal((await put(x, pid, jpeg)).status, 403);
  assert.equal((await put(p, pid, Buffer.from('<svg onload="alert(1)"></svg>'))).status, 415);
  assert.equal((await put(p, pid, jpeg)).status, 200);
  const proj = (await client()('GET', '/api/bootstrap')).body.projects.find(z => z.id === pid);
  assert.ok(proj.image);
  const r = await fetch(base + `/api/projets/${pid}/image?v=${proj.image}`);
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/jpeg'); assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
  // L'équipe peut illustrer un projet existant ; un autre membre ne peut pas retirer l'image
  assert.equal((await put(a, 'mbolo-savoir', jpeg)).status, 200);
  assert.equal((await x('DELETE', `/api/projets/${pid}/image`)).status, 403);
  assert.equal((await p('DELETE', `/api/projets/${pid}/image`)).status, 200);
  assert.equal((await fetch(base + `/api/projets/${pid}/image`)).status, 404);
  assert.equal((await client()('GET', '/api/bootstrap')).body.projects.find(z => z.id === pid).image, '');
  await a('DELETE', '/api/projets/mbolo-savoir/image');
});
