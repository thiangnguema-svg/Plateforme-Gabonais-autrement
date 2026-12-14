# Connecter Zoom aux événements

Sans réglage, la plateforme fonctionne déjà : les membres proposent des événements, l'administrateur les valide, et pour chaque événement publié l'administrateur peut coller un **lien manuel** (Zoom, Google Meet, Teams…) dans *Admin → Événements → Détails*. Les inscriptions et les « demandes de connexion » (clics sur « Rejoindre ») sont suivies dans tous les cas.

Connecter un compte Zoom ajoute deux choses :

1. **Création automatique de la réunion** : dès que vous validez un événement, une réunion Zoom est créée (salle d'attente activée, fuseau de Libreville). Le lien n'est montré aux membres connectés qu'à partir de 30 minutes avant le début.
2. **Suivi en direct** : la colonne « Connectés à Zoom » du tableau de bord affiche qui est réellement entré dans la réunion et qui est encore en ligne.

## Ce qu'il faut

- Un compte Zoom dont vous êtes **propriétaire ou administrateur**. Le compte gratuit limite les réunions à 40 minutes et à 100 participants. Pour des conférences plus longues, il faut au minimum l'offre Pro (environ 15 €/mois).
- Une quinzaine de minutes.

## Étape 1 : créer l'application Zoom

1. Allez sur **https://marketplace.zoom.us**, connectez-vous avec le compte Zoom de l'association.
2. En haut à droite : **Develop → Build App**.
3. Choisissez **Server-to-Server OAuth App**, donnez-lui un nom (par exemple « Gabonais Autrement »), puis **Create**.
4. Onglet **App Credentials** : vous voyez **Account ID**, **Client ID** et **Client Secret**. Gardez cette page ouverte.
5. Onglet **Information** : remplissez le nom de l'entreprise et une adresse de contact (obligatoire).
6. Onglet **Scopes** → **Add Scopes** et cochez :
   - `meeting:write:meeting:admin` (créer une réunion). Sur certains comptes, ce droit s'appelle `meeting:write:admin`.
   - `user:read:user:admin` (lire l'utilisateur qui organise). Sur certains comptes, il s'appelle `user:read:admin`.

## Étape 2 : activer le suivi des connexions (facultatif mais recommandé)

1. Toujours dans l'application, onglet **Feature** : activez **Event Subscriptions** puis **+ Add Event Subscription**.
2. Nom : « Suivi plateforme ».
3. **Event notification endpoint URL** :
   `https://plateforme-gabonais-autrement.onrender.com/api/zoom/webhook`
   (remplacez par votre nom de domaine si vous en avez un).
4. Copiez le **Secret Token** affiché en haut de la section.
5. **Add Events** → *Meeting* → cochez **Participant/Host joined meeting** et **Participant/Host left meeting**. Enregistrez.
6. Le bouton **Validate** ne fonctionnera qu'**après** l'étape 3 (le site doit connaître le Secret Token). Revenez le cliquer ensuite.

## Étape 3 : donner les clés au site (Render)

Sur **dashboard.render.com** → votre service → **Environment** → **Add Environment Variable**, ajoutez :

| Variable | Valeur |
|---|---|
| `ZOOM_ACCOUNT_ID` | Account ID (étape 1) |
| `ZOOM_CLIENT_ID` | Client ID (étape 1) |
| `ZOOM_CLIENT_SECRET` | Client Secret (étape 1) |
| `ZOOM_WEBHOOK_SECRET` | Secret Token (étape 2) |
| `ZOOM_USER` | *Facultatif* : adresse e-mail du compte Zoom qui doit héberger les réunions. Vide = le propriétaire du compte. |

Cliquez **Save, rebuild and deploy**. Après 2 à 3 minutes :

1. Retournez sur Zoom, cliquez **Validate** à côté de l'adresse du webhook : il doit passer au vert.
2. Onglet **Activation** de l'application Zoom → **Activate your app**.
3. Sur le site, *Admin → Tableau de bord* doit afficher « Actif » pour « Zoom (création des réunions) » et « Zoom (suivi des participants) ».

## Vérifier

- Proposez un événement de test avec un compte membre, validez-le dans *Admin → Événements* : le message « Événement publié et réunion Zoom créée » apparaît.
- Pour un événement déjà publié avant la connexion de Zoom, cliquez **Détails → Créer la réunion Zoom**.
- Le jour J, l'administrateur voit dans **Détails** le lien d'animateur (« Démarrer (hôte) ») ; ce lien est réservé à l'administration, ne le partagez pas.

## En cas de problème

- **« Zoom refuse la connexion »** : un des trois identifiants est faux, ou l'application n'est pas activée.
- **Erreur de droits (scopes)** : ajoutez les scopes de l'étape 1, puis réactivez l'application.
- **Le webhook ne se valide pas** : vérifiez que `ZOOM_WEBHOOK_SECRET` est exactement le Secret Token et que Render a fini de redéployer. Sur l'offre gratuite de Render, le site peut être en veille : ouvrez-le une fois dans le navigateur puis recliquez **Validate**.
- Vous pouvez toujours utiliser un lien manuel (Meet, Teams, autre compte Zoom) à la place.
