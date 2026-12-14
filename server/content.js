// Contenus éditoriaux (événements, médiathèque, documents, données). Modifiables ici.
const PROVINCES = [
  {n:'Estuaire', c:'1 / 2', r:'1'}, {n:'Woleu-Ntem', c:'2 / 4', r:'1'}, {n:'Moyen-Ogooué', c:'2 / 3', r:'2'},
  {n:'Ogooué-Ivindo', c:'3 / 5', r:'2'}, {n:'Ogooué-Maritime', c:'1 / 2', r:'2 / 4'}, {n:'Ngounié', c:'2 / 3', r:'3'},
  {n:'Ogooué-Lolo', c:'3 / 4', r:'3'}, {n:'Haut-Ogooué', c:'4 / 5', r:'3 / 5'}, {n:'Nyanga', c:'1 / 3', r:'4'}
];
const DISPO = {acc:'Accompagner un projet', int:'Intervenir à un événement', men:'Mentorat', don:'Faire des dons'};
// Événements d'exemple (heure de Libreville, UTC+1). Retirés avec SEED_EXEMPLES=false.
const SEED_EVENTS = [
 {id:'assises', exemple:true, titre:"Assises de l'économie locale : produire et consommer gabonais", type:'Conférence en ligne', start:'2027-01-16T18:00:00+01:00', duree:120,
  descr:"Producteurs, commerçants, élus et membres de la diaspora échangent sur la transformation locale et le financement des filières. Les contributions des participants nourrissent un rapport collectif publié dans la médiathèque.",
  intervenants:'Aïcha Mboumba et invités', programme:[['18:00','Ouverture et enjeux'],['18:20','Transformer localement : retours de terrain'],['19:00','Table ronde : financer les producteurs'],['19:40','Synthèse des contributions en direct']]},
 {id:'dossier', exemple:true, titre:'Atelier : monter un dossier de projet solide', type:'Atelier participatif', start:'2027-01-23T10:00:00+01:00', duree:120,
  descr:"Budget, bénéficiaires, indicateurs : un atelier pratique pour préparer un projet à publier sur la plateforme.", intervenants:'Équipe Gabonais Autrement'},
 {id:'diaspora', exemple:true, titre:'Diaspora et territoires : mieux accompagner les porteurs de projets', type:'Table ronde', start:'2027-01-30T19:00:00+01:00', duree:90,
  descr:"Comment les compétences de la diaspora peuvent-elles servir les projets des provinces ? Témoignages et pistes concrètes.", intervenants:'Membres de la diaspora'},
 {id:'sante', exemple:true, titre:'Consultation : santé communautaire en zone rurale', type:'Consultation citoyenne', start:'2027-02-06T17:00:00+01:00', duree:120,
  descr:"Agents de santé, associations et habitants partagent leurs besoins et leurs solutions pour la santé en zone rurale.", intervenants:"Réseau des agents de santé communautaire"}
];
const EVENT_TYPES = ['Conférence en ligne','Atelier participatif','Table ronde','Consultation citoyenne','Formation','Webinaire'];
const MEDIA = [
 {type:'Vidéo', titre:"Assises de l'économie locale — séance plénière", meta:'Replay · 42 min', tint:'green-soft', ink:'green-ink'},
 {type:'Podcast', titre:'Entreprendre depuis Lambaréné', meta:'Moyen-Ogooué · 28 min', tint:'blue-soft', ink:'blue-ink'},
 {type:'Article', titre:'Cinq erreurs à éviter dans un budget de projet', meta:'Guide pratique · 6 min', tint:'yellow-soft', ink:'yellow-ink'},
 {type:'Vidéo', titre:"Visite de l'atelier de Bikondom", meta:'Woleu-Ntem · 9 min', tint:'green-soft', ink:'green-ink'},
 {type:'Podcast', titre:'Revenir au pays pour créer : témoignages de la diaspora', meta:'Série · 3 épisodes', tint:'blue-soft', ink:'blue-ink'},
 {type:'Article', titre:'Comment devenir accompagnateur sur la plateforme', meta:'Guide · 4 min', tint:'yellow-soft', ink:'yellow-ink'}
];
const DOCS = [
 {titre:'Modèle de dossier de projet', fmt:'DOCX', par:'Équipe Gabonais Autrement'},
 {titre:"Guide de création d'une coopérative", fmt:'PDF', par:'Paul Essono'},
 {titre:"Rapport collectif — Assises de l'économie locale", fmt:'PDF', par:'Rapport collectif'},
 {titre:"Charte de l'accompagnateur", fmt:'PDF', par:'Équipe Gabonais Autrement'}
];
const DATA = [
 {titre:'Membres du réseau par province et compétence', fmt:'CSV', src:'Gabonais Autrement · agrégé et anonyme · mensuel', url:'/api/donnees/membres.csv'},
 {titre:'Prix de gros relevés sur trois marchés', fmt:'XLSX', src:'Contribution de Paul Essono · événement du 12 nov.'},
 {titre:'Projets : montants collectés et objectifs', fmt:'CSV', src:'Gabonais Autrement · transparence des fonds', url:'/api/donnees/projets.csv'}
];
const CONTRIB_TYPES = ['Idée','Témoignage','Donnée','Recommandation'];
const NEWS_CATS = ['Économie','Éducation','Santé','Environnement','Appels à projets'];
module.exports = { PROVINCES, DISPO, SEED_EVENTS, EVENT_TYPES, MEDIA, DOCS, DATA, CONTRIB_TYPES, NEWS_CATS };
