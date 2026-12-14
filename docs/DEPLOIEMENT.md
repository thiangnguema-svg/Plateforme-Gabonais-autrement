# Mettre Gabonais Autrement en ligne, pas à pas

Ce guide est écrit pour quelqu'un qui n'est pas informaticien. Comptez environ une heure la première fois. Vous n'avez rien à installer sur votre ordinateur : tout se fait dans le navigateur.

## Ce qu'il vous faut

| Service | À quoi il sert | Prix de départ |
|---|---|---|
| **GitHub** | Garde le code du site. Le dépôt `Plateforme-Gabonais-autrement` est déjà prêt. | Gratuit |
| **Neon** ([neon.com](https://neon.com)) | La base de données : comptes, profils, projets, dons. | Gratuit (1 Go de données, largement assez pour démarrer) |
| **Render** ([render.com](https://render.com)) | Fait tourner le site et le rend accessible sur Internet. | Gratuit (le site « s'endort » après 15 minutes sans visite et met environ une minute à se réveiller), ou **7 $ par mois** pour un site toujours éveillé |
| **Un nom de domaine** (facultatif) | Une adresse comme `gabonais-autrement.org`. | Environ 10 à 20 € par an |
| **Brevo** ([brevo.com](https://www.brevo.com)) (facultatif) | Envoie les e-mails « mot de passe oublié ». | Gratuit jusqu'à 300 e-mails par jour |

Recommandation : commencez avec les offres gratuites pour tester, puis passez Render à 7 $ par mois avant d'annoncer le site au public, pour que les visiteurs n'attendent pas le réveil.

---

## Étape 1 : créer la base de données (Neon)

1. Allez sur [neon.com](https://neon.com) et cliquez sur **Sign up**. Inscrivez-vous avec votre compte GitHub, c'est le plus simple.
2. Créez un projet : nom `gabonais-autrement`, version de PostgreSQL proposée par défaut, région **AWS Europe Central (Frankfurt)** (la plus proche du Gabon).
3. Sur la page du projet, cliquez sur **Connect**. Copiez l'adresse de connexion qui commence par `postgresql://…` et se termine par `?sslmode=require`.
4. Gardez-la de côté (dans une note privée) : c'est votre `DATABASE_URL`. **Ne la partagez avec personne**, elle donne accès à toutes les données.

Les tables sont créées automatiquement au premier démarrage du site.

## Étape 2 : mettre le site en ligne (Render)

1. Allez sur [render.com](https://render.com), cliquez sur **Get Started** et inscrivez-vous avec votre compte GitHub.
2. Autorisez Render à voir le dépôt `Plateforme-Gabonais-autrement` quand il le demande.
3. Cliquez sur **New +** puis **Web Service**, et choisissez le dépôt `Plateforme-Gabonais-autrement`.
4. Remplissez :
   - **Name** : `gabonais-autrement`
   - **Region** : Frankfurt (EU Central)
   - **Branch** : `main`
   - **Runtime** : Node
   - **Build Command** : `npm ci --omit=dev`
   - **Start Command** : `npm start`
   - **Instance Type** : Free pour essayer, Starter pour la mise en service publique
5. Dans **Environment Variables**, ajoutez une ligne par variable (bouton **Add Environment Variable**) :

   | Nom | Valeur |
   |---|---|
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | l'adresse copiée chez Neon |
   | `ADMIN_EMAILS` | votre adresse e-mail (celle avec laquelle vous créerez votre compte sur le site) |
   | `CONTACT_EMAIL` | l'adresse de contact à afficher sur le site |
   | `BASE_URL` | laissez vide pour l'instant, vous la remplirez à l'étape 4 |

6. Cliquez sur **Deploy Web Service**. Après 2 à 3 minutes, le journal affiche `Gabonais Autrement en ligne` et Render vous donne une adresse du type `https://gabonais-autrement.onrender.com`.
7. Ouvrez cette adresse : le site est en ligne.

## Étape 3 : créer votre compte administrateur

1. Sur le site, cliquez sur **Rejoindre** et créez votre compte **avec l'adresse e-mail indiquée dans `ADMIN_EMAILS`**.
2. Le menu **Admin** apparaît en haut : c'est votre espace de modération (projets, propositions d'aide, profils, contenus, dons, journal).
3. Pour ajouter d'autres administrateurs, ajoutez leurs adresses dans `ADMIN_EMAILS`, séparées par des virgules (par exemple `vous@exemple.com,collegue@exemple.com`), puis cliquez sur **Save Changes** dans Render. Ils deviennent administrateurs à leur prochaine visite.

Tant que vous gardez les projets d'exemple, un bandeau jaune le signale. Pour les retirer et ne garder que le Fonds Mbolo-Savoir, ajoutez la variable `SEED_EXEMPLES` avec la valeur `false`.

## Étape 4 : votre propre adresse (nom de domaine)

1. Achetez un nom de domaine chez un bureau d'enregistrement (OVH, Gandi, Namecheap…), par exemple `gabonais-autrement.org`. Une adresse en `.ga` est aussi possible auprès d'un bureau d'enregistrement qui gère cette extension.
2. Dans Render, ouvrez votre service, puis **Settings → Custom Domains → Add Custom Domain**, et tapez `www.gabonais-autrement.org`.
3. Render affiche un enregistrement DNS à créer (en général un **CNAME** `www` qui pointe vers `gabonais-autrement.onrender.com`). Créez-le dans l'espace client de votre bureau d'enregistrement, rubrique « Zone DNS ».
4. Attendez que Render affiche **Verified** (de quelques minutes à quelques heures). Le certificat HTTPS est créé automatiquement.
5. Dans les variables d'environnement Render, mettez `BASE_URL` = `https://www.gabonais-autrement.org` et enregistrez.

## Étape 5 : les e-mails « mot de passe oublié »

Sans cette étape, le site fonctionne, mais un membre qui oublie son mot de passe ne reçoit pas d'e-mail.

1. Créez un compte gratuit sur [brevo.com](https://www.brevo.com).
2. Dans Brevo, ouvrez **SMTP & API**, onglet **SMTP**, et générez une clé SMTP.
3. Ajoutez dans Render :

   | Nom | Valeur |
   |---|---|
   | `SMTP_HOST` | `smtp-relay.brevo.com` |
   | `SMTP_PORT` | `587` |
   | `SMTP_USER` | l'identifiant affiché par Brevo |
   | `SMTP_PASS` | la clé SMTP générée |
   | `MAIL_FROM` | `Gabonais Autrement <no-reply@votre-domaine>` |

4. Dans Brevo, validez l'adresse ou le domaine d'expédition comme indiqué (sinon les e-mails risquent d'arriver dans les indésirables).

## Étape 6 : activer les paiements

Suivez [PAIEMENTS.md](PAIEMENTS.md). Chaque moyen de paiement s'active séparément : il suffit d'ajouter ses identifiants dans les variables d'environnement Render. Tant qu'un moyen n'est pas configuré, il reste en mode démonstration et le site le signale aux donateurs.

## Étape 7 : connecter Zoom aux événements (facultatif)

Suivez [ZOOM.md](ZOOM.md). Sans Zoom, l'administrateur colle simplement un lien de connexion (Meet, Teams, Zoom) pour chaque événement validé.

---

## Au quotidien

- **Mettre à jour le site** : chaque modification enregistrée dans le dépôt GitHub (branche `main`) est republiée automatiquement par Render en 2 à 3 minutes.
- **Modifier les événements, la médiathèque ou les documents** : fichier `server/content.js`. Les projets présentés : `server/seed-projects.js`.
- **Sauvegardes** : Neon conserve un historique qui permet de revenir en arrière ; sa durée dépend de votre offre. Pensez aussi à exporter régulièrement la base (Neon, onglet **Backup & Restore**).
- **Surveiller** : l'adresse `/api/health` répond `{"ok":true}` quand le site et la base fonctionnent. Render envoie un e-mail en cas de panne.

## Données personnelles

La plateforme collecte des noms, coordonnées et localisations. Avant l'ouverture au public :

- complétez la page « À propos » (rubrique Données personnelles) avec le nom du responsable du traitement et une adresse de contact ;
- renseignez-vous auprès de la Commission nationale pour la protection des données à caractère personnel (CNPDCP) sur les formalités applicables au Gabon ;
- si des membres vivent dans l'Union européenne, le RGPD s'applique aussi à leurs données.

## En cas de problème

| Symptôme | Cause probable | Solution |
|---|---|---|
| Le déploiement échoue avec `DATABASE_URL manquant` | La variable n'est pas définie | Ajoutez `DATABASE_URL` dans Render, puis **Manual Deploy**. |
| Le site met une minute à s'afficher | Offre gratuite de Render, le site dormait | Passez à l'offre Starter (7 $ par mois). |
| Je ne vois pas le menu Admin | L'adresse du compte n'est pas dans `ADMIN_EMAILS` | Corrigez `ADMIN_EMAILS`, enregistrez, rechargez la page. |
| Les e-mails n'arrivent pas | SMTP non configuré ou expéditeur non validé | Reprenez l'étape 5 ; consultez les journaux Render. |
