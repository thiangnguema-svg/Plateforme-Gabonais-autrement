# Gabonais Autrement

Plateforme citoyenne pour **financer, accompagner et partager** : projets et dons, réseau de compétences des 9 provinces et de la diaspora, événements virtuels avec contributions votables, médiathèque et données ouvertes, fil d'activités et espace d'administration.

## Ce que contient le dépôt

| Dossier | Rôle |
|---|---|
| `public/` | Le site (HTML, CSS, JavaScript), repris du prototype : même charte blanc, bleu marine `#0B2E63` et jaune doré `#F2C230`. |
| `server/` | Le serveur : API, comptes, base de données, paiements. |
| `server/content.js` | Textes modifiables : événements, médiathèque, documents, données. |
| `server/seed-projects.js` | Les projets présentés (le Fonds Mbolo-Savoir et 6 exemples). |
| `test/` | Tests automatiques de l'API. |
| `docs/DEPLOIEMENT.md` | **Guide pas à pas pour mettre le site en ligne.** |
| `docs/PAIEMENTS.md` | **Guide des comptes marchands à ouvrir (Airtel, Moov, Visa, PayPal, virement).** |
| `docs/ZOOM.md` | **Connecter un compte Zoom aux événements (création des réunions, suivi des connexions).** |

## Choix techniques

- **Node.js + Express** : un seul programme sert le site et l'API. Simple à héberger, gratuit ou à quelques euros par mois.
- **PostgreSQL** : base de données standard, proposée gratuitement par Neon ou Supabase. En local et pour les tests, la plateforme utilise PGlite (PostgreSQL embarqué) : rien à installer.
- **Comptes** : e-mail et mot de passe (chiffré avec bcrypt), session par cookie sécurisé, rôle administrateur, réinitialisation du mot de passe par e-mail.
- **Sécurité** : protection contre les requêtes venant d'autres sites, limitation du nombre de tentatives de connexion, en-têtes de sécurité (CSP), coordonnées privées jamais envoyées aux visiteurs.
- **Paiements** : une couche modulaire (`server/payments.js`). Chaque moyen de paiement reste en mode démo tant que ses identifiants ne sont pas fournis.

## Essayer sur son ordinateur

Il faut [Node.js 22](https://nodejs.org) ou plus récent.

```bash
npm install
npm start
```

Ouvrez http://localhost:3000. Le premier compte créé devient administrateur (ou les adresses listées dans `ADMIN_EMAILS`). Les données sont gardées dans le dossier `data/`.

Lancer les tests : `npm test`.

Donner le rôle d'administrateur à un compte existant : `npm run make-admin -- adresse@exemple.com`.

## Mettre en ligne

Suivez [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md).
