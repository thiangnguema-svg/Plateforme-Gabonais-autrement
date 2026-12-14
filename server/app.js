// API et serveur web de la plateforme Gabonais Autrement.
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const bcrypt = require('bcryptjs');
const { rateLimit } = require('express-rate-limit');
const C = require('./content');
const { providerFor, paymentStatus, formActions } = require('./payments');
const { sendMail, mailConfigured } = require('./mail');
const zoom = require('./zoom');

const SESSION_DAYS = 30;
const COOKIE = 'ga_sid';
const PROVINCE_NAMES = C.PROVINCES.map(p => p.n);
const PROJECT_CATS = ['Agriculture', 'Éducation', 'Emploi des jeunes', 'Environnement', 'Santé', 'Énergie', 'Autre'];
const MOD_STATUTS = {
  projet: ['approuve', 'complements', 'refuse'],
  eng: ['accepte', 'decline'],
  membre: ['verifie', 'masque'],
  contrib: ['approuve', 'masque'],
  lien: ['approuve', 'masque'],
  event: ['approuve', 'complements', 'refuse']
};
const PWD_RULES = [
  [v => v.length >= 8, 'au moins 8 caractères'], [v => /[A-ZÀ-Ý]/.test(v), 'une majuscule'],
  [v => /[a-zà-ÿ]/.test(v), 'une minuscule'], [v => /\d/.test(v), 'un chiffre'],
  [v => /[^A-Za-zÀ-ÿ0-9]/.test(v), 'un caractère spécial']
];

class HttpError extends Error { constructor(status, message) { super(message); this.status = status; } }
const fail = (status, message) => { throw new HttpError(status, message); };
const newId = () => crypto.randomUUID();
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const str = (v, max) => String(v ?? '').trim().slice(0, max);
const strList = (v, n, max) => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => str(x, max)).filter(Boolean).slice(0, n);
const iso = d => d ? new Date(d).toISOString() : '';
const isEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const DUMMY_HASH = bcrypt.hashSync('pas-un-vrai-mot-de-passe', 10);

function checkPassword(p) {
  if (typeof p !== 'string' || p.length > 128) fail(400, 'Mot de passe invalide.');
  const miss = PWD_RULES.filter(([t]) => !t(p)).map(([, l]) => l);
  if (miss.length) fail(400, 'Mot de passe trop faible : il manque ' + miss.join(', ') + '.');
}

