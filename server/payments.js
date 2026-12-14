// Paiements des dons : une couche modulaire, un « connecteur » par moyen de paiement.
//
//   Moyen de paiement          Connecteur          Activé quand…
//   mm   Airtel Money / Moov   ebilling            EBILLING_USERNAME et EBILLING_SHARED_KEY sont définis
//   cb   Carte Visa/Mastercard ebilling            idem (E-Billing accepte aussi les cartes)
//   paypal  PayPal (diaspora)  paypal              PAYPAL_CLIENT_ID et PAYPAL_CLIENT_SECRET sont définis
//   vir  Virement bancaire     virement            BANK_IBAN est défini (confirmation manuelle par un administrateur)
//
// Un moyen de paiement dont le connecteur n'est pas configuré reste en MODE DÉMO :
// le don est enregistré avec le statut « demo », aucun argent ne circule et il n'est pas compté dans la collecte.
// Pour ajouter un autre prestataire (PVit, pawaPay, CinetPay…), écrivez un objet sur le modèle de « ebilling »
// et indiquez-le dans PAY_MM_PROVIDER ou PAY_CB_PROVIDER.
const crypto = require('crypto');

const XAF_PER_EUR = 655.957; // parité fixe du franc CFA (CEMAC)
const env = k => (process.env[k] || '').trim();

// ---------- Mode démo ----------
const demo = {
  name: 'demo', live: false,
  async create() { return { status: 'demo' }; }
};

// ---------- E-Billing (Digitech Africa, Gabon) : Airtel Money, Moov Money, Visa/Mastercard ----------
// Principe : 1) le serveur crée une facture (e-bill) ; 2) le donateur est envoyé sur le portail E-Billing
// où il choisit Airtel, Moov ou carte ; 3) E-Billing notifie le serveur, puis ramène le donateur sur le site.
// Les adresses et noms de champs ci-dessous suivent l'API E-Billing v1 ; vérifiez-les avec la documentation
// remise à l'ouverture du compte marchand (environnement de test « lab » puis production).
const ebilling = {
  name: 'ebilling',
  get live() { return !!(env('EBILLING_USERNAME') && env('EBILLING_SHARED_KEY')); },
  apiUrl: () => env('EBILLING_API_URL') || 'https://lab.billing-easy.net/api/v1/merchant/e_bills',
  portalUrl: () => env('EBILLING_PORTAL_URL') || 'https://test.billing-easy.net',
  async create({ donation, project, returnUrl, fetchImpl = fetch }) {
    const auth = Buffer.from(`${env('EBILLING_USERNAME')}:${env('EBILLING_SHARED_KEY')}`).toString('base64');
    const r = await fetchImpl(ebilling.apiUrl(), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: 'Basic ' + auth },
      body: JSON.stringify({
        payer_email: donation.donor_email || env('MAIL_FROM') || 'don@exemple.ga',
        payer_msisdn: (donation.donor_phone || '').replace(/[^\d]/g, ''),
        payer_name: donation.anonymous ? 'Donateur anonyme' : (donation.donor_name || 'Donateur'),
        amount: donation.amount,
        short_description: `Don : ${project.titre}`.slice(0, 100),
        external_reference: donation.id,
        expiry_period: 60
      })
    });
    const data = await r.json().catch(() => ({}));
    const billId = data && data.e_bill && (data.e_bill.bill_id || data.e_bill.billingid);
    if (!r.ok || !billId) throw Object.assign(new Error('Le prestataire de paiement ne répond pas. Réessayez dans un instant.'), { status: 502, detail: data });
    return {
      status: 'en_attente', providerRef: String(billId),
      // Le navigateur envoie ce formulaire au portail E-Billing
      form: { action: ebilling.portalUrl(), fields: { invoice_number: String(billId), eb_callbackurl: returnUrl } }
    };
  },
  // Notification envoyée par E-Billing à /api/payments/ebilling/notify?cle=EBILLING_CALLBACK_TOKEN
  parseNotification(req) {
    const token = env('EBILLING_CALLBACK_TOKEN');
    if (!token || !safeEqual(req.query.cle || '', token)) throw Object.assign(new Error('Notification refusée.'), { status: 403 });
    const b = req.body || {};
    return { donationId: String(b.reference || b.external_reference || ''), providerRef: String(b.billingid || b.bill_id || ''),
      amount: Math.round(+b.amount || 0), paid: true, detail: String(b.paymentsystem || '') };
  }
};

