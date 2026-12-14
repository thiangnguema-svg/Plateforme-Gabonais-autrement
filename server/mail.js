// Envoi d'e-mails (réinitialisation du mot de passe).
// Configurez SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS et MAIL_FROM (Brevo, Mailjet, Gmail…).
// Sans configuration, le message est écrit dans les journaux du serveur.
let transport = null;
function getTransport() {
  if (transport !== null) return transport;
  if (!process.env.SMTP_HOST) { transport = false; return transport; }
  const nodemailer = require('nodemailer');
  transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: +(process.env.SMTP_PORT || 587),
    secure: +(process.env.SMTP_PORT || 587) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
  });
  return transport;
}
async function sendMail({ to, subject, text }) {
  const t = getTransport();
  if (!t) { console.log(`[e-mail non envoyé : SMTP non configuré] À : ${to} · ${subject}\n${text}`); return false; }
  await t.sendMail({ from: process.env.MAIL_FROM || process.env.SMTP_USER, to, subject, text });
  return true;
}
module.exports = { sendMail, mailConfigured: () => !!process.env.SMTP_HOST };