function createApp({ db, config = {} }) {
  const cfg = {
    production: process.env.NODE_ENV === 'production',
    baseUrl: (process.env.BASE_URL || '').replace(/\/$/, ''),
    adminEmails: (process.env.ADMIN_EMAILS || '').split(',').map(e => e.trim().toLowerCase()).filter(Boolean),
    ...config
  };
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: {
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com'],
        'img-src': ["'self'", 'data:', 'blob:'],
        'form-action': ["'self'", ...formActions()],
        'upgrade-insecure-requests': cfg.production ? [] : null
      }
    },
    crossOriginEmbedderPolicy: false
  }));

  // ---------- Sessions ----------
  const isAdminEmail = email => cfg.adminEmails.includes(String(email).toLowerCase());
  function readCookie(req) {
    const m = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
    return m ? decodeURIComponent(m.slice(COOKIE.length + 1)) : '';
  }
  function setCookie(res, value, maxAgeSec) {
    const parts = [`${COOKIE}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSec}`];
    if (cfg.production) parts.push('Secure');
    res.setHeader('Set-Cookie', parts.join('; '));
  }
  async function startSession(res, userId) {
    const token = crypto.randomBytes(32).toString('hex');
    await db.query(`INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, now() + interval '${SESSION_DAYS} days')`, [sha(token), userId]);
    setCookie(res, token, SESSION_DAYS * 86400);
  }
  app.use(wrap(async (req, res, next) => {
    req.user = null;
    const token = readCookie(req);
    if (token) {
      const u = await db.one(`SELECT u.id, u.email, u.role FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.id = $1 AND s.expires_at > now()`, [sha(token)]);
      if (u) {
        if (u.role !== 'admin' && isAdminEmail(u.email)) { await db.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [u.id]); u.role = 'admin'; }
        req.user = u;
        req.isAdmin = u.role === 'admin';
      }
    }
    next();
  }));

  // Protection CSRF : toute requête qui modifie des données doit porter l'en-tête X-GA (impossible à poser depuis un autre site).
  app.use('/api', (req, res, next) => {
    if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || (req.path.startsWith('/payments/') || req.path === '/zoom/webhook')) return next();
    if (req.get('X-GA') !== '1') return res.status(403).json({ error: 'Requête refusée.' });
    next();
  });
  const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: cfg.authLimit || 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Trop de tentatives. Réessayez dans quelques minutes.' } });
  const writeLimiter = rateLimit({ windowMs: 60 * 1000, limit: cfg.writeLimit || 60, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Trop de requêtes en peu de temps. Réessayez dans un instant.' } });
  app.use('/api', (req, res, next) => (req.method === 'GET' ? next() : writeLimiter(req, res, next)));

  const needUser = req => { if (!req.user) fail(401, 'Connectez-vous pour continuer.'); };
  const needAdmin = req => { needUser(req); if (!req.isAdmin) fail(403, 'Action réservée aux administrateurs.'); };
  const needProfile = async (req, msg) => {
    needUser(req);
    const p = await db.one('SELECT nom FROM profiles WHERE user_id = $1', [req.user.id]);
    if (!p) fail(409, msg || 'Créez votre profil pour continuer.');
    return p;
  };
  const json = express.json({ limit: '100kb' });

  // ---------- Contenus ----------
  app.get('/api/health', wrap(async (req, res) => { await db.query('SELECT 1'); res.json({ ok: true }); }));
  app.get('/api/content', (req, res) => {
    const pay = paymentStatus();
    res.json({ PROVINCES: C.PROVINCES, DISPO: C.DISPO, EVENT_TYPES: C.EVENT_TYPES, zoom: zoom.configured(), MEDIA: C.MEDIA, DOCS: C.DOCS, DATA: C.DATA,
      CONTRIB_TYPES: C.CONTRIB_TYPES, NEWS_CATS: C.NEWS_CATS, payments: pay, paymentLive: Object.values(pay).some(Boolean), mailConfigured: mailConfigured(), contact: process.env.CONTACT_EMAIL || '' });
  });

  async function projectsList() {
    const rows = await db.query(`SELECT p.id, p.data, p.base_collecte, p.base_donateurs, p.submission_id, p.position, p.created_at,
        COALESCE(SUM(d.amount) FILTER (WHERE d.status = 'paye'), 0) AS paye, COUNT(d.id) FILTER (WHERE d.status = 'paye') AS nb
      FROM projects p LEFT JOIN donations d ON d.project_id = p.id GROUP BY p.id ORDER BY p.position, p.created_at`);
    return rows.map(r => ({ ...r.data, id: r.id, dyn: !!r.submission_id, collecte: Number(r.base_collecte) + Number(r.paye), donateurs: Number(r.base_donateurs) + Number(r.nb) }));
  }

  // Événements publiés : exemples de départ, ou propositions approuvées par un administrateur
  async function eventsList(uid, admin) {
    const rows = await db.query(`SELECT e.*, m.statut, m.note,
        (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id)::int AS inscrits,
        p.nom AS porteur
      FROM events e LEFT JOIN moderation m ON m.key = 'event:' || e.id LEFT JOIN profiles p ON p.user_id = e.user_id
      ORDER BY e.starts_at`);
    return rows.filter(e => e.seed || e.statut === 'approuve' || admin || (uid && e.user_id === uid)).map(e => ({
      id: e.id, titre: e.titre, type: e.type, desc: e.descr, intervenants: e.intervenants, start: iso(e.starts_at), duree: e.duration_min,
      exemple: e.exemple, programme: e.data.programme || null, porteur: e.porteur || (e.seed ? 'Équipe Gabonais Autrement' : 'Un membre'), uid: e.user_id,
      publie: e.seed || e.statut === 'approuve', statut: e.seed ? 'approuve' : (e.statut || ''), note: (admin || (uid && e.user_id === uid)) ? (e.note || '') : '',
      inscrits: e.inscrits, lienPret: !!(e.zoom_join_url || e.lien), zoom: !!e.zoom_meeting_id
    }));
  }

  // ---------- Données de la page (tout ce que voit le visiteur) ----------
  app.get('/api/bootstrap', wrap(async (req, res) => {
    const admin = !!req.isAdmin, uid = req.user && req.user.id;
    const modRows = await db.query('SELECT key, type, statut, note, admin_id, at FROM moderation');
    const MOD = {}; modRows.forEach(m => { MOD[m.key] = m; });
    const st = k => (MOD[k] && MOD[k].statut) || '';

    const profs = await db.query(`SELECT p.*, c.email AS c_email, c.tel AS c_tel FROM profiles p LEFT JOIN contacts c ON c.user_id = p.user_id ORDER BY p.updated_at DESC`);
    const names = {}; profs.forEach(p => { names[p.user_id] = p.nom; });
    const members = profs.filter(p => (p.visible || p.user_id === uid) && (admin || p.user_id === uid || st('membre:' + p.user_id) !== 'masque')).map(p => ({
      uid: p.user_id, nom: p.nom, metier: p.metier, ville: p.ville, province: p.province, pays: p.pays, skills: p.skills, dispo: p.dispo,
      photo: p.photo_id || '', joined: iso(p.joined_at), at: iso(p.updated_at), visible: p.visible, isMe: p.user_id === uid,
      email: uid && p.partage ? p.c_email : '', tel: uid && p.partage ? p.c_tel : ''
    })).filter(m => m.visible || m.isMe);

    const contribs = await db.query(`SELECT c.*, (SELECT COUNT(*) FROM votes v WHERE v.contribution_id = c.id) AS votes FROM contributions c ORDER BY c.created_at DESC`);
    const myVotes = uid ? (await db.query('SELECT contribution_id FROM votes WHERE user_id = $1', [uid])).map(r => r.contribution_id) : [];
    const contributions = contribs.filter(c => admin || c.user_id === uid || st('contrib:' + c.id) !== 'masque').map(c => ({
      id: c.id, uid: c.user_id, ev: c.event_id, type: c.type, txt: c.txt, at: iso(c.created_at), votes: Number(c.votes), voted: myVotes.includes(c.id), masque: st('contrib:' + c.id) === 'masque'
    }));
    const links = (await db.query('SELECT * FROM links ORDER BY created_at DESC LIMIT 300'))
      .filter(l => admin || l.user_id === uid || st('lien:' + l.id) !== 'masque')
      .map(l => ({ id: l.id, uid: l.user_id, cat: l.cat, titre: l.titre, url: l.url, at: iso(l.created_at), masque: st('lien:' + l.id) === 'masque' }));
    const engagements = (await db.query('SELECT id, user_id, project_id, besoin, format, dispo, created_at FROM engagements ORDER BY created_at'))
      .filter(e => admin || e.user_id === uid || st('eng:' + e.id) !== 'decline')
      .map(e => ({ id: e.id, uid: e.user_id, projet: e.project_id, besoin: e.besoin, format: e.format, dispo: e.dispo, at: iso(e.created_at) }));

    // Statuts publics (badges « vérifié », « acceptée »…). Les notes ne sont envoyées qu'aux administrateurs.
    const moderation = {};
    modRows.forEach(m => { if (admin || !(m.key.startsWith('projet:') || m.key.startsWith('event:'))) moderation[m.key] = { statut: m.statut, at: iso(m.at), ...(admin ? { note: m.note, par: m.admin_id } : {}) }; });

    let me = null, profile = null, contact = null, mySubs = [], evReg = [];
    if (uid) {
      me = { id: uid, email: req.user.email, role: req.user.role };
      const p = profs.find(x => x.user_id === uid);
      if (p) profile = { nom: p.nom, metier: p.metier, ville: p.ville, province: p.province, pays: p.pays, skills: p.skills, dispo: p.dispo, visible: p.visible, partage: p.partage, photo: p.photo_id || '', joined: iso(p.joined_at) };
      const c = await db.one('SELECT * FROM contacts WHERE user_id = $1', [uid]);
      if (c) contact = { email: c.email, tel: c.tel, quartier: c.quartier, gps: c.gps_lat != null ? { lat: c.gps_lat, lng: c.gps_lng } : null };
      mySubs = (await db.query('SELECT * FROM submissions WHERE user_id = $1 ORDER BY created_at', [uid])).map(s => {
        const m = MOD['projet:' + s.id];
        return { id: s.id, titre: s.titre, at: iso(s.created_at), statut: m ? m.statut : '', note: m ? m.note : '' };
      });
      evReg = (await db.query('SELECT event_id FROM event_registrations WHERE user_id = $1', [uid])).map(r => r.event_id);
    }
    // Noms des auteurs (y compris ceux qui ne sont pas sur la carte)
    const authorNames = {};
    [...contributions, ...links, ...engagements].forEach(x => { if (names[x.uid]) authorNames[x.uid] = names[x.uid]; });
    if (admin) Object.assign(authorNames, names);

    const events = await eventsList(uid, admin);
    const visibleEv = new Set(events.filter(e => e.publie || admin).map(e => e.id));
    res.json({ me, profile, contact, mySubs, evReg, myVotes, events, members, contributions: contributions.filter(c => visibleEv.has(c.ev) || c.uid === uid), links, engagements, moderation, names: authorNames, projects: await projectsList() });
  }));

  // ---------- Comptes ----------
  app.post('/api/auth/register', authLimiter, json, wrap(async (req, res) => {
    const email = str(req.body.email, 120).toLowerCase(), password = req.body.password;
    if (!isEmail(email)) fail(400, 'Adresse e-mail invalide.');
    checkPassword(password);
    if (await db.one('SELECT id FROM users WHERE email = $1', [email])) fail(409, 'Un compte existe déjà avec cette adresse. Connectez-vous ou réinitialisez votre mot de passe.');
    const id = newId(), hash = await bcrypt.hash(password, 10);
    const count = await db.one('SELECT COUNT(*)::int AS n FROM users');
    // Le tout premier compte devient administrateur si aucune adresse ADMIN_EMAILS n'est définie.
    const role = isAdminEmail(email) || (count.n === 0 && !cfg.adminEmails.length) ? 'admin' : 'membre';
    await db.query('INSERT INTO users (id, email, password_hash, role) VALUES ($1, $2, $3, $4)', [id, email, hash, role]);
    await startSession(res, id);
    res.status(201).json({ ok: true, role });
  }));

  app.post('/api/auth/login', authLimiter, json, wrap(async (req, res) => {
    const email = str(req.body.email, 120).toLowerCase(), password = String(req.body.password || '');
    const u = await db.one('SELECT id, password_hash FROM users WHERE email = $1', [email]);
    const ok = await bcrypt.compare(password, u ? u.password_hash : DUMMY_HASH);
    if (!u || !ok) fail(401, 'E-mail ou mot de passe incorrect.');
    await db.query('DELETE FROM sessions WHERE expires_at < now()');
    await startSession(res, u.id);
    res.json({ ok: true });
  }));

  app.post('/api/auth/logout', wrap(async (req, res) => {
    const token = readCookie(req);
    if (token) await db.query('DELETE FROM sessions WHERE id = $1', [sha(token)]);
    setCookie(res, '', 0);
    res.json({ ok: true });
  }));

  app.post('/api/auth/password', json, wrap(async (req, res) => {
    needUser(req);
    const u = await db.one('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!(await bcrypt.compare(String(req.body.current || ''), u.password_hash))) fail(400, 'Le mot de passe actuel est incorrect.');
    checkPassword(req.body.next);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(req.body.next, 10), req.user.id]);
    await db.query('DELETE FROM sessions WHERE user_id = $1 AND id <> $2', [req.user.id, sha(readCookie(req))]);
    res.json({ ok: true });
  }));

  app.post('/api/auth/forgot', authLimiter, json, wrap(async (req, res) => {
    const email = str(req.body.email, 120).toLowerCase();
    const u = await db.one('SELECT id FROM users WHERE email = $1', [email]);
    if (u) {
      const token = crypto.randomBytes(32).toString('hex');
      await db.query('DELETE FROM password_resets WHERE user_id = $1', [u.id]);
      await db.query(`INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1, $2, now() + interval '1 hour')`, [sha(token), u.id]);
      const base = cfg.baseUrl || `${req.protocol}://${req.get('host')}`;
      await sendMail({ to: email, subject: 'Gabonais Autrement : réinitialiser votre mot de passe',
        text: `Bonjour,\n\nPour choisir un nouveau mot de passe, ouvrez ce lien (valable 1 heure) :\n${base}/#reinitialiser=${token}\n\nSi vous n'avez rien demandé, ignorez ce message.\n\nGabonais Autrement` }).catch(e => console.error('E-mail non envoyé :', e.message));
    }
    res.json({ ok: true }); // même réponse que le compte existe ou non
  }));

  app.post('/api/auth/reset', authLimiter, json, wrap(async (req, res) => {
    const r = await db.one('SELECT user_id FROM password_resets WHERE token_hash = $1 AND expires_at > now()', [sha(String(req.body.token || ''))]);
    if (!r) fail(400, 'Ce lien a expiré ou a déjà servi. Refaites une demande.');
    checkPassword(req.body.password);
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [await bcrypt.hash(req.body.password, 10), r.user_id]);
    await db.query('DELETE FROM password_resets WHERE user_id = $1', [r.user_id]);
    await db.query('DELETE FROM sessions WHERE user_id = $1', [r.user_id]);
    await startSession(res, r.user_id);
    res.json({ ok: true });
  }));

  app.delete('/api/account', json, wrap(async (req, res) => {
    needUser(req);
    const u = await db.one('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
    if (!(await bcrypt.compare(String(req.body.password || ''), u.password_hash))) fail(400, 'Mot de passe incorrect.');
    await db.query('DELETE FROM users WHERE id = $1', [req.user.id]);
    setCookie(res, '', 0);
    res.json({ ok: true });
  }));

  // ---------- Profil, coordonnées, photo ----------
  app.put('/api/profile', json, wrap(async (req, res) => {
    needUser(req);
    const b = req.body || {}, uid = req.user.id;
    const nom = str(b.nom, 80), metier = str(b.metier, 80), ville = str(b.ville, 60);
    if (!nom || !metier || !ville) fail(400, 'Nom, métier et ville sont obligatoires.');
    const province = PROVINCE_NAMES.includes(b.province) || b.province === 'Diaspora' ? b.province : fail(400, 'Province inconnue.');
    const skills = strList(b.skills, 5, 40).map(s => s[0].toUpperCase() + s.slice(1));
    if (!skills.length) fail(400, 'Indiquez au moins une compétence.');
    const dispo = (Array.isArray(b.dispo) ? b.dispo : []).filter(k => k in C.DISPO);
    const email = str(b.email, 120), tel = str(b.tel, 30);
    if (email && !isEmail(email)) fail(400, 'Adresse e-mail de contact invalide.');
    let lat = null, lng = null;
    if (b.gps && b.gps.lat !== undefined && b.gps.lat !== null && b.gps.lat !== '') {
      lat = Number(b.gps.lat); lng = Number(b.gps.lng);
      if (!isFinite(lat) || !isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) fail(400, 'Point GPS invalide.');
      lat = Math.round(lat * 1e5) / 1e5; lng = Math.round(lng * 1e5) / 1e5;
    }
    let photo = b.photo ? String(b.photo) : null;
    if (photo && !(await db.one('SELECT id FROM photos WHERE id = $1 AND user_id = $2', [photo, uid]))) photo = null;
    await db.query(`INSERT INTO profiles (user_id, nom, metier, skills, province, ville, pays, dispo, visible, partage, photo_id)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      ON CONFLICT (user_id) DO UPDATE SET nom=$2, metier=$3, skills=$4, province=$5, ville=$6, pays=$7, dispo=$8, visible=$9, partage=$10, photo_id=$11, updated_at=now()`,
      [uid, nom, metier, JSON.stringify(skills), province, ville, str(b.pays, 60), JSON.stringify(dispo), b.visible !== false, !!b.partage, photo]);
    await db.query(`INSERT INTO contacts (user_id, email, tel, quartier, gps_lat, gps_lng) VALUES ($1,$2,$3,$4,$5,$6)
      ON CONFLICT (user_id) DO UPDATE SET email=$2, tel=$3, quartier=$4, gps_lat=$5, gps_lng=$6, updated_at=now()`,
      [uid, email || req.user.email, tel, str(b.quartier, 80), lat, lng]);
    // Supprime les photos qui ne servent plus
    await db.query('DELETE FROM photos WHERE user_id = $1 AND id IS DISTINCT FROM $2', [uid, photo]);
    res.json({ ok: true });
  }));

  app.delete('/api/profile', wrap(async (req, res) => {
    needUser(req);
    await db.query('DELETE FROM profiles WHERE user_id = $1', [req.user.id]);
    await db.query('DELETE FROM contacts WHERE user_id = $1', [req.user.id]);
    await db.query('DELETE FROM photos WHERE user_id = $1', [req.user.id]);
    res.json({ ok: true });
  }));

  const imageType = buf => {
    if (buf.length > 3 && buf[0] === 0xFF && buf[1] === 0xD8 && buf[2] === 0xFF) return 'image/jpeg';
    if (buf.length > 8 && buf.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]))) return 'image/png';
    if (buf.length > 12 && buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP') return 'image/webp';
    return null;
  };
  app.post('/api/photos', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '1500kb' }), wrap(async (req, res) => {
    needUser(req);
    if (!Buffer.isBuffer(req.body) || !req.body.length) fail(400, 'Image manquante.');
    const mime = imageType(req.body);
    if (!mime) fail(415, 'Ce format n\'est pas accepté. Choisissez une image JPG, PNG ou WebP.');
    const n = await db.one('SELECT COUNT(*)::int AS n FROM photos WHERE user_id = $1', [req.user.id]);
    if (n.n >= 5) await db.query(`DELETE FROM photos WHERE user_id = $1 AND id NOT IN (SELECT photo_id FROM profiles WHERE user_id = $1 AND photo_id IS NOT NULL)`, [req.user.id]);
    const id = crypto.randomBytes(16).toString('hex');
    await db.query('INSERT INTO photos (id, user_id, mime, data) VALUES ($1, $2, $3, $4)', [id, req.user.id, mime, req.body]);
    res.status(201).json({ id });
  }));
  app.get('/api/photos/:id', wrap(async (req, res) => {
    if (!/^[0-9a-f]{32}$/.test(req.params.id)) fail(404, 'Photo introuvable.');
    const p = await db.one('SELECT mime, data FROM photos WHERE id = $1', [req.params.id]);
    if (!p) fail(404, 'Photo introuvable.');
    res.set({ 'Content-Type': p.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Content-Type-Options': 'nosniff' });
    res.send(Buffer.from(p.data));
  }));

  // ---------- Projets, propositions d'aide ----------
  app.post('/api/submissions', json, wrap(async (req, res) => {
    await needProfile(req, 'Créez votre profil avant de proposer un projet : il sert de fiche porteur.');
    const b = req.body || {};
    const titre = str(b.titre, 120), desc = str(b.desc, 2000);
    if (!titre || !desc) fail(400, 'Le titre et la description sont obligatoires.');
    const n = await db.one(`SELECT COUNT(*)::int AS n FROM submissions WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [req.user.id]);
    if (n.n >= 5) fail(429, 'Vous avez déjà envoyé 5 projets aujourd\'hui. Réessayez demain.');
    const id = newId();
    await db.query('INSERT INTO submissions (id, user_id, titre, cat, province, montant, descr, skills) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, req.user.id, titre, PROJECT_CATS.includes(b.cat) ? b.cat : 'Autre', PROVINCE_NAMES.includes(b.province) ? b.province : '',
        Math.max(0, Math.min(1e12, Math.round(+b.montant || 0))), desc, JSON.stringify(strList(b.skills, 6, 60))]);
    res.status(201).json({ id });
  }));

  app.post('/api/engagements', json, wrap(async (req, res) => {
    await needProfile(req, 'Créez votre profil pour proposer votre aide : il sera joint à votre proposition.');
    const b = req.body || {};
    if (!(await db.one('SELECT id FROM projects WHERE id = $1', [str(b.projet, 80)]))) fail(404, 'Projet introuvable.');
    const id = newId();
    await db.query('INSERT INTO engagements (id, user_id, project_id, besoin, format, dispo, message) VALUES ($1,$2,$3,$4,$5,$6,$7)',
      [id, req.user.id, str(b.projet, 80), str(b.besoin, 80), str(b.format, 60), str(b.dispo, 60), str(b.message, 1500)]);
    res.status(201).json({ id });
  }));

  // ---------- Événements ----------
  app.post('/api/contributions', json, wrap(async (req, res) => {
    needUser(req);
    const b = req.body || {}, txt = str(b.txt, 1000);
    if (!txt) fail(400, 'La contribution est vide.');
    const ev = str(b.ev, 80);
    if (!(await publishedEvent(ev))) fail(404, 'Événement introuvable.');
    const id = newId();
    await db.query('INSERT INTO contributions (id, user_id, event_id, type, txt) VALUES ($1,$2,$3,$4,$5)',
      [id, req.user.id, ev, C.CONTRIB_TYPES.includes(b.type) ? b.type : 'Idée', txt]);
    res.status(201).json({ id });
  }));
  app.delete('/api/contributions/:id', wrap(async (req, res) => {
    needUser(req);
    const r = await db.query(`DELETE FROM contributions WHERE id = $1 AND (user_id = $2 OR $3) RETURNING id`, [req.params.id, req.user.id, !!req.isAdmin]);
    if (!r.length) fail(404, 'Contribution introuvable.');
    res.json({ ok: true });
  }));
  app.post('/api/contributions/:id/vote', wrap(async (req, res) => {
    needUser(req);
    if (!(await db.one('SELECT id FROM contributions WHERE id = $1', [req.params.id]))) fail(404, 'Contribution introuvable.');
    const del = await db.query('DELETE FROM votes WHERE user_id = $1 AND contribution_id = $2 RETURNING user_id', [req.user.id, req.params.id]);
    if (!del.length) await db.query('INSERT INTO votes (user_id, contribution_id) VALUES ($1, $2)', [req.user.id, req.params.id]);
    res.json({ voted: !del.length });
  }));
  async function publishedEvent(id) {
    return db.one(`SELECT e.* FROM events e LEFT JOIN moderation m ON m.key = 'event:' || e.id WHERE e.id = $1 AND (e.seed OR m.statut = 'approuve')`, [id]);
  }
  // Un membre propose un événement : il sera publié après validation
  app.post('/api/events', json, wrap(async (req, res) => {
    await needProfile(req, 'Créez votre profil avant de proposer un événement.');
    const b = req.body || {}, titre = str(b.titre, 160), descr = str(b.desc, 3000);
    if (!titre || !descr) fail(400, 'Le titre et la description sont obligatoires.');
    const start = new Date(b.start);
    if (isNaN(start)) fail(400, 'Indiquez la date et l\'heure de l\'événement.');
    if (start < new Date(Date.now() + 3600 * 1000)) fail(400, 'La date doit être dans le futur.');
    const duree = Math.max(15, Math.min(480, Math.round(+b.duree || 90)));
    const n = await db.one(`SELECT COUNT(*)::int AS n FROM events WHERE user_id = $1 AND created_at > now() - interval '1 day'`, [req.user.id]);
    if (n.n >= 5) fail(429, 'Vous avez déjà proposé 5 événements aujourd\'hui. Réessayez demain.');
    const id = newId();
    await db.query('INSERT INTO events (id, user_id, titre, type, descr, intervenants, starts_at, duration_min) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [id, req.user.id, titre, C.EVENT_TYPES.includes(b.type) ? b.type : C.EVENT_TYPES[0], descr, str(b.intervenants, 300), start.toISOString(), duree]);
    res.status(201).json({ id });
  }));
  // Le porteur peut retirer sa proposition tant qu'elle n'est pas publiée ; un administrateur peut toujours retirer un événement
  app.delete('/api/events/:id', wrap(async (req, res) => {
    needUser(req);
    const e = await db.one(`SELECT e.user_id, e.seed, m.statut FROM events e LEFT JOIN moderation m ON m.key = 'event:' || e.id WHERE e.id = $1`, [req.params.id]);
    if (!e || (!req.isAdmin && (e.user_id !== req.user.id || e.statut === 'approuve'))) fail(404, 'Événement introuvable.');
    await db.query('DELETE FROM events WHERE id = $1', [req.params.id]);
    await db.query('DELETE FROM moderation WHERE key = $1', ['event:' + req.params.id]);
    res.json({ ok: true });
  }));
  // Demande de connexion : réservée aux membres connectés, de 30 minutes avant le début à 30 minutes après la fin
  app.post('/api/events/:id/join', wrap(async (req, res) => {
    needUser(req);
    const e = await publishedEvent(req.params.id);
    if (!e) fail(404, 'Événement introuvable.');
    const start = new Date(e.starts_at).getTime(), end = start + e.duration_min * 60000, now = Date.now();
    if (!req.isAdmin && now < start - 30 * 60000) fail(409, 'La salle ouvre 30 minutes avant le début de l\'événement.');
    if (!req.isAdmin && now > end + 30 * 60000) fail(410, 'Cet événement est terminé.');
    const url = e.zoom_join_url || e.lien;
    if (!url) fail(409, 'Le lien de connexion n\'est pas encore disponible. Réessayez un peu plus tard.');
    await db.query('INSERT INTO event_registrations (user_id, event_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [req.user.id, e.id]);
    await db.query('INSERT INTO event_joins (user_id, event_id) VALUES ($1, $2)', [req.user.id, e.id]);
    res.json({ url });
  }));
  app.post('/api/events/:id/register', wrap(async (req, res) => {
    needUser(req);
    if (!(await publishedEvent(req.params.id))) fail(404, 'Événement introuvable.');
    const del = await db.query('DELETE FROM event_registrations WHERE user_id = $1 AND event_id = $2 RETURNING user_id', [req.user.id, req.params.id]);
    if (!del.length) await db.query('INSERT INTO event_registrations (user_id, event_id) VALUES ($1, $2)', [req.user.id, req.params.id]);
    res.json({ registered: !del.length });
  }));

  // ---------- Fil d'actualité ----------
  app.post('/api/links', json, wrap(async (req, res) => {
    needUser(req);
    const b = req.body || {}, titre = str(b.titre, 200), url = str(b.url, 500);
    if (!titre) fail(400, 'Le titre est obligatoire.');
    if (!/^https?:\/\/[^\s]+$/i.test(url)) fail(400, "L'adresse doit commencer par https:// ou http://");
    const id = newId();
    await db.query('INSERT INTO links (id, user_id, cat, titre, url) VALUES ($1,$2,$3,$4,$5)', [id, req.user.id, C.NEWS_CATS.includes(b.cat) ? b.cat : C.NEWS_CATS[0], titre, url]);
    res.status(201).json({ id });
  }));
  app.delete('/api/links/:id', wrap(async (req, res) => {
    needUser(req);
    const r = await db.query(`DELETE FROM links WHERE id = $1 AND (user_id = $2 OR $3) RETURNING id`, [req.params.id, req.user.id, !!req.isAdmin]);
    if (!r.length) fail(404, 'Lien introuvable.');
    res.json({ ok: true });
  }));

  // ---------- Notifications Zoom : participants connectés ----------
  app.post('/api/zoom/webhook', express.raw({ type: '*/*', limit: '200kb' }), wrap(async (req, res) => {
    const raw = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
    if (!zoom.verifyWebhook(req, raw)) fail(401, 'Signature invalide.');
    const b = JSON.parse(raw || '{}');
    if (b.event === 'endpoint.url_validation') return res.json(zoom.urlValidation(String(b.payload && b.payload.plainToken || '')));
    const o = (b.payload && b.payload.object) || {}, p = o.participant || {};
    const ev = o.id ? await db.one('SELECT id FROM events WHERE zoom_meeting_id = $1', [String(o.id)]) : null;
    if (ev && b.event === 'meeting.participant_joined') {
      await db.query('INSERT INTO zoom_participants (event_id, participant_uuid, user_name, email, joined_at) VALUES ($1,$2,$3,$4,$5)',
        [ev.id, str(p.participant_uuid || p.user_id, 120), str(p.user_name, 120), str(p.email, 120), p.join_time ? new Date(p.join_time).toISOString() : new Date().toISOString()]);
    }
    if (ev && b.event === 'meeting.participant_left') {
      await db.query(`UPDATE zoom_participants SET left_at = $3 WHERE id = (SELECT id FROM zoom_participants WHERE event_id = $1 AND participant_uuid = $2 AND left_at IS NULL ORDER BY joined_at DESC LIMIT 1)`,
        [ev.id, str(p.participant_uuid || p.user_id, 120), p.leave_time ? new Date(p.leave_time).toISOString() : new Date().toISOString()]);
    }
    res.json({ ok: true });
  }));

  // ---------- Dons ----------
  const baseUrl = req => cfg.baseUrl || `${req.protocol}://${req.get('host')}`;
  app.post('/api/donations', json, wrap(async (req, res) => {
    const b = req.body || {};
    const project = await db.one('SELECT id, data FROM projects WHERE id = $1', [str(b.projet, 80)]);
    if (!project) fail(404, 'Projet introuvable.');
    const amount = Math.round(+b.amount || 0);
    if (!(amount >= 500 && amount <= 50000000)) fail(400, 'Le montant doit être compris entre 500 et 50 000 000 FCFA.');
    const method = ['mm', 'cb', 'paypal', 'vir'].includes(b.method) ? b.method : 'mm';
    const phone = str(b.phone, 30);
    const provider = providerFor(method);
    if (provider.live && method === 'mm' && phone.replace(/\D/g, '').length < 8) fail(400, 'Indiquez votre numéro Mobile Money.');
    const id = newId();
    const email = str(b.email || (req.user && req.user.email), 120);
    await db.query(`INSERT INTO donations (id, project_id, user_id, amount, method, anonymous, donor_email, donor_phone, status, provider)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [id, project.id, req.user ? req.user.id : null, amount, method, !!b.anonymous, email, phone, provider.live ? 'en_attente' : 'demo', provider.name]);
    const prof = req.user ? await db.one('SELECT nom FROM profiles WHERE user_id = $1', [req.user.id]) : null;
    let r;
    try {
      r = await provider.create({
        donation: { id, amount, method, donor_phone: phone, donor_email: email, donor_name: prof ? prof.nom : '', anonymous: !!b.anonymous },
        project: { id: project.id, titre: project.data.titre },
        base: baseUrl(req), returnUrl: `${baseUrl(req)}/#don-${id}`
      });
    } catch (e) {
      await db.query(`UPDATE donations SET status = 'echec' WHERE id = $1`, [id]);
      if (e.detail) console.error('Paiement refusé par le prestataire :', JSON.stringify(e.detail).slice(0, 500));
      throw e;
    }
    if (r.providerRef) await db.query('UPDATE donations SET provider_ref = $1 WHERE id = $2', [r.providerRef, id]);
    res.status(201).json({ id, status: r.status, demo: !provider.live, redirectUrl: r.redirectUrl || null, form: r.form || null, instructions: r.instructions || null });
  }));
  // Suivi d'un don (page « merci ») : informations minimales, sans données personnelles
  app.get('/api/donations/:id', wrap(async (req, res) => {
    const d = await db.one('SELECT d.id, d.amount, d.method, d.status, d.project_id, p.data->>\'titre\' AS titre FROM donations d LEFT JOIN projects p ON p.id = d.project_id WHERE d.id = $1', [str(req.params.id, 80)]);
    if (!d) fail(404, 'Don introuvable.');
    res.json({ id: d.id, amount: Number(d.amount), method: d.method, status: d.status, projet: d.project_id, titre: d.titre });
  }));
  async function markPaid(donationId, providerRef, amount) {
    const d = await db.one('SELECT amount FROM donations WHERE id = $1', [donationId]);
    if (!d) fail(404, 'Don introuvable.');
    if (amount && Number(d.amount) !== amount) fail(400, 'Montant incohérent.');
    await db.query(`UPDATE donations SET status = 'paye', paid_at = now(), provider_ref = COALESCE(NULLIF($2, ''), provider_ref) WHERE id = $1 AND status <> 'paye'`, [donationId, providerRef || '']);
  }
  // Notification E-Billing (Airtel Money, Moov Money, carte)
  const { ebilling, paypal } = require('./payments');
  app.post('/api/payments/ebilling/notify', express.json({ limit: '50kb' }), express.urlencoded({ extended: false, limit: '50kb' }), wrap(async (req, res) => {
    const n = ebilling.parseNotification(req);
    await markPaid(n.donationId, n.providerRef, n.amount);
    res.json({ ok: true });
  }));
  // Retour de PayPal après validation par le donateur : capture du paiement
  app.get('/api/payments/paypal/retour', wrap(async (req, res) => {
    const d = await db.one(`SELECT id, provider_ref FROM donations WHERE id = $1 AND provider = 'paypal'`, [str(req.query.don, 80)]);
    if (!d) return res.redirect('/#projets');
    if (d.provider_ref && String(req.query.token || '') === d.provider_ref) {
      const c = await paypal.capture(d.provider_ref);
      if (c.paid) await markPaid(d.id, d.provider_ref);
    }
    res.redirect('/#don-' + d.id);
  }));

  // ---------- Données ouvertes ----------
  const csv = rows => rows.map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  app.get('/api/donnees/membres.csv', wrap(async (req, res) => {
    const rows = await db.query(`SELECT p.province, s.skill, COUNT(*)::int AS n FROM profiles p
      LEFT JOIN moderation m ON m.key = 'membre:' || p.user_id, jsonb_array_elements_text(p.skills) AS s(skill)
      WHERE p.visible AND (m.statut IS NULL OR m.statut <> 'masque') GROUP BY 1, 2 ORDER BY 1, 3 DESC`);
    res.type('text/csv; charset=utf-8').attachment('membres-par-province.csv').send('﻿' + csv([['province', 'competence', 'membres'], ...rows.map(r => [r.province, r.skill, r.n])]));
  }));
  app.get('/api/donnees/projets.csv', wrap(async (req, res) => {
    const list = await projectsList();
    res.type('text/csv; charset=utf-8').attachment('projets.csv').send('﻿' + csv([['projet', 'theme', 'province', 'objectif_fcfa', 'collecte_fcfa', 'donateurs', 'exemple'],
      ...list.map(p => [p.titre, p.cat, p.province, p.objectif, p.collecte, p.donateurs, p.exemple ? 'oui' : 'non'])]));
  }));

  // ---------- Administration ----------
  app.get('/api/admin', wrap(async (req, res) => {
    needAdmin(req);
    const subs = (await db.query('SELECT * FROM submissions ORDER BY created_at DESC')).map(s => ({
      id: s.id, uid: s.user_id, titre: s.titre, cat: s.cat, prov: s.province, montant: Number(s.montant), desc: s.descr, skills: s.skills, at: iso(s.created_at) }));
    const contacts = {};
    (await db.query('SELECT u.id AS uid, u.email AS account_email, c.email, c.tel, c.quartier, c.gps_lat, c.gps_lng FROM users u LEFT JOIN contacts c ON c.user_id = u.id')).forEach(c => {
      contacts[c.uid] = { email: c.email || c.account_email, tel: c.tel || '', quartier: c.quartier || '', gps: c.gps_lat != null ? { lat: c.gps_lat, lng: c.gps_lng } : null };
    });
    const props = {};
    (await db.query(`SELECT id, message FROM engagements WHERE message <> ''`)).forEach(e => { props[e.id] = e.message; });
    const profils = (await db.query('SELECT * FROM profiles ORDER BY joined_at DESC')).map(p => ({
      uid: p.user_id, nom: p.nom, metier: p.metier, ville: p.ville, province: p.province, pays: p.pays, skills: p.skills, dispo: p.dispo,
      photo: p.photo_id || '', joined: iso(p.joined_at), at: iso(p.updated_at), visible: p.visible }));
    const journal = (await db.query('SELECT key, statut, note, admin_id, at FROM moderation_log ORDER BY at DESC LIMIT 500')).map(l => ({ ...l, at: iso(l.at) }));
    const dons = await db.one(`SELECT COUNT(*) FILTER (WHERE status = 'paye')::int AS payes, COALESCE(SUM(amount) FILTER (WHERE status = 'paye'), 0) AS total,
      COUNT(*) FILTER (WHERE status = 'demo')::int AS demo, COUNT(*) FILTER (WHERE status = 'en_attente')::int AS attente FROM donations`);
    const users = await db.one('SELECT COUNT(*)::int AS n FROM users');
    const donsListe = (await db.query(`SELECT d.id, d.project_id, d.amount, d.method, d.status, d.provider, d.donor_email, d.donor_phone, d.anonymous, d.created_at, d.paid_at, p.nom
      FROM donations d LEFT JOIN profiles p ON p.user_id = d.user_id WHERE d.status <> 'demo' ORDER BY d.created_at DESC LIMIT 200`)).map(d => ({ ...d, amount: Number(d.amount), created_at: iso(d.created_at), paid_at: iso(d.paid_at) }));
    const evStats = {};
    (await db.query(`SELECT e.id, e.zoom_meeting_id, e.lien, e.zoom_start_url,
        (SELECT COUNT(*) FROM event_registrations r WHERE r.event_id = e.id)::int AS inscrits,
        (SELECT COUNT(*) FROM event_joins j WHERE j.event_id = e.id)::int AS demandes,
        (SELECT COUNT(DISTINCT j.user_id) FROM event_joins j WHERE j.event_id = e.id)::int AS demandeurs,
        (SELECT COUNT(*) FROM zoom_participants z WHERE z.event_id = e.id)::int AS connexions,
        (SELECT COUNT(*) FROM zoom_participants z WHERE z.event_id = e.id AND z.left_at IS NULL)::int AS en_ligne
      FROM events e`)).forEach(e => { evStats[e.id] = { inscrits: e.inscrits, demandes: e.demandes, demandeurs: e.demandeurs, connexions: e.connexions, enLigne: e.en_ligne, zoom: e.zoom_meeting_id || '', lien: e.lien, startUrl: e.zoom_start_url || '' }; });
    res.json({ evStats, zoom: { api: zoom.configured(), webhook: zoom.webhookConfigured() }, subs, contacts, props, profils, journal, dons: { ...dons, total: Number(dons.total) }, donsListe, comptes: users.n, payments: paymentStatus() });
  }));

  async function applyProjectDecision(subId, statut) {
    const pid = 'c-' + subId;
    if (statut === 'approuve') {
      const s = await db.one('SELECT s.*, p.nom FROM submissions s LEFT JOIN profiles p ON p.user_id = s.user_id WHERE s.id = $1', [subId]);
      if (!s) fail(404, 'Projet soumis introuvable.');
      const montant = Number(s.montant), desc = s.descr;
      const data = { titre: s.titre, cat: s.cat || 'Autre', province: s.province, ville: '', tint: 'blue-soft',
        resume: desc.length > 150 ? desc.slice(0, 150) + '…' : desc, benef: 'Bénéficiaires décrits par le porteur', desc,
        porteur: s.nom || 'Membre de la communauté', porteurNote: 'projet validé par la modération', porteurUid: s.user_id,
        objectif: montant, acc: 0, jours: null, statut: 'Proposé par la communauté', lancement: ['—', 'date à préciser'],
        budget: [['Montant recherché', montant]], budgetNote: 'Budget détaillé à compléter par le porteur.',
        besoins: (s.skills || []).map(c => ({ c, d: 'Besoin indiqué par le porteur', s: 'Ouvert' })),
        maj: "Projet publié après validation par l'équipe de modération.",
        majDate: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) };
      await db.query(`INSERT INTO projects (id, data, submission_id) VALUES ($1, $2, $3) ON CONFLICT (id) DO UPDATE SET data = $2`, [pid, JSON.stringify(data), subId]);
    } else {
      await db.query('DELETE FROM projects WHERE id = $1', [pid]);
    }
  }
  app.post('/api/admin/moderation', json, wrap(async (req, res) => {
    needAdmin(req);
    const key = str(req.body.key, 120), statut = String(req.body.statut || ''), note = str(req.body.note, 600);
    const [type, id] = [key.slice(0, key.indexOf(':')), key.slice(key.indexOf(':') + 1)];
    if (!MOD_STATUTS[type] || !id) fail(400, 'Élément inconnu.');
    if (!MOD_STATUTS[type].includes(statut)) fail(400, 'Décision impossible pour cet élément.');
    if ((statut === 'refuse' || statut === 'complements') && !note) fail(400, statut === 'refuse' ? 'Indiquez dans la note le motif du refus.' : 'Précisez dans la note les compléments attendus.');
    if (type === 'projet') await applyProjectDecision(id, statut);
    if (type === 'event' && !(await db.one('SELECT id FROM events WHERE id = $1', [id]))) fail(404, 'Événement introuvable.');
    await db.query(`INSERT INTO moderation (key, type, statut, note, admin_id, at) VALUES ($1,$2,$3,$4,$5, now())
      ON CONFLICT (key) DO UPDATE SET statut = $3, note = $4, admin_id = $5, at = now()`, [key, type, statut, note, req.user.id]);
    await db.query('INSERT INTO moderation_log (key, statut, note, admin_id) VALUES ($1,$2,$3,$4)', [key, statut, note, req.user.id]);
    // Événement approuvé : réunion Zoom créée automatiquement si Zoom est connecté
    let zoomInfo = null;
    if (type === 'event' && statut === 'approuve' && zoom.configured()) {
      const e = await db.one('SELECT zoom_meeting_id FROM events WHERE id = $1', [id]);
      if (!e.zoom_meeting_id) {
        try { await createZoomFor(id); zoomInfo = 'cree'; }
        catch (err) { zoomInfo = 'erreur'; console.error('Zoom :', err.message, err.detail ? JSON.stringify(err.detail).slice(0, 300) : ''); }
      }
    }
    res.json({ ok: true, zoom: zoomInfo });
  }));
  app.delete('/api/admin/moderation/:key', wrap(async (req, res) => {
    needAdmin(req);
    const key = req.params.key;
    if (key.startsWith('projet:')) await db.query('DELETE FROM projects WHERE id = $1', ['c-' + key.slice(7)]);
    await db.query('DELETE FROM moderation WHERE key = $1', [key]);
    await db.query('INSERT INTO moderation_log (key, statut, admin_id) VALUES ($1, $2, $3)', [key, 'annule', req.user.id]);
    res.json({ ok: true });
  }));
  // Confirmation manuelle d'un virement reçu sur le compte bancaire
  app.post('/api/admin/donations/:id/confirm', wrap(async (req, res) => {
    needAdmin(req);
    const r = await db.query(`UPDATE donations SET status = 'paye', paid_at = now() WHERE id = $1 AND status = 'en_attente' AND method = 'vir' RETURNING id`, [req.params.id]);
    if (!r.length) fail(404, 'Virement introuvable ou déjà confirmé.');
    await db.query('INSERT INTO moderation_log (key, statut, admin_id) VALUES ($1, $2, $3)', ['don:' + req.params.id, 'virement_recu', req.user.id]);
    res.json({ ok: true });
  }));
  // Détail d'un événement : inscrits, demandes de connexion, participants Zoom
  app.get('/api/admin/events/:id', wrap(async (req, res) => {
    needAdmin(req);
    const id = req.params.id;
    const inscrits = (await db.query(`SELECT r.user_id, r.created_at, u.email, p.nom, c.tel FROM event_registrations r JOIN users u ON u.id = r.user_id
      LEFT JOIN profiles p ON p.user_id = r.user_id LEFT JOIN contacts c ON c.user_id = r.user_id WHERE r.event_id = $1 ORDER BY r.created_at`, [id]))
      .map(r => ({ uid: r.user_id, nom: r.nom || '', email: r.email, tel: r.tel || '', at: iso(r.created_at) }));
    const demandes = (await db.query(`SELECT j.user_id, j.at, u.email, p.nom FROM event_joins j LEFT JOIN users u ON u.id = j.user_id LEFT JOIN profiles p ON p.user_id = j.user_id
      WHERE j.event_id = $1 ORDER BY j.at DESC LIMIT 500`, [id])).map(r => ({ uid: r.user_id, nom: r.nom || '', email: r.email || '', at: iso(r.at) }));
    const participants = (await db.query('SELECT user_name, email, joined_at, left_at FROM zoom_participants WHERE event_id = $1 ORDER BY joined_at DESC LIMIT 1000', [id]))
      .map(r => ({ nom: r.user_name, email: r.email, joined: iso(r.joined_at), left: iso(r.left_at) }));
    res.json({ inscrits, demandes, participants });
  }));
  async function createZoomFor(eventId) {
    const e = await db.one('SELECT * FROM events WHERE id = $1', [eventId]);
    if (!e) fail(404, 'Événement introuvable.');
    const m = await zoom.createMeeting({ titre: e.titre, description: e.descr, startsAt: e.starts_at, durationMin: e.duration_min });
    await db.query('UPDATE events SET zoom_meeting_id = $2, zoom_join_url = $3, zoom_start_url = $4, zoom_password = $5 WHERE id = $1', [eventId, m.meetingId, m.joinUrl, m.startUrl, m.password]);
    return m;
  }
  app.post('/api/admin/events/:id/zoom', wrap(async (req, res) => {
    needAdmin(req);
    if (!zoom.configured()) fail(409, 'Zoom n\'est pas encore connecté : ajoutez ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID et ZOOM_CLIENT_SECRET (voir docs/ZOOM.md), ou collez un lien de réunion.');
    const m = await createZoomFor(req.params.id);
    res.json({ ok: true, meetingId: m.meetingId });
  }));
  app.post('/api/admin/events/:id/link', json, wrap(async (req, res) => {
    needAdmin(req);
    const lien = str(req.body.lien, 500);
    if (lien && !/^https:\/\/[^\s]+$/i.test(lien)) fail(400, 'Le lien doit commencer par https://');
    const r = await db.query('UPDATE events SET lien = $2 WHERE id = $1 RETURNING id', [req.params.id, lien]);
    if (!r.length) fail(404, 'Événement introuvable.');
    res.json({ ok: true });
  }));
  app.post('/api/admin/members/:uid/hide', wrap(async (req, res) => {
    needAdmin(req);
    await db.query('UPDATE profiles SET visible = false WHERE user_id = $1', [req.params.uid]);
    res.json({ ok: true });
  }));

  // ---------- Fichiers du site ----------
  app.use('/api', (req, res) => res.status(404).json({ error: 'Adresse inconnue.' }));
  app.use(express.static(path.join(__dirname, '..', 'public'), { maxAge: cfg.production ? '1h' : 0, index: 'index.html' }));
  app.get('*', (req, res) => res.sendFile(path.join(__dirname, '..', 'public', 'index.html')));

  // ---------- Erreurs ----------
  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    const message = status === 413 ? 'Fichier ou texte trop volumineux.' : status >= 500 && !(err instanceof HttpError) ? 'Erreur du serveur. Réessayez dans un instant.' : err.message;
    res.status(status).json({ error: message });
  });
  return app;
}