// ---------- PayPal (dons de la diaspora, en euros) ----------
// API « Orders v2 » : création d'une commande, le donateur valide sur PayPal, puis le serveur « capture » le paiement.
// PayPal n'accepte pas le franc CFA : le montant est converti en euros à la parité fixe (1 € = 655,957 FCFA).
const paypal = {
  name: 'paypal',
  get live() { return !!(env('PAYPAL_CLIENT_ID') && env('PAYPAL_CLIENT_SECRET')); },
  base: () => env('PAYPAL_ENV') === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com',
  async token(fetchImpl = fetch) {
    const r = await fetchImpl(paypal.base() + '/v1/oauth2/token', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + Buffer.from(`${env('PAYPAL_CLIENT_ID')}:${env('PAYPAL_CLIENT_SECRET')}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: 'grant_type=client_credentials'
    });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.access_token) throw Object.assign(new Error('PayPal ne répond pas. Réessayez dans un instant.'), { status: 502 });
    return d.access_token;
  },
  eur: xaf => (Math.round(xaf / XAF_PER_EUR * 100) / 100).toFixed(2),
  async create({ donation, project, base, fetchImpl = fetch }) {
    const t = await paypal.token(fetchImpl);
    const r = await fetchImpl(paypal.base() + '/v2/checkout/orders', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json', 'PayPal-Request-Id': donation.id },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [{ reference_id: donation.id, custom_id: donation.id, description: `Don : ${project.titre}`.slice(0, 120),
          amount: { currency_code: 'EUR', value: paypal.eur(donation.amount) } }],
        application_context: { brand_name: 'Gabonais Autrement', locale: 'fr-FR', user_action: 'PAY_NOW', shipping_preference: 'NO_SHIPPING',
          return_url: `${base}/api/payments/paypal/retour?don=${donation.id}`, cancel_url: `${base}/#projet-${project.id}` }
      })
    });
    const d = await r.json().catch(() => ({}));
    const link = (d.links || []).find(l => l.rel === 'approve' || l.rel === 'payer-action');
    if (!r.ok || !link) throw Object.assign(new Error('PayPal ne répond pas. Réessayez dans un instant.'), { status: 502, detail: d });
    return { status: 'en_attente', providerRef: d.id, redirectUrl: link.href };
  },
  async capture(orderId, fetchImpl = fetch) {
    const t = await paypal.token(fetchImpl);
    const r = await fetchImpl(`${paypal.base()}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`, {
      method: 'POST', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }
    });
    const d = await r.json().catch(() => ({}));
    // Déjà capturée : on relit la commande
    if (!r.ok && d && d.details && d.details.some(x => x.issue === 'ORDER_ALREADY_CAPTURED')) return { paid: true };
    return { paid: r.ok && d.status === 'COMPLETED' };
  }
};

// ---------- Virement bancaire (diaspora) ----------
const virement = {
  name: 'virement',
  get live() { return !!env('BANK_IBAN'); },
  async create({ donation }) {
    return { status: 'en_attente', instructions: {
      titulaire: env('BANK_HOLDER') || 'Gabonais Autrement', banque: env('BANK_NAME'), iban: env('BANK_IBAN'), bic: env('BANK_BIC'),
      reference: 'DON-' + donation.id.slice(0, 8).toUpperCase()
    } };
  }
};

const CONNECTEURS = { demo, ebilling, paypal, virement };
const METHODS = {
  mm: () => CONNECTEURS[env('PAY_MM_PROVIDER') || 'ebilling'] || demo,
  cb: () => CONNECTEURS[env('PAY_CB_PROVIDER') || 'ebilling'] || demo,
  paypal: () => paypal,
  vir: () => virement
};
// Renvoie le connecteur à utiliser pour un moyen de paiement (ou le mode démo s'il n'est pas configuré)
function providerFor(method) {
  const p = (METHODS[method] || (() => demo))();
  return p.live ? p : demo;
}
// État de chaque moyen de paiement, affiché sur le site
function paymentStatus() {
  const s = {};
  Object.keys(METHODS).forEach(m => { s[m] = providerFor(m).live; });
  return s;
}
function formActions() {
  return ebilling.live ? [new URL(ebilling.portalUrl()).origin] : [];
}
function safeEqual(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

module.exports = { providerFor, paymentStatus, formActions, ebilling, paypal, virement, safeEqual, XAF_PER_EUR };
