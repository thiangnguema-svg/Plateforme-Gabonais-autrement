// Connexion à Zoom (application « Server-to-Server OAuth » du compte Zoom de l'association).
// Activée quand ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID et ZOOM_CLIENT_SECRET sont définis ; sinon, mode démo :
// l'administrateur peut toujours coller à la main un lien de réunion (Zoom, Google Meet, Teams…).
// Le suivi en direct des participants utilise les notifications (webhooks) Zoom, signées avec ZOOM_WEBHOOK_SECRET.
const crypto = require('crypto');

const env = k => (process.env[k] || '').trim();
const configured = () => !!(env('ZOOM_ACCOUNT_ID') && env('ZOOM_CLIENT_ID') && env('ZOOM_CLIENT_SECRET'));
let cached = { token: '', exp: 0 };

async function token(fetchImpl = fetch) {
  if (cached.token && Date.now() < cached.exp) return cached.token;
  const r = await fetchImpl(`https://zoom.us/oauth/token?grant_type=account_credentials&account_id=${encodeURIComponent(env('ZOOM_ACCOUNT_ID'))}`, {
    method: 'POST',
    headers: { Authorization: 'Basic ' + Buffer.from(`${env('ZOOM_CLIENT_ID')}:${env('ZOOM_CLIENT_SECRET')}`).toString('base64') }
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.access_token) throw Object.assign(new Error('Zoom refuse la connexion : vérifiez ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID et ZOOM_CLIENT_SECRET.'), { status: 502, detail: d });
  cached = { token: d.access_token, exp: Date.now() + Math.max(60, (d.expires_in || 3600) - 120) * 1000 };
  return cached.token;
}

// Crée une réunion programmée et renvoie { meetingId, joinUrl, startUrl, password }
async function createMeeting({ titre, description, startsAt, durationMin }, fetchImpl = fetch) {
  const t = await token(fetchImpl);
  const r = await fetchImpl(`https://api.zoom.us/v2/users/${encodeURIComponent(env('ZOOM_USER') || 'me')}/meetings`, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      topic: String(titre).slice(0, 200),
      agenda: String(description || '').slice(0, 2000),
      type: 2,
      start_time: new Date(startsAt).toISOString().replace(/\.\d{3}Z$/, 'Z'),
      duration: durationMin || 60,
      timezone: 'Africa/Libreville',
      settings: { join_before_host: false, waiting_room: true, mute_upon_entry: true, approval_type: 2 }
    })
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || !d.id) throw Object.assign(new Error('Zoom n\'a pas pu créer la réunion' + (d.message ? ' : ' + d.message : '.')), { status: 502, detail: d });
  return { meetingId: String(d.id), joinUrl: d.join_url, startUrl: d.start_url, password: d.password || '' };
}

// Vérifie la signature d'une notification Zoom (en-têtes x-zm-signature et x-zm-request-timestamp)
function verifyWebhook(req, raw) {
  const secret = env('ZOOM_WEBHOOK_SECRET');
  if (!secret) return false;
  const ts = req.get('x-zm-request-timestamp') || '', sig = req.get('x-zm-signature') || '';
  if (!ts || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return false;
  const expected = 'v0=' + crypto.createHmac('sha256', secret).update(`v0:${ts}:${raw}`).digest('hex');
  const a = Buffer.from(sig), b = Buffer.from(expected);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
// Réponse au test de validation de l'adresse de notification demandé par Zoom
function urlValidation(plainToken) {
  return { plainToken, encryptedToken: crypto.createHmac('sha256', env('ZOOM_WEBHOOK_SECRET')).update(plainToken).digest('hex') };
}

module.exports = { configured, createMeeting, verifyWebhook, urlValidation, webhookConfigured: () => !!env('ZOOM_WEBHOOK_SECRET'), _reset: () => { cached = { token: '', exp: 0 }; } };
