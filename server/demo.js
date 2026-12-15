// Données de démonstration : membres fictifs et leurs activités, pour voir le site « peuplé ».
// Tout est rattaché à des comptes marqués demo = true (adresses @demo.invalid, impossibles à utiliser pour se connecter),
// et se supprime d'un coup avec purgeDemo, sans toucher aux vraies données.
const crypto = require('crypto');
const id = () => crypto.randomUUID();
const DAY = 864e5;
const ago = d => new Date(Date.now() - d * DAY).toISOString();
const ahead = (d, h) => { const t = new Date(Date.now() + d * DAY); t.setUTCHours(h - 1, 0, 0, 0); return t.toISOString(); };

const MEMBRES = [
  ['Aïcha Mboumba', 'Économiste', ['Finance', 'Gestion de projet', 'Microcrédit'], 'Estuaire', 'Libreville', 'accompagnateur', ['acc', 'men', 'int']],
  ['Jean-Rémy Ondo', 'Ingénieur agronome', ['Agronomie', 'Agriculture', 'Transformation agricole'], 'Woleu-Ntem', 'Oyem', 'accompagnateur', ['acc', 'men']],
  ['Prisca Nzé', 'Expert-comptable', ['Comptabilité', 'Fiscalité', 'Gestion'], 'Estuaire', 'Libreville', 'accompagnateur', ['acc', 'don']],
  ['Christian Moussavou', 'Développeur web', ['Informatique', 'Développement web', 'Numérique'], 'Ogooué-Maritime', 'Port-Gentil', 'les_deux', ['acc', 'int']],
  ['Laetitia Ekomi', 'Médecin', ['Santé communautaire', 'Santé publique'], 'Ngounié', 'Mouila', 'accompagnateur', ['acc', 'int']],
  ['Brice Mintsa', 'Enseignant', ['Pédagogie', 'Éducation', 'Orientation'], 'Haut-Ogooué', 'Franceville', 'accompagnateur', ['men', 'int']],
  ['Nadège Obiang', 'Juriste', ['Droit des associations', 'Droit'], 'Estuaire', 'Owendo', 'accompagnateur', ['acc']],
  ['Ghislain Bivigou', 'Chef d\'entreprise', ['Entrepreneuriat', 'Commerce', 'Marketing'], 'Diaspora', 'Paris', 'accompagnateur', ['men', 'don']],
  ['Sylvie Mengue', 'Consultante RH', ['Ressources humaines', 'Coaching', 'Prise de parole'], 'Diaspora', 'Montréal', 'accompagnateur', ['men', 'int']],
  ['Fabrice Nguema', 'Analyste financier', ['Finance', 'Placements', 'Audit'], 'Diaspora', 'Bruxelles', 'accompagnateur', ['don', 'acc']],
  ['Carine Boussougou', 'Productrice de manioc', ['Agriculture', 'Coopératives'], 'Woleu-Ntem', 'Bitam', 'porteur', ['acc']],
  ['Hervé Mba', 'Apiculteur', ['Apiculture', 'Agriculture'], 'Haut-Ogooué', 'Moanda', 'porteur', []],
  ['Estelle Koumba', 'Étudiante en droit', ['Droit', 'Rédaction'], 'Estuaire', 'Libreville', 'porteur', []],
  ['Dimitri Ella', 'Étudiant en informatique', ['Informatique', 'Réseaux'], 'Haut-Ogooué', 'Franceville', 'porteur', []],
  ['Grâce Ndong', 'Étudiante en médecine', ['Santé', 'Biologie'], 'Moyen-Ogooué', 'Lambaréné', 'porteur', []],
  ['Rodrigue Mabika', 'Électricien solaire', ['Énergie solaire', 'Électricité'], 'Nyanga', 'Tchibanga', 'les_deux', ['acc']],
  ['Marielle Assoumou', 'Responsable associative', ['Animation', 'Gestion associative', 'Communication'], 'Ogooué-Ivindo', 'Makokou', 'les_deux', ['acc', 'int']],
  ['Yannick Ovono', 'Ingénieur environnement', ['Environnement', 'Eau et assainissement'], 'Ogooué-Lolo', 'Koulamoutou', 'accompagnateur', ['acc']],
  ['Pélagie Mouketou', 'Sage-femme', ['Santé maternelle', 'Santé communautaire'], 'Nyanga', 'Mayumba', 'accompagnateur', ['int']],
  ['Arnaud Nzigou', 'Journaliste', ['Communication', 'Rédaction', 'Médias'], 'Estuaire', 'Akanda', 'accompagnateur', ['int', 'acc']],
  ['Inès Mavoungou', 'Architecte', ['Architecture', 'BTP'], 'Diaspora', 'Lyon', 'accompagnateur', ['acc', 'don']],
  ['Steeve Ango', 'Pêcheur', ['Pêche', 'Commerce'], 'Ogooué-Maritime', 'Omboué', 'porteur', []],
  ['Judith Ntoutoume', 'Directrice d\'école', ['Éducation', 'Gestion d\'établissement'], 'Moyen-Ogooué', 'Ndjolé', 'les_deux', ['men']],
  ['Kevin Boukandou', 'Data analyst', ['Données', 'Statistiques', 'Informatique'], 'Diaspora', 'Londres', 'accompagnateur', ['acc', 'men']]
];
const PAYS = { Paris: 'France', Lyon: 'France', Montréal: 'Canada', Bruxelles: 'Belgique', Londres: 'Royaume-Uni' };
const PDF = Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj 2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj 3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj 4 0 obj<</Length 88>>stream\nBT /F1 18 Tf 60 760 Td (Document fictif de demonstration - Gabonais Autrement) Tj ET\nendstream endobj 5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n');