async function seedProjects(db) {
  const seed = require('./seed-projects');
  const keepExamples = process.env.SEED_EXEMPLES !== 'false';
  for (const e of C.SEED_EVENTS) {
    if (e.exemple && !keepExamples) { await db.query('DELETE FROM events WHERE id = $1 AND seed', [e.id]); continue; }
    await db.query(`INSERT INTO events (id, titre, type, descr, intervenants, starts_at, duration_min, seed, exemple, data) VALUES ($1,$2,$3,$4,$5,$6,$7,true,$8,$9)
      ON CONFLICT (id) DO UPDATE SET titre = $2, type = $3, descr = $4, intervenants = $5, starts_at = $6, duration_min = $7, exemple = $8, data = $9`,
      [e.id, e.titre, e.type, e.descr, e.intervenants || '', e.start, e.duree || 90, !!e.exemple, JSON.stringify({ programme: e.programme || null })]);
  }
  for (const [i, p] of seed.entries()) {
    const { collecte, donateurs, ...data } = p;
    if (p.exemple && !keepExamples) { await db.query('DELETE FROM projects WHERE id = $1 AND submission_id IS NULL', [p.id]); continue; }
    await db.query(`INSERT INTO projects (id, data, base_collecte, base_donateurs, position) VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (id) DO UPDATE SET data = $2, base_collecte = $3, base_donateurs = $4, position = $5`,
      [p.id, JSON.stringify(data), collecte || 0, donateurs || 0, i]);
  }
}

module.exports = { createApp, seedProjects };
