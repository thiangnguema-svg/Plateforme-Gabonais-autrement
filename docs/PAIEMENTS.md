# Paiements : quels comptes ouvrir, et comment les brancher

La plateforme accepte quatre moyens de paiement. Chacun s'active **séparément**, dès que ses identifiants sont ajoutés dans les variables d'environnement de l'hébergeur (Render). Tant qu'un moyen n'est pas activé, il reste en **mode démonstration** : le donateur est prévenu, aucun argent ne circule et rien n'est compté dans la collecte.

| Moyen de paiement | Public | Prestataire prévu | Ce qui est déjà programmé |
|---|---|---|---|
| **Airtel Money, Moov Money** | Gabon | **E-Billing** (Digitech Africa, Libreville) | Création de la facture, redirection vers la page de paiement, notification de paiement, contrôle du montant |
| **Carte Visa / Mastercard** | Gabon et diaspora | **E-Billing** (même compte) | Même parcours que Mobile Money |
| **PayPal** | Diaspora | **PayPal** | Paiement complet (création, validation, encaissement), montant converti en euros à la parité fixe 1 € = 655,957 FCFA |
| **Virement bancaire** | Diaspora | Votre banque | Affichage des coordonnées bancaires et d'une référence ; un administrateur confirme la réception dans l'onglet **Admin → Dons** |

## Avant tout : la structure juridique et le compte bancaire

Tous les prestataires de paiement exigent une **vérification d'identité de l'organisation** (« KYC ») : statuts, récépissé de déclaration de l'association ou acte de création de la fondation, pièce d'identité des dirigeants, justificatif de compte bancaire. Pour le Fonds Mbolo-Savoir, dont le statut juridique est en cours de validation, c'est donc **la première étape** :

1. Faire reconnaître la structure (association ou fondation).
2. Ouvrir un compte bancaire au nom de la structure, au Gabon (et, si possible, un compte en euros pour la diaspora).
3. Ensuite seulement, ouvrir les comptes marchands ci-dessous.

## 1. E-Billing : Airtel Money, Moov Money et cartes Visa/Mastercard