async function demoCount(db) {
  return (await db.one('SELECT COUNT(*)::int AS n FROM users WHERE demo')).n;
}

async function seedDemo(db, adminId) {
  if (await demoCount(db)) throw Object.assign(new Error('Les données de démonstration existent déjà. Supprimez-les avant de les recréer.'), { status: 409 });
  const q = (sql, p) => db.query(sql, p);
  const hash = require('bcryptjs').hashSync(crypto.randomBytes(24).toString('hex'), 10); // mot de passe aléatoire jamais communiqué : aucune connexion possible
  const U = [];
  for (const [i, [nom, metier, skills, province, ville, type, dispo]] of MEMBRES.entries()) {
    const uid = id(), since = 200 - i * 7;
    const mail = nom.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]+/g, '.') + '@demo.invalid';
    await q('INSERT INTO users (id, email, password_hash, role, demo, created_at) VALUES ($1,$2,$3,$4,true,$5)', [uid, mail, hash, 'membre', ago(since)]);
    await q(`INSERT INTO profiles (user_id, nom, metier, skills, province, ville, pays, dispo, visible, partage, profil_type, joined_at, updated_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true,false,$9,$10,$10)`, [uid, nom, metier, JSON.stringify(skills), province, ville, PAYS[ville] || 'Gabon', JSON.stringify(dispo), type, ago(since)]);
    await q('INSERT INTO contacts (user_id, email) VALUES ($1,$2)', [uid, mail]);
    U.push({ uid, nom, type });
    if (i % 3 === 0) await q(`INSERT INTO moderation (key, type, statut, admin_id, at) VALUES ($1,'membre','verifie',$2,$3)`, ['membre:' + uid, adminId, ago(since - 2)]);
  }
  const u = i => U[i].uid;
  // Abonnements : les plus en vue (Aïcha, Jean-Rémy, Laetitia, Ghislain) sont beaucoup suivis
  const stars = [0, 1, 4, 7];
  for (const [i, m] of U.entries()) {
    for (const s of stars) if (s !== i && (i + s) % 4 !== 3) await q('INSERT INTO follows (follower_id, followed_id, at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [m.uid, u(s), ago(90 - i)]);
    if (i > 0 && i % 2) await q('INSERT INTO follows (follower_id, followed_id, at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [m.uid, u((i + 5) % U.length), ago(40)]);
  }
  // Événements proposés par des membres, validés
  const evs = [
    [0, 'Microfinance : financer les petites activités en province', 'Conférence en ligne', 'Quels outils pour financer une coopérative ou un petit commerce ? Retours d\'expérience de Libreville, Oyem et Franceville.', 'Aïcha Mboumba et Fabrice Nguema', ahead(18, 18), 90],
    [1, 'Atelier : transformer le manioc en produits de qualité', 'Atelier participatif', 'Hygiène, séchage, emballage : un atelier pratique avec des productrices du Woleu-Ntem.', 'Jean-Rémy Ondo, Carine Boussougou', ahead(25, 10), 120],
    [4, 'Santé communautaire : les relais de santé en zone rurale', 'Table ronde', 'Comment former et soutenir les relais de santé dans les villages éloignés ?', 'Laetitia Ekomi, Pélagie Mouketou', ahead(32, 17), 90],
    [3, 'Initiation au numérique pour les associations', 'Formation', 'Créer une page, gérer une liste de membres, collecter des dons en ligne.', 'Christian Moussavou', ahead(40, 15), 120]
  ];
  const evIds = [];
  for (const [k, [i, titre, type, descr, inter, start, duree]] of evs.entries()) {
    const eid = id(); evIds.push(eid);
    await q('INSERT INTO events (id, user_id, titre, type, descr, intervenants, starts_at, duration_min, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)', [eid, u(i), titre, type, descr, inter, start, duree, ago(30 - k * 6)]);
    await q(`INSERT INTO moderation (key, type, statut, admin_id, at) VALUES ($1,'event','approuve',$2,$3)`, ['event:' + eid, adminId, ago(28 - k * 6)]);
    for (let j = 0; j < 6 + k * 2; j++) await q('INSERT INTO event_registrations (user_id, event_id, created_at) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [u((i + j * 3 + 1) % U.length), eid, ago(20 - j)]);
  }
  // Commentaires sur les événements (exemples et événements des membres)
  const coms = [
    ['assises', 5, 'Idée', 'Créer un label « Produit au Gabon » pour aider les consommateurs à reconnaître les produits locaux.'],
    ['assises', 10, 'Témoignage', 'À Bitam, nous vendons le foufou deux fois plus cher depuis que nous le conditionnons en sachets.'],
    ['assises', 2, 'Recommandation', 'Prévoir un accompagnement comptable dès le premier financement : c\'est là que beaucoup de projets échouent.'],
    ['dossier', 16, 'Idée', 'Un modèle de budget à télécharger serait très utile pour les porteurs.'],
    ['diaspora', 7, 'Témoignage', 'Depuis Paris, j\'accompagne deux jeunes entrepreneurs de Port-Gentil par visio, une heure par mois. Ça marche !'],
    ['diaspora', 8, 'Idée', 'Organiser des binômes diaspora-province par secteur d\'activité.'],
    ['sante', 18, 'Donnée', 'À Mayumba, un seul centre de santé pour près de 5 000 habitants (estimation de terrain).'],
    ['sante', 4, 'Recommandation', 'Former les relais de santé à la prévention du paludisme avant la saison des pluies.'],
    [0, 9, 'Idée', 'Un fonds de garantie communautaire pour rassurer les banques ?'],
    [1, 10, 'Témoignage', 'Nous perdons encore un tiers de la récolte faute de séchoir.'],
    [2, 18, 'Témoignage', 'Les relais formés à Mayumba ont doublé le nombre de consultations prénatales.']
  ];
  const contribIds = [];
  for (const [k, [ev, i, type, txt]] of coms.entries()) {
    const cid = id(); contribIds.push(cid);
    await q('INSERT INTO contributions (id, user_id, event_id, type, txt, created_at) VALUES ($1,$2,$3,$4,$5,$6)', [cid, u(i), typeof ev === 'number' ? evIds[ev] : ev, type, txt, ago(25 - k * 2)]);
    for (let j = 1; j <= (k * 7) % 6; j++) await q('INSERT INTO votes (user_id, contribution_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [u((i + j * 2) % U.length), cid]);
  }
  // Informations partagées (liens fictifs)
  const liens = [[19, 'Économie', 'Le marché de Mont-Bouët s\'organise autour des produits locaux (exemple fictif)'], [0, 'Appels à projets', 'Appel à projets fictif : 10 bourses pour l\'entrepreneuriat des jeunes'], [4, 'Santé', 'Guide fictif : organiser une campagne de vaccination de village'], [17, 'Environnement', 'Exemple : gestion communautaire de l\'eau à Koulamoutou'], [5, 'Éducation', 'Exemple : un club de lecture qui fait progresser tout un lycée']];
  for (const [k, [i, cat, titre]] of liens.entries()) await q('INSERT INTO links (id, user_id, cat, titre, url, created_at) VALUES ($1,$2,$3,$4,$5,$6)', [id(), u(i), cat, titre, 'https://example.org/demo-' + (k + 1), ago(15 - k * 2)]);
  // Projets proposés par des porteurs fictifs : un publié avec documents, un en attente de compléments
  const s1 = id(), s2 = id();
  await q('INSERT INTO submissions (id, user_id, titre, cat, province, montant, descr, skills, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [s1, u(15), 'Kits solaires pour 3 écoles de la Nyanga', 'Énergie', 'Nyanga', 4200000, 'Projet fictif de démonstration. Installer des kits solaires dans trois écoles de village pour éclairer les salles et recharger les tablettes pédagogiques. 600 élèves concernés.', JSON.stringify(['Électricité', 'Gestion de projet']), ago(60)]);
  await q(`INSERT INTO moderation (key, type, statut, admin_id, at) VALUES ($1,'projet','approuve',$2,$3)`, ['projet:' + s1, adminId, ago(50)]);
  await q('INSERT INTO projects (id, data, submission_id, created_at) VALUES ($1,$2,$3,$4)', ['c-' + s1, JSON.stringify({
    titre: 'Kits solaires pour 3 écoles de la Nyanga', cat: 'Énergie', province: 'Nyanga', ville: 'Tchibanga', tint: 'yellow-soft', exemple: true,
    resume: 'Éclairer trois écoles de village et recharger leurs tablettes grâce au solaire.', benef: '600 élèves de 3 écoles', desc: 'Projet fictif de démonstration. Installer des kits solaires dans trois écoles de village pour éclairer les salles et recharger les tablettes pédagogiques.',
    porteur: 'Rodrigue Mabika', porteurNote: 'profil fictif de démonstration', porteurUid: u(15), objectif: 4200000, acc: 0, jours: 45, statut: 'Proposé par la communauté', lancement: ['Mars 2027', 'installation'],
    budget: [['Kits solaires (3)', 2700000], ['Installation et câblage', 900000], ['Formation à l\'entretien', 600000]], budgetNote: 'Budget fictif de démonstration.',
    besoins: [{ c: 'Électricité', d: 'Contrôle des installations · sur place', s: 'Ouvert' }, { c: 'Gestion de projet', d: 'Suivi mensuel · à distance', s: 'Ouvert' }],
    maj: 'Devis reçus pour les trois écoles (exemple fictif).', majDate: 'Décembre 2026' }), s1, ago(50)]);
  for (const [t, n] of [['Devis du fournisseur (fictif)', 'devis-kits-solaires.pdf'], ['Accord des directeurs d\'école (fictif)', 'accord-ecoles.pdf']])
    await q('INSERT INTO project_docs (id, project_id, submission_id, user_id, titre, nom, mime, taille, data, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',
      [crypto.randomBytes(16).toString('hex'), 'c-' + s1, s1, u(15), t, n, 'application/pdf', PDF.length, PDF, ago(48)]);
  await q('INSERT INTO submissions (id, user_id, titre, cat, province, montant, descr, skills, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
    [s2, u(21), 'Chambre froide pour les pêcheurs d\'Omboué', 'Emploi des jeunes', 'Ogooué-Maritime', 6800000, 'Projet fictif de démonstration. Une chambre froide solaire pour conserver le poisson et le vendre à meilleur prix.', JSON.stringify(['Froid', 'Commerce']), ago(20)]);
  await q(`INSERT INTO moderation (key, type, statut, note, admin_id, at) VALUES ($1,'projet','complements','Merci de joindre un devis et le nombre de pêcheurs concernés.',$2,$3)`, ['projet:' + s2, adminId, ago(15)]);
  await q('INSERT INTO submission_responses (id, submission_id, user_id, texte, created_at) VALUES ($1,$2,$3,$4,$5)', [id(), s2, u(21), '42 pêcheurs de la coopérative sont concernés. Le devis arrive la semaine prochaine (réponse fictive).', ago(10)]);
  // Propositions d'aide et rôles d'accompagnement sur le Fonds Mbolo-Savoir et le projet solaire
  const engs = [[0, 'mbolo-savoir', 'Mentorat professionnel', 'accepte'], [5, 'mbolo-savoir', 'Mentorat professionnel', 'accepte'], [8, 'mbolo-savoir', 'Mentorat professionnel', 'accepte'], [6, 'mbolo-savoir', 'Droit des associations', 'accepte'], [9, 'mbolo-savoir', 'Finance et placements', ''], [3, 'c-' + s1, 'Gestion de projet', 'accepte'], [23, 'mbolo-savoir', 'Animation d\'ateliers', '']];
  for (const [k, [i, pid, besoin, st]] of engs.entries()) {
    const eid = id();
    await q('INSERT INTO engagements (id, user_id, project_id, besoin, format, dispo, message, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)', [eid, u(i), pid, besoin, 'À distance', '1 à 2 h par semaine', 'Proposition fictive de démonstration.', ago(70 - k * 5)]);
    if (st) await q(`INSERT INTO moderation (key, type, statut, admin_id, at) VALUES ($1,'eng',$2,$3,$4)`, ['eng:' + eid, st, adminId, ago(65 - k * 5)]);
  }
  const pairs = [[0, 12, 70, 2, 1], [5, 13, 60, 2, 0], [8, 14, 45, 0, 1]]; // mentor, boursier, début (jours), rendez-vous tenus, à venir
  for (const [m, b, deb, tenus, futurs] of pairs) {
    const rid = id();
    await q(`INSERT INTO project_roles (id, project_id, user_id, role, mission, beneficiary_id, frequence, debut, created_by, created_at) VALUES ($1,'mbolo-savoir',$2,'mentor','1 entretien par mois avec le boursier (démonstration)',$3,'mensuel',$4,$5,$6)`,
      [rid, u(m), u(b), ago(deb).slice(0, 10), adminId, ago(deb)]);
    for (let t = 0; t < tenus; t++) await q(`INSERT INTO suivis (id, role_id, starts_at, duration_min, format, objet, statut, compte_rendu, created_by, maj_par, confirme_at) VALUES ($1,$2,$3,60,'Visio',$4,'tenu',$5,$6,$6,$7)`,
      [id(), rid, ago(deb - 5 - t * 30), t ? 'Point mensuel' : 'Premier entretien', t ? 'Bilan des premières notes, organisation du travail.' : 'Présentations, objectifs de l\'année, logement.', u(m), ago(deb - 6 - t * 30)]);
    for (let f = 0; f < futurs; f++) await q(`INSERT INTO suivis (id, role_id, starts_at, duration_min, format, objet, lien, statut, created_by, maj_par) VALUES ($1,$2,$3,60,'Visio','Point mensuel','https://meet.google.com/demo','prevu',$4,$4)`, [id(), rid, ahead(6 + f * 30, 18), u(m)]);
  }
  await q(`INSERT INTO project_roles (id, project_id, user_id, role, mission, frequence, debut, created_by) VALUES ($1,'mbolo-savoir',$2,'ressource','Valider le statut juridique du fonds (démonstration)','mensuel',$3,$4)`, [id(), u(6), ago(30).slice(0, 10), adminId]);
  await q(`INSERT INTO project_roles (id, project_id, user_id, role, mission, frequence, debut, created_by) VALUES ($1,$2,$3,'ressource','Suivi mensuel du chantier (démonstration)','mensuel',$4,$5)`, [id(), 'c-' + s1, u(3), ago(25).slice(0, 10), adminId]);
  // Vote de démonstration ouvert
  const sc = id();
  const cands = ['mbolo-savoir', 'manioc', 'c-' + s1];
  const exist = (await q('SELECT id FROM projects')).map(r => r.id);
  const cand = cands.filter(c => exist.includes(c));
  if (cand.length >= 2) {
    await q('INSERT INTO scrutins (id, titre, descr, projets, ouverture, cloture, anciens_seulement, created_by) VALUES ($1,$2,$3,$4,$5,$6,false,$7)',
      [sc, 'Vote de démonstration : quel projet soutenir en priorité ?', 'Vote fictif pour illustrer la fonction. Il disparaît avec les données de démonstration.', JSON.stringify(cand), ago(3), ahead(11, 20), 'demo']);
    for (const [i, m] of U.entries()) if (i % 4 !== 1) await q('INSERT INTO scrutin_votes (scrutin_id, user_id, project_id, at) VALUES ($1,$2,$3,$4)', [sc, m.uid, cand[(i * 7) % cand.length], ago(2)]);
  }
  return { membres: U.length };
}

async function purgeDemo(db) {
  const q = (sql, p) => db.query(sql, p);
  const D = 'SELECT id FROM users WHERE demo';
  const n = await demoCount(db);
  const keys = [
    ...(await q(`SELECT 'membre:' || id AS k FROM users WHERE demo`)),
    ...(await q(`SELECT 'projet:' || id AS k FROM submissions WHERE user_id IN (${D})`)),
    ...(await q(`SELECT 'event:' || id AS k FROM events WHERE user_id IN (${D})`)),
    ...(await q(`SELECT 'eng:' || id AS k FROM engagements WHERE user_id IN (${D})`)),
    ...(await q(`SELECT 'contrib:' || id AS k FROM contributions WHERE user_id IN (${D})`)),
    ...(await q(`SELECT 'lien:' || id AS k FROM links WHERE user_id IN (${D})`)),
    ...(await q(`SELECT 'scrutin:' || id AS k FROM scrutins WHERE created_by = 'demo'`))
  ].map(r => r.k);
  for (const k of keys) { await q('DELETE FROM moderation WHERE key = $1', [k]); await q('DELETE FROM moderation_log WHERE key = $1', [k]); }
  await q(`DELETE FROM projects WHERE submission_id IN (SELECT id FROM submissions WHERE user_id IN (${D}))`);
  await q(`DELETE FROM project_images WHERE project_id IN (SELECT 'c-' || id FROM submissions WHERE user_id IN (${D}))`);
  await q(`DELETE FROM project_docs WHERE user_id IN (${D}) OR submission_id IN (SELECT id FROM submissions WHERE user_id IN (${D}))`);
  for (const t of ['event_registrations', 'event_joins', 'zoom_participants', 'contributions']) await q(`DELETE FROM ${t} WHERE event_id IN (SELECT id FROM events WHERE user_id IN (${D}))`);
  await q(`DELETE FROM events WHERE user_id IN (${D})`);
  await q(`DELETE FROM scrutins WHERE created_by = 'demo'`);
  await q(`DELETE FROM donations WHERE user_id IN (${D})`);
  await q(`DELETE FROM project_roles WHERE user_id IN (${D}) OR beneficiary_id IN (${D})`);
  await q('DELETE FROM users WHERE demo');
  return { membres: n };
}

module.exports = { seedDemo, purgeDemo, demoCount };
