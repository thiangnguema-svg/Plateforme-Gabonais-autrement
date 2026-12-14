// Contenus éditoriaux (événements, médiathèque, documents, données). Modifiables ici.
const PROVINCES = [
  {n:'Estuaire', c:'1 / 2', r:'1'}, {n:'Woleu-Ntem', c:'2 / 4', r:'1'}, {n:'Moyen-Ogooué', c:'2 / 3', r:'2'},
  {n:'Ogooué-Ivindo', c:'3 / 5', r:'2'}, {n:'Ogooué-Maritime', c:'1 / 2', r:'2 / 4'}, {n:'Ngounié', c:'2 / 3', r:'3'},
  {n:'Ogooué-Lolo', c:'3 / 4', r:'3'}, {n:'Haut-Ogooué', c:'4 / 5', r:'3 / 5'}, {n:'Nyanga', c:'1 / 3', r:'4'}
];
const DISPO = {acc:'Accompagner un projet', int:'Intervenir à un événement', men:'Mentorat', don:'Faire des dons'};
const EVENTS = [
 {id:'assises', titre:"Assises de l'économie locale : produire et consommer gabonais", type:'Conférence en ligne', j:'12', m:'nov.', h:'18 h 00 – 20 h 00', live:true},
 {id:'dossier', titre:'Atelier : monter un dossier de projet solide', type:'Atelier participatif', j:'19', m:'nov.', h:'10 h 00 – 12 h 00'},
 {id:'diaspora', titre:'Diaspora et territoires : mieux accompagner les porteurs de projets', type:'Table ronde', j:'26', m:'nov.', h:'19 h 00 – 20 h 30'},
 {id:'sante', titre:'Consultation : santé communautaire en zone rurale', type:'Consultation citoyenne', j:'3', m:'déc.', h:'17 h 00 – 19 h 00'}
];
const PROGRAMME = [['18:00','Ouverture et enjeux'],['18:20','Transformer localement : retours de terrain'],['19:00','Table ronde : financer les producteurs'],['19:40','Synthèse des contributions en direct']];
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
module.exports = { PROVINCES, DISPO, EVENTS, PROGRAMME, MEDIA, DOCS, DATA, CONTRIB_TYPES, NEWS_CATS };