E-Billing est une passerelle gabonaise développée par Digitech Africa qui regroupe Airtel Money, Moov Money et les cartes Visa/Mastercard dans un seul compte marchand ([site E-Billing](https://ebillingsite.billing-easy.net/), [Digitech Africa](https://www.digitech-africa.com/produits-et-services/)). C'est le choix recommandé : **un seul contrat** couvre les deux opérateurs mobiles et la carte.

**Ouvrir le compte**

1. Demandez l'ouverture d'un compte marchand sur [billing-easy.com/merchant/registrations/new](https://www.billing-easy.com/merchant/registrations/new) ou en contactant Digitech Africa.
2. Fournissez les documents de la structure. Demandez les **frais par transaction** et les **délais de reversement** sur votre compte bancaire.
3. E-Billing vous remet un **nom d'utilisateur**, une **clé partagée** (« shared key ») et l'accès à un environnement de test, puis de production.

**Brancher la plateforme** (variables Render)

| Variable | Valeur |
|---|---|
| `EBILLING_USERNAME` | le nom d'utilisateur E-Billing |
| `EBILLING_SHARED_KEY` | la clé partagée |
| `EBILLING_CALLBACK_TOKEN` | une longue phrase secrète inventée par vous (par exemple 30 caractères au hasard) |
| `EBILLING_API_URL` | l'adresse de l'API donnée par E-Billing (test, puis production) |
| `EBILLING_PORTAL_URL` | l'adresse du portail de paiement donnée par E-Billing (test, puis production) |

Dans votre espace E-Billing, déclarez l'**adresse de notification** :
`https://VOTRE-DOMAINE/api/payments/ebilling/notify?cle=VOTRE_EBILLING_CALLBACK_TOKEN`

**Tester avant d'ouvrir au public** : faites un don de 500 FCFA en environnement de test, vérifiez qu'il apparaît « Payé » dans **Admin → Dons**. Les noms de champs utilisés suivent l'API E-Billing v1 ; s'ils diffèrent dans la documentation qu'on vous remet, seul le fichier `server/payments.js` (partie « ebilling ») est à ajuster.

**Autres prestataires possibles pour Mobile Money**, si E-Billing ne vous convient pas :

- **PVit** ([mypvit.pro](https://mypvit.pro/)) : passerelle gabonaise Airtel Money et Moov Money.
- **pawaPay** : actif au Gabon avec Airtel depuis août 2024, 1 % de frais annoncés sur les encaissements ; Moov annoncé pour plus tard ([annonce pawaPay](https://www.pawapay.io/blog/pawapay-live-in-gabon)).
- **Contrat direct avec Airtel Gabon ou Moov Africa Gabon** : possible mais plus long (accord de confidentialité, dossier technique, contrat négocié), d'après [ce panorama 2026](https://simiz.io/blog/api-paiement-mobile-gabon-fintechs-2026).

Chacun peut être ajouté comme nouveau « connecteur » dans `server/payments.js`, sans toucher au reste du site.

## 2. PayPal : la diaspora

PayPal permet aux Gabonais de l'étranger de donner avec leur compte PayPal ou leur carte. **PayPal ne gère pas le franc CFA** : la plateforme convertit automatiquement le don en euros (1 € = 655,957 FCFA) et enregistre le montant en FCFA.

**Ouvrir le compte**

1. Créez un **compte PayPal Business** au nom de la structure sur [paypal.com](https://www.paypal.com). Vérifiez au moment de l'inscription que PayPal permet de **recevoir** des paiements et de les **retirer** vers votre banque pour le pays choisi : les possibilités varient selon les pays, et je n'ai pas pu le confirmer pour le Gabon auprès d'une source officielle de PayPal.
2. Si ce n'est pas possible depuis le Gabon, la solution courante est un compte PayPal ouvert par une **association relais de la diaspora** (par exemple en France ou en Belgique), qui reverse les fonds au Fonds.
3. Sur [developer.paypal.com](https://developer.paypal.com), menu **Apps & Credentials**, créez une application : vous obtenez un **Client ID** et un **Secret**, d'abord en mode « Sandbox » (essais), puis en mode « Live ».

**Brancher la plateforme**

| Variable | Valeur |
|---|---|
| `PAYPAL_CLIENT_ID` | le Client ID |
| `PAYPAL_CLIENT_SECRET` | le Secret |
| `PAYPAL_ENV` | `sandbox` pour les essais, `live` pour les vrais dons |

Aucune adresse de notification n'est à déclarer : le paiement est encaissé quand le donateur revient de PayPal sur le site.

## 3. Virement bancaire

Pour les gros dons et les donateurs qui préfèrent leur banque.

| Variable | Valeur |
|---|---|
| `BANK_HOLDER` | le titulaire du compte (nom de la structure) |
| `BANK_NAME` | la banque |
| `BANK_IBAN` | l'IBAN |
| `BANK_BIC` | le code BIC / SWIFT |

Le donateur voit ces coordonnées et une **référence unique** (par exemple `DON-3F2A91C0`). Quand le virement arrive sur le relevé, un administrateur ouvre **Admin → Dons** et clique sur **Virement reçu** : le don est alors compté dans la collecte.

## Et Stripe, Wave, Orange Money ?

- **Stripe** n'ouvre pas de compte à une structure établie au Gabon. Il n'est utilisable que via une structure relais dans un pays couvert.
- **Wave** et **Orange Money** ne sont pas les portefeuilles mobiles du marché gabonais (Airtel Money et Moov Money le sont).

## Récapitulatif des démarches

1. Finaliser la structure juridique et ouvrir le compte bancaire.
2. Ouvrir le compte marchand **E-Billing** (Airtel, Moov, cartes) et faire un essai en environnement de test.
3. Ouvrir le compte **PayPal Business** (ou celui d'une association relais) et créer l'application.
4. Ajouter les identifiants dans Render. L'onglet **Admin → Tableau de bord** affiche « Actif » pour chaque moyen de paiement branché.
