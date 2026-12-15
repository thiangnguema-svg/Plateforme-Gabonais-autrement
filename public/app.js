/* Gabonais Autrement : application web (routage par #ancre). Les données viennent de l'API /api. */
'use strict';

/* ---------- Contenus (chargés depuis /api/content) ---------- */
let SCRUTINS = [], FOLLOWS = [], ABONNES = {};
let PROVINCES = [], DISPO = {}, ROLES = {}, FREQUENCES = {}, PROFIL_TYPES = {}, EQUIPES = [], EVENTS = [], EVENT_TYPES = [], MEDIA = [], DOCS = [], DATA = [], CONTRIB_TYPES = [], NEWS_CATS = [];
let CONFIG = { paymentLive: false, mailConfigured: false };
let PROJECTS = [];

/* ---------- Données partagées (chargées depuis /api/bootstrap) ---------- */
let MEMBERS = [], ENG = [], MOD = {};
let SUBS = [], CONTACTS = {}, PROPS = {}, PROFILS = [], JOURNAL = [], ADSTATS = null;

/* ---------- État ---------- */
const S = {
  cat:'Tous', prov:'', q:'',
  mprov:'', mq:'', mdispo:'',
  mode:'don', amount:10000,
  mtab:'Tout', ncat:'',
  contribs:[], evReg:[], news:[], me:null, myContact:null, names:{}, mySubs:[],
  etab:'accueil', mtype:'', rfilter:'', rprojet:'', roleDraft:null, roleDetail:null, espace:null,
  atype:'tout', aperson:'', alimit:40, adtab:'bord', adfilter:'todo', adinbox:'tout', adlimit:15, loginTab:'login'
};
const ST = { uid:null, email:'', admin:false, status:'loading' };

/* ---------- Utilitaires ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf = new Intl.NumberFormat('fr-FR');
const fcfa = n => nf.format(n) + ' FCFA';
const initials = n => String(n).split(/\s+/).filter(Boolean).map(w => w[0]).slice(0,2).join('').toUpperCase() || '?';
const AV = [['blue-soft','blue-ink'],['green-soft','green-ink'],['yellow-soft','yellow-ink']];
const PHOTO_RE = /^[0-9a-f]{32}$/;
const photoUrl = id => typeof id === 'string' && id.startsWith('blob:') ? id : PHOTO_RE.test(id || '') ? '/api/photos/' + id : '';
const avatar = (n,i,photo,size) => { const c = AV[i % 3], u = photoUrl(photo); return `<span class="avatar${size?' '+size:''}" style="background:var(--${c[0]});color:var(--${c[1]})" aria-hidden="true">${esc(initials(n||'?'))}${u?`<img class="ph" src="${esc(u)}" alt="" loading="lazy">`:''}</span>`; };
document.addEventListener('error', e => { if(e.target && e.target.classList && e.target.classList.contains('ph')) e.target.remove(); }, true);
const P = {
  cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 heart:'<path d="M12 20s-7-4.4-7-9.6A3.9 3.9 0 0 1 12 8a3.9 3.9 0 0 1 7 2.4C19 15.6 12 20 12 20z"/>',
 network:'<circle cx="12" cy="5" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M11 7.3 6.2 15.8M13 7.3l4.8 8.5M7.5 18h9"/>',
 video:'<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
 doc:'<path d="M7 3h7l5 5v13H7z"/><path d="M14 3v5h5M10 13h6M10 17h6"/>',
 chart:'<path d="M5 20V11M11 20V5M17 20v-7M3 20h18"/>',
 leaf:'<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14z"/><path d="M5 19l8-8"/>',
 book:'<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
 users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
 cross:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
 wave:'<path d="M3 15c3-3 6 3 9 0s6 3 9 0M3 9c3-3 6 3 9 0s6 3 9 0"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>', check:'<path d="m5 12 5 5 9-10"/>', up:'<path d="M12 19V5M5 12l7-7 7 7"/>',
 play:'<path d="M8 5v14l11-7z" fill="currentColor"/>', mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
 back:'<path d="M15 5l-7 7 7 7"/>', pin:'<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 eye:'<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'
};
const ico = (k, s=24, sw=1.8) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[k]}</svg>`;
const CATICO = {'Agriculture':'leaf','Éducation':'book','Emploi des jeunes':'users','Environnement':'wave','Santé':'cross','Énergie':'sun'};
let toastT;
function toast(msg){ const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3600); }
const when = iso => { const d = new Date(iso); if(isNaN(d)) return ''; const m = Math.round((Date.now()-d)/60000); if(m < 1) return "à l'instant"; if(m < 60) return `il y a ${m} min`; if(m < 1440) return `il y a ${Math.round(m/60)} h`; return d.toLocaleDateString('fr-FR', {day:'numeric', month:'short', year: d.getFullYear() === new Date().getFullYear() ? undefined : 'numeric'}); };
const hostOf = u => { try{ return new URL(u).hostname.replace(/^www\./,''); }catch(e){ return 'lien'; } };
const hashIdx = s => { let h = 0; for(const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

/* ---------- Appels au serveur ---------- */
async function api(method, path, body, isRaw){
  const opts = { method, headers:{ 'X-GA':'1' }, credentials:'same-origin' };
  if(body !== undefined){
    if(isRaw){ opts.body = body; opts.headers['Content-Type'] = body.type || 'application/octet-stream'; }
    else { opts.body = JSON.stringify(body); opts.headers['Content-Type'] = 'application/json'; }
  }
  let r;
  try{ r = await fetch(path, opts); }
  catch(e){ throw new Error('Connexion impossible. Vérifiez votre accès à Internet et réessayez.'); }
  const data = (r.headers.get('content-type') || '').includes('json') ? await r.json() : {};
  if(!r.ok){ const err = new Error(data.error || 'Une erreur est survenue. Réessayez.'); err.status = r.status; throw err; }
  return data;
}
const errMsg = e => (e && e.message) || 'Une erreur est survenue. Réessayez.';
function writable(){
  if(ST.uid) return true;
  toast('Connectez-vous ou créez votre compte pour participer.');
  S.afterLogin = location.hash;
  location.hash = '#connexion';
  return false;
}

/* ---------- Composants ---------- */
const bar = (v, cls='') => `<div class="bar ${cls}" role="presentation"><i style="width:${v}%"></i></div>`;
const lieu = p => [p.province, p.ville].filter(Boolean).join(' · ');
const modStatus = k => (MOD[k] && MOD[k].statut) || '';
const offersFor = pid => [...new Set(ENG.filter(e => e.projet === pid && modStatus('eng:' + e.id) !== 'decline').map(e => e.uid))];
const pct = p => p.objectif > 0 ? Math.min(100, Math.round(p.collecte / p.objectif * 100)) : 0;
const accCount = p => (p.acc || 0) + new Set([...offersFor(p.id), ...EQUIPES.filter(r => r.projet === p.id).map(r => r.uid)]).size;
function equipeHTML(p){
  const rows = EQUIPES.filter(r => r.projet === p.id);
  if(!rows.length) return `<p class="small muted">L'équipe d'accompagnement sera présentée ici dès que des mentors ou des personnes ressources seront attribués au projet.</p>`;
  return rows.map((r,i) => { const m = MEMBERS.find(x => x.uid === r.uid); return `<div style="display:flex;gap:12px;align-items:center">${avatar(authorName(r.uid), i, m && m.photo)}<div style="min-width:0"><p style="font-weight:600;font-size:15px">${esc(authorName(r.uid))}</p><p class="tiny muted">${esc(roleLabel(r.role))}${m && m.metier ? ' · ' + esc(m.metier) : ''}</p></div></div>`; }).join('');
}
/* ---------- Image d'illustration des projets ---------- */
const pimgUrl = p => `/api/projets/${encodeURIComponent(p.id)}/image?v=${encodeURIComponent(p.image)}`;
const pimgArt = (p, size, w) => p.image ? `<img src="${esc(pimgUrl(p))}" alt="" loading="lazy" decoding="async">` : ico(CATICO[p.cat]||'heart', size, w);
const canEditProjet = p => !!(ST.admin || (ST.uid && p.porteurUid === ST.uid));
// Redimensionne l'image (1600 px de large au plus, proportions conservées) avant l'envoi
async function shrinkCover(file){
  const url = URL.createObjectURL(file);
  try{
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const k = Math.min(1, 1600 / img.naturalWidth, 1600 / img.naturalHeight);
    const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', 0.85));
  } finally { URL.revokeObjectURL(url); }
}
async function pickProjectImage(input){
  const f = input.files && input.files[0], pid = input.dataset.pid; input.value = '';
  if(!f) return;
  const msg = $('#pImgMsg');
  if(!/^image\/(jpeg|png|webp)$/.test(f.type)){ msg.textContent = 'Choisissez une image JPG, PNG ou WebP.'; return; }
  msg.textContent = 'Envoi de l\'image…';
  let blob; try{ blob = await shrinkCover(f); }catch(err){ msg.textContent = "Cette image n'a pas pu être lue. Essayez-en une autre."; return; }
  act(() => api('PUT', `/api/projets/${encodeURIComponent(pid)}/image`, blob, true), 'Image du projet mise à jour.');
}
const pimgCtl = p => canEditProjet(p) ? `<div class="imgctl"><label class="btn ghost sm" for="pImgFile">${ico('upload',16,2)} ${p.image ? 'Changer l\'image' : 'Ajouter une image d\'illustration'}</label><input type="file" id="pImgFile" data-pid="${esc(p.id)}" accept="image/jpeg,image/png,image/webp" hidden>${p.image ? `<button class="btn ghost sm" data-act="pimgdel" data-v="${esc(p.id)}">Retirer l'image</button>` : ''}<span class="tiny muted" id="pImgMsg">Image paysage conseillée (JPG, PNG ou WebP). Elle s'affiche ici et sur la carte du projet.</span></div>` : '';
function pcard(p){
  const open = (p.besoins || []).filter(b => b.s !== 'Pourvu');
  return `<a class="panel pcard" href="#projet-${esc(p.id)}">
    <div class="pimg${p.image ? ' has-img' : ''}" style="background:var(--${p.tint || 'blue-soft'});color:var(--fg)">${pimgArt(p,48,1.4)}<span class="pill">${esc(lieu(p))}</span></div>
    <div class="pbody">
      <p class="eyebrow">${esc(p.cat)}${p.exemple ? ' · exemple' : ''}</p>
      ${choisi(p.id) ? '<span class="chip ok" style="font-weight:700;align-self:flex-start">Choisi par la communauté</span>' : ''}
      ${p.statut ? `<span class="chip yellow" style="font-weight:600;align-self:flex-start">${esc(p.statut)}</span>` : ''}
      <h3>${esc(p.titre)}</h3>
      <p class="muted small">${esc(p.resume)}</p>
      <div style="margin-top:auto;display:flex;flex-direction:column;gap:8px;padding-top:6px">
        ${bar(pct(p))}
        <p class="small muted num"><strong style="color:var(--fg)">${fcfa(p.collecte)}</strong> sur ${nf.format(p.objectif)} · ${pct(p)} %</p>
        ${open.length ? `<div class="chips"><span class="tiny muted">Cherche :</span>${open.map(b => `<span class="chip blue">${esc(b.c)}</span>`).join('')}</div>` : `<span class="chip green">Accompagnement au complet</span>`}
      </div>
    </div></a>`;
}
function countBy(){ const c = {}; MEMBERS.forEach(m => c[m.province] = (c[m.province]||0) + 1); return c; }
function mapHTML(selected, interactive){
  const c = countBy(); const max = Math.max(1, ...PROVINCES.map(p => c[p.n]||0));
  const M = typeof GABON_MAP !== 'undefined' ? GABON_MAP : null;
  const legend = `<div class="legend"><span>Moins</span><i style="background:var(--m1)"></i><i style="background:var(--m2)"></i><i style="background:var(--m3)"></i><i style="background:var(--m4)"></i><i style="background:var(--m5)"></i><span>Plus de membres</span></div>`;
  if(!M) return legend;
  const lvl = n => n === 0 ? 1 : Math.max(2, Math.ceil(n / max * 5));
  const shapes = M.p.map(p => { const n = c[p.n]||0, l = lvl(n), sel = selected === p.n;
    const attrs = interactive ? `role="button" tabindex="0" data-act="mprov" data-v="${esc(p.n)}" aria-pressed="${sel}" aria-label="${esc(p.n)} : ${n} membre${n > 1 ? 's' : ''}"` : '';
    return `<g class="gprov${sel ? ' sel' : ''}${interactive ? ' click' : ''}" ${attrs}><title>${esc(p.n)} · ${n} membre${n > 1 ? 's' : ''}</title><path d="${p.d}" fill="var(--m${l})" fill-rule="evenodd"/></g>`; }).join('');
  const labels = M.p.map(p => { const n = c[p.n]||0, sm = p.n === 'Estuaire';
    return `<g class="glabel" transform="translate(${p.x} ${p.y})"><circle r="${n > 99 ? 20 : 16}" class="gcount${selected === p.n ? ' sel' : ''}"/><text class="gnum" dy="6">${n}</text><text class="gname" dy="${sm ? -24 : 34}">${esc(p.n)}</text></g>`; }).join('');
  return `<figure class="gmap" style="margin:0"><svg viewBox="0 0 ${M.w} ${M.h}" ${interactive ? 'role="group" aria-label="Carte du Gabon : choisir une province pour filtrer les membres"' : 'role="img" aria-label="Carte du Gabon avec le nombre de membres par province"'}>${shapes}<g class="gcity" transform="translate(83 201)"><path d="M0 -7L2 -2 7 -2 3 1 4.5 6 0 3 -4.5 6 -3 1 -7 -2 -2 -2Z"/><text x="-10" y="4" text-anchor="end">Libreville</text></g>${labels}</svg></figure>${legend}`;
}
function topSkills(n){ const c = {}; MEMBERS.forEach(m => (m.skills || []).forEach(s => c[s] = (c[s]||0) + 1)); return Object.entries(c).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0,n); }
function authorName(uid){
  const m = MEMBERS.find(x => x.uid===uid); if(m && m.nom) return m.nom;
  if(uid===ST.uid && S.me && S.me.nom) return S.me.nom;
  return S.names[uid] || 'Un membre';
}
function authorVille(uid){ const m = MEMBERS.find(x => x.uid===uid); return m ? m.ville : ''; }

/* ---------- Accueil ---------- */
function vAccueil(){
  const f = PROJECTS[0];
  const total = PROJECTS.reduce((s,p) => s + p.collecte, 0);
  const provs = new Set(MEMBERS.map(m => m.province).filter(p => p !== 'Diaspora')).size;
  const live = scLive()[0];
  return `${live ? `<div class="wrap" style="padding-top:18px"><div class="band" style="padding:18px 22px;border-radius:18px"><p style="flex:1 1 300px"><strong>Vote en cours : ${esc(live.titre)}</strong> <span style="color:var(--ink-band-muted)">· ${live.projets.length} projets · clôture le ${esc(dtCourt(live.cloture))}</span></p><a class="btn yellow" href="#projets" data-act="vote">${live.monVote ? 'Voir mon vote' : 'Voter'}</a></div></div>` : ''}
  <section class="hero"><div class="wrap hero-in">
    <div class="hero-txt">
      <span class="tag-y">Plateforme citoyenne · 9 provinces et la diaspora</span>
      <h1>Financer, accompagner, partager : bâtissons le Gabon <em>autrement</em>.</h1>
      <p class="lead">Gabonais Autrement réunit porteurs de projets, donateurs, accompagnateurs et talents de tout le pays. Chacun agit là où il est le plus utile : avec son argent, son temps ou ses compétences.</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:32px">
        <a class="btn yellow" href="#projets">Découvrir les projets</a>
        <a class="btn outline-light" href="#inscription">Inscrire mes compétences</a>
      </div>
    </div>
    ${f ? `<article class="panel hero-card" style="overflow:hidden">
      <div class="pimg${f.image ? ' has-img' : ''}" style="height:180px;background:var(--${f.tint || 'blue-soft'});color:var(--fg)">${pimgArt(f,56,1.3)}<span class="pill">${esc(lieu(f))}</span></div>
      <div style="padding:22px 24px 24px;display:flex;flex-direction:column;gap:12px">
        <p class="eyebrow">Projet à la une · ${esc(f.cat)}</p>
        <h2 style="font-size:23px;line-height:1.2">${esc(f.titre)}</h2>
        <p class="small muted">${esc(f.resume)}</p>
        ${f.statut ? `<span class="chip yellow" style="font-weight:600;align-self:flex-start">${esc(f.statut)}</span>` : ''}
        ${bar(pct(f))}
        <p class="small muted num"><strong style="color:var(--fg)">${fcfa(f.collecte)}</strong> sur ${nf.format(f.objectif)} · ${pct(f)} %</p>
        <p class="small muted num"><strong style="color:var(--fg)">${f.donateurs}</strong> donateurs · <strong style="color:var(--fg)">${accCount(f)}</strong> accompagnateurs · ${f.jours != null ? `<strong style="color:var(--fg)">${f.jours}</strong> jours restants` : `lancement <strong style="color:var(--fg)">${esc((f.lancement||[''])[0])}</strong>`}</p>
        <div style="display:flex;gap:10px;margin-top:4px">
          <a class="btn primary" style="flex:1" href="#projet-${esc(f.id)}" data-act="setmode" data-v="don">Faire un don</a>
          <a class="btn" style="flex:1;background:var(--blue-soft);color:var(--blue-ink)" href="#projet-${esc(f.id)}" data-act="setmode" data-v="acc">Accompagner</a>
        </div>
      </div>
    </article>` : ''}
  </div></section>

  <section class="stats" aria-label="Chiffres clés"><div class="wrap">
    <div class="stat"><b>${MEMBERS.length}</b><span class="muted">membres sur la carte</span></div>
    <div class="stat"><b>${PROJECTS.length}</b><span class="muted">projets présentés</span></div>
    <div class="stat"><b>${nf.format(Math.round(total/1e6*10)/10)} M</b><span class="muted">FCFA mobilisés${PROJECTS.some(p => p.exemple) ? ' (exemples compris)' : ''}</span></div>
    <div class="stat"><b>${provs} / 9</b><span class="muted">provinces représentées</span></div>
  </div></section>

  <section class="wrap section">
    <div class="shead"><div><p class="eyebrow">Une plateforme, cinq espaces</p><h2>Tout ce qu'il faut pour agir ensemble</h2></div></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(210px,1fr))">
      ${[['#projets','heart','green','Projets & financement','Soutenez un projet comme donateur ou comme accompagnateur des bénéficiaires.','Explorer'],
         ['#competences','network','blue','Réseau de compétences','Profil, compétences, localisation : la carte des talents du pays.','Voir la carte'],
         ['#evenements','video','yellow','Événements virtuels','Conférences et ateliers en ligne qui produisent des rapports collectifs.','Participer'],
         ['#mediatheque','doc','green','Médiathèque & documents','Vidéos, podcasts, articles et documents de référence.','Parcourir'],
         ['#mediatheque','chart','blue','Actualités & données',"Liens d'actualité et jeux de données ouverts pour la communauté.","S'informer"]
        ].map(([h,i,c,t,d,l]) => `<a class="panel module" href="${h}" ${t.startsWith('Actualités') ? 'data-act="mtab" data-v="Données"' : ''}>
          <span class="mi" style="background:var(--${c});color:${c==='yellow'?'var(--on-yellow)':'var(--on-accent)'}">${ico(i)}</span>
          <strong>${t}</strong><span class="muted small">${d}</span>
          <span class="small" style="margin-top:auto;font-weight:600;color:var(--${c==='yellow'?'yellow-ink':c})">${l} →</span></a>`).join('')}
    </div>
  </section>

  ${PROJECTS.length > 1 ? `<section class="wrap section">
    <div class="shead"><div><p class="eyebrow">Projets à soutenir</p><h2>Des initiatives près de chez vous</h2></div><a class="link" href="#projets">Tous les projets →</a></div>
    <div class="grid g3">${PROJECTS.slice(1,4).map(pcard).join('')}</div>
  </section>` : ''}

  <section class="wrap section">
    <div class="shead"><div><p class="eyebrow">Comment ça marche</p><h2>Trois façons de s'engager sur un projet</h2></div></div>
    <div class="grid g3">
      ${[['Porteur de projet','fg',['<strong>Présentez votre projet</strong>, ses bénéficiaires et son budget.',"<strong>Vérification</strong> par l'équipe de modération.",'<strong>Publiez vos besoins</strong> en fonds et en compétences.','<strong>Rendez compte</strong> par des mises à jour et un rapport final.']],
         ['Donateur','green',['<strong>Choisissez un projet</strong> par thème ou par province.','<strong>Donnez</strong> par Mobile Money, carte ou virement.',"<strong>Suivez l'usage des fonds</strong>, débloqués par paliers.","<strong>Recevez le rapport d'impact</strong> à la clôture."]],
         ['Accompagnateur','blue',['<strong>Repérez un besoin</strong> qui correspond à vos compétences.','<strong>Proposez votre aide</strong> : mentorat, formation, conseil.','<strong>Accompagnez les bénéficiaires</strong> sur la durée convenue.','<strong>Valorisez votre engagement</strong> sur votre profil.']]
        ].map(([t,c,steps]) => `<div class="panel role" style="padding:26px"><span class="chip" style="background:var(--${c});color:${c==='fg'?'var(--bg)':'var(--on-accent)'};font-weight:600">${t}</span><ol class="muted">${steps.map(s => `<li>${s.replace(/<strong>/g,'<strong style="color:var(--fg)">')}</li>`).join('')}</ol></div>`).join('')}
    </div>
  </section>

  <section class="wrap section">
    <div class="panel" style="padding:36px;display:flex;flex-wrap:wrap;gap:40px;align-items:center;border-radius:24px">
      <div style="flex:1 1 360px;min-width:0">
        <p class="eyebrow blue">Cartographie des compétences</p>
        <h2 style="font-size:clamp(28px,3.6vw,36px);margin-top:8px">Qui sait faire quoi, et où, dans tout le pays.</h2>
        <p class="muted" style="margin-top:16px;max-width:52ch">Chaque membre indique ses compétences principales et sa ville. La carte révèle les forces de chaque territoire et aide les projets à trouver un accompagnateur près de chez eux.</p>
        ${topSkills(6).length ? `<div class="chips" style="margin-top:18px">${topSkills(6).map(([s]) => `<span class="chip blue">${esc(s)}</span>`).join('')}</div>` : `<p class="small muted" style="margin-top:18px">Les compétences apparaîtront ici avec les premières inscriptions.</p>`}
        <a class="btn blue" style="margin-top:24px" href="#competences">Explorer la carte</a>
      </div>
      <div style="flex:1 1 400px;min-width:0">${mapHTML('', false)}</div>
    </div>
  </section>

  ${communauteHTML()}

  <section class="wrap section">
    <div class="shead"><div><p class="eyebrow yellow">Événements virtuels</p><h2>Débattre, contribuer, produire ensemble</h2></div><a class="link" href="#evenements">Tout l'agenda →</a></div>
    <div class="grid g2">${upcoming().slice(0,2).map(evCard).join('') || '<p class="muted">Les prochains événements seront annoncés ici.</p>'}</div>
  </section>

  <section class="wrap section" style="padding-bottom:88px">
    <div class="band">
      <div style="flex:1 1 440px;min-width:0"><h2 style="font-size:clamp(26px,3.4vw,36px)">Votre compétence peut changer un projet.</h2><p style="margin-top:10px;color:var(--ink-band-muted)">Inscription gratuite. Votre profil n'apparaît sur la carte que si vous l'acceptez.</p></div>
      <div style="display:flex;flex-wrap:wrap;gap:12px"><a class="btn yellow" href="#inscription">Créer mon profil</a><a class="btn outline-light" href="#projets" data-act="propose">Proposer un projet</a></div>
    </div>
  </section>`;
}

/* Dates des événements, affichées à l'heure de Libreville */
const TZ = 'Africa/Libreville';
const evParts = e => { const d = new Date(e.start);
  return { j: d.toLocaleDateString('fr-FR', {day:'numeric', timeZone:TZ}), m: d.toLocaleDateString('fr-FR', {month:'short', timeZone:TZ}),
    jour: d.toLocaleDateString('fr-FR', {weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:TZ}),
    h: d.toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit', timeZone:TZ}).replace(':', ' h '),
    fin: new Date(d.getTime() + e.duree * 60000).toLocaleTimeString('fr-FR', {hour:'2-digit', minute:'2-digit', timeZone:TZ}).replace(':', ' h ') }; };
const evState = e => { const s = new Date(e.start).getTime(), f = s + e.duree * 60000, n = Date.now();
  return n > f + 30 * 60000 ? 'passe' : n >= s ? 'direct' : n >= s - 30 * 60000 ? 'ouvert' : 'avenir'; };
const published = () => EVENTS.filter(e => e.publie);
const upcoming = () => published().filter(e => evState(e) !== 'passe');
function evAction(e, big){
  const st = evState(e), reg = S.evReg.includes(e.id);
  if(!e.publie) return '';
  if(st === 'passe') return `<span class="chip">Terminé</span>`;
  if(st === 'direct' || st === 'ouvert') return `<button class="btn ${st === 'direct' ? 'dark' : 'primary'}${big ? ' block' : ''}" data-act="evjoin" data-v="${esc(e.id)}">${st === 'direct' ? 'Rejoindre le direct' : 'Entrer dans la salle'}</button>`;
  return `<button class="btn ${reg?'ghost':'primary'}${big ? ' block' : ''}" data-act="evreg" data-v="${esc(e.id)}" aria-pressed="${reg}">${reg?ico('check',18,2.2)+' Inscrit':"S'inscrire"}</button>`;
}
function evCard(e){
  const d = evParts(e), st = evState(e), live = st === 'direct';
  return `<div class="panel ev">
    <div class="date" style="background:${live?'var(--yellow)':'var(--blue-soft)'};color:${live?'var(--on-yellow)':'var(--blue-ink)'}">${esc(d.m)}<b>${esc(d.j)}</b></div>
    <div style="display:flex;flex-direction:column;gap:6px;min-width:0;flex:1">
      <span class="small" style="font-weight:600;color:var(--green)">${esc(e.type)} · ${esc(d.h)}${live?' · <span style="color:var(--live)">en direct</span>':''}${e.exemple ? ' · <span class="muted">exemple</span>' : ''}</span>
      <a href="#evenement-${esc(e.id)}" style="text-decoration:none"><strong style="font-family:var(--f-display);font-size:19px;line-height:1.25">${esc(e.titre)}</strong></a>
      <span class="tiny muted">${e.inscrits} inscrit${e.inscrits > 1 ? 's' : ''} · proposé par ${esc(e.porteur)}</span>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;align-items:center">${evAction(e)}<a class="link" href="#evenement-${esc(e.id)}">Détails →</a></div>
    </div></div>`;
}

/* ---------- Projets ---------- */
/* Barre de navigation interne d'une page (sections) */
function subnav(items, label){
  return `<nav class="subnav" aria-label="${esc(label || 'Sur cette page')}"><div class="wrap"><div class="subnav-in">${items.filter(Boolean).map(([id, l, n]) => `<button class="tab" data-act="goto" data-v="${id}" data-sec="${id}">${l}${n ? ` <span class="badge-n">${n}</span>` : ''}</button>`).join('')}</div></div></nav>`;
}
function syncSubnav(){
  const btns = [...document.querySelectorAll('.subnav [data-sec]')]; if(!btns.length) return;
  const top = (parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hh')) || 70) + 130;
  let cur = btns[0];
  btns.forEach(b => { const el = document.getElementById(b.dataset.sec); if(el && el.getBoundingClientRect().top <= top) cur = b; });
  if((window.innerHeight + window.scrollY) >= document.body.scrollHeight - 4) cur = btns.filter(b => document.getElementById(b.dataset.sec)).pop() || cur;
  btns.forEach(b => b === cur ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
  const bar = cur.parentElement; if(bar && (cur.offsetLeft < bar.scrollLeft || cur.offsetLeft + cur.offsetWidth > bar.scrollLeft + bar.clientWidth)) bar.scrollLeft = cur.offsetLeft - 16;
}
window.addEventListener('scroll', () => { if(!syncSubnav.t) syncSubnav.t = requestAnimationFrame(() => { syncSubnav.t = 0; syncSubnav(); }); }, {passive:true});
const setHH = () => { const h = document.querySelector('header.site'); if(h) document.documentElement.style.setProperty('--hh', h.offsetHeight + 'px'); };
window.addEventListener('resize', setHH); window.addEventListener('load', setHH);
/* Projet à la une : le dernier projet choisi par la communauté, sinon le premier projet */
function featured(){
  const won = SCRUTINS.filter(v => v.gagnant).sort((a,b) => String(b.cloture).localeCompare(String(a.cloture)))[0];
  return (won && PROJECTS.find(p => p.id === won.gagnant)) || PROJECTS[0];
}
const enCours = f => PROJECTS.filter(p => p !== f && (p.statut || p.collecte < p.objectif)).sort((a,b) => String(b.at || '').localeCompare(String(a.at || '')));
function featCard(f){
  return `<article class="panel feat">
    <a class="pimg${f.image ? ' has-img' : ''}" href="#projet-${esc(f.id)}" style="background:var(--${f.tint || 'blue-soft'});color:var(--fg)" aria-label="${esc(f.titre)}">${pimgArt(f,80,1.2)}<span class="pill">${esc(lieu(f))}</span></a>
    <div class="feat-b">
      <p class="eyebrow">À la une · ${esc(f.cat)}</p>
      <h2><a href="#projet-${esc(f.id)}" style="text-decoration:none">${esc(f.titre)}</a></h2>
      <div class="chips">${choisi(f.id) ? '<span class="chip ok" style="font-weight:700">Choisi par la communauté</span>' : ''}${f.statut ? `<span class="chip yellow" style="font-weight:600">${esc(f.statut)}</span>` : ''}${f.exemple ? '<span class="chip red" style="font-weight:600">Exemple</span>' : ''}</div>
      <p class="muted">${esc(f.resume || '')}</p>
      ${bar(pct(f))}
      <p class="small muted num"><strong style="color:var(--fg)">${fcfa(f.collecte)}</strong> sur ${fcfa(f.objectif)} · ${f.donateurs} donateurs · ${accCount(f)} accompagnateurs</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:4px"><a class="btn primary" href="#projet-${esc(f.id)}" data-act="setmode" data-v="don">Faire un don</a><a class="btn" style="background:var(--blue-soft);color:var(--blue-ink)" href="#projet-${esc(f.id)}" data-act="setmode" data-v="acc">Accompagner</a><a class="btn ghost" href="#projet-${esc(f.id)}">Voir le projet</a></div>
    </div>
  </article>`;
}
function vProjets(){
  const cats = ['Tous', ...new Set(PROJECTS.map(p => p.cat))];
  const propCats = ['Agriculture','Éducation','Emploi des jeunes','Environnement','Santé','Énergie'];
  const f = featured(), cours = enCours(f).slice(0, 3), votes = votesSection(), live = scLive().length;
  return `<div class="wrap">
    <div class="page-head" style="padding-bottom:18px"><p class="eyebrow">Projets</p><h1>Projets à soutenir</h1><p class="lead muted">Chaque projet est vérifié avant publication. Soutenez-le par un don, proposez vos compétences, ou votez pour le prochain projet financé.</p></div>
  </div>
  ${subnav([f && ['p-une','À la une'], cours.length && ['p-cours','En cours'], ['p-tous','Tous les projets', 0], votes && ['vote', 'Votes', live], ['proposer','Proposer un projet']], 'Sections de la page Projets')}
  <div class="wrap">
    ${f ? `<section id="p-une" class="psec">${featCard(f)}</section>` : ''}
    ${cours.length ? `<section id="p-cours" class="psec"><div class="sec-h"><h2>Projets en cours</h2><p class="muted">Les derniers projets publiés, en recherche de dons et d'accompagnement.</p></div><div class="grid g3" style="margin-top:16px">${cours.map(pcard).join('')}</div></section>` : ''}
    <section id="p-tous" class="psec"><div class="sec-h"><h2>Tous les projets</h2><p class="muted">Recherchez par mot-clé, province ou thème.</p></div>
    <div class="panel filters" role="search" style="margin-top:16px">
      <label class="field" style="flex:2 1 240px">Rechercher<input id="pq" type="search" placeholder="Titre, ville, besoin…" value="${esc(S.q)}"></label>
      <label class="field" style="flex:1 1 180px">Province<select id="pprov"><option value="">Toutes</option>${PROVINCES.map(p => `<option ${S.prov===p.n?'selected':''}>${p.n}</option>`).join('')}</select></label>
    </div>
    <div class="tabs" style="margin-top:16px" role="group" aria-label="Thème">${cats.map(c => `<button class="tab" data-act="pcat" data-v="${esc(c)}" aria-pressed="${S.cat===c}">${esc(c)}</button>`).join('')}</div>
    <div id="plist" style="margin-top:20px"></div></section>
    <div id="votesBox">${votes ? `<div class="sec-h psec" style="padding-bottom:0"><h2>Votes de la communauté</h2><p class="muted">Les membres inscrits choisissent les prochains projets financés.</p></div>` : ''}${votes}</div>
    <section id="proposer" class="panel psec-box" style="margin-block:56px 88px;padding:28px;border-radius:22px">
      <p class="eyebrow">Vous portez un projet ?</p>
      <h2 style="font-size:30px;margin-top:8px">Proposer un projet</h2>
      <p class="muted" style="margin-top:8px;max-width:62ch">Décrivez votre projet en quelques lignes. L'équipe de modération vous recontacte pour compléter le dossier (budget détaillé, pièces justificatives) avant publication.</p>
      ${ST.uid ? '' : `<div class="notice warn" style="margin-top:16px"><a href="#connexion">Connectez-vous</a> ou <a href="#inscription">créez votre profil</a> pour proposer un projet.</div>`}
      <form id="fProp" class="grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-top:20px">
        <label class="field">Titre du projet<input id="prTitre" required maxlength="120" placeholder="ex. Atelier de couture solidaire"></label>
        <label class="field">Thème<select id="prCat">${propCats.map(c => `<option>${c}</option>`).join('')}<option>Autre</option></select></label>
        <label class="field">Province<select id="prProv">${PROVINCES.map(p => `<option>${p.n}</option>`).join('')}</select></label>
        <label class="field">Montant recherché (FCFA)<input id="prMont" type="number" min="0" step="50000" placeholder="ex. 3 000 000"></label>
        <label class="field" style="grid-column:1/-1">Bénéficiaires et objectif<textarea id="prDesc" rows="3" required maxlength="2000" placeholder="Qui en bénéficie, et ce qui change grâce au projet"></textarea></label>
        <label class="field" style="grid-column:1/-1">Compétences recherchées <span class="hint">séparées par des virgules</span><input id="prSkills" placeholder="ex. comptabilité, marketing"></label>
        <div style="grid-column:1/-1;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn primary" type="submit">Envoyer pour vérification</button><span class="small muted">Réponse sous 10 jours ouvrés.</span></div>
      </form>
      <div id="propOk" hidden class="notice" style="margin-top:16px"></div>
      <div id="mySubs"></div>
    </section>
  </div>`;
}
function renderPList(){
  if(!$('#plist')) return;
  const q = S.q.trim().toLowerCase();
  const list = PROJECTS.filter(p => (S.cat==='Tous' || p.cat===S.cat) && (!S.prov || p.province===S.prov || p.national) &&
    (!q || [p.titre,p.ville,p.province,p.resume,...(p.besoins||[]).map(b=>b.c)].join(' ').toLowerCase().includes(q)));
  $('#plist').innerHTML = `<p class="small muted" style="margin-bottom:14px">${list.length} projet${list.length>1?'s':''}</p>` +
    (list.length ? `<div class="grid g3">${list.map(pcard).join('')}</div>` : `<div class="panel" style="padding:28px"><strong>Aucun projet ne correspond.</strong><p class="muted" style="margin-top:6px">Essayez une autre province ou un autre thème.</p></div>`);
}
const SUB_STATUTS = {approuve:['Approuvé et publié','green'], refuse:['Refusé','red'], complements:['Compléments demandés','yellow']};
function renderMySubs(){
  const el = $('#mySubs'); if(!el) return;
  const list = S.mySubs || [];
  if(!list.length || !ST.uid){ el.innerHTML = ''; return; }
  el.innerHTML = `<h3 style="font-size:20px;margin-top:28px">Mes projets soumis</h3>${subsHTML(list)}`;
}
function subsHTML(list){
  return `<div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${list.slice().reverse().map(s => {
    const d = SUB_STATUTS[s.statut];
    const rep = (s.reponses || []).slice(-1)[0], answered = rep && (!s.decision || rep.at > s.decision);
    return `<div class="panel" style="padding:16px;display:flex;flex-direction:column;gap:10px"><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center"><div style="min-width:0;flex:1 1 260px"><strong>${esc(s.titre)}</strong><p class="tiny muted" style="margin-top:2px">Envoyé ${esc(when(s.at))}</p></div><div style="display:flex;gap:12px;align-items:center">${d ? `<span class="chip ${d[1]}" style="font-weight:600">${s.statut === 'complements' && answered ? 'Réponse envoyée' : d[0]}</span>` : `<span class="chip" style="font-weight:600;background:var(--blue-soft);color:var(--blue-ink)">En attente de vérification</span>`}${s.statut === 'approuve' ? `<a class="link" href="#projet-c-${esc(s.id)}">Voir la fiche</a>` : ''}</div></div>
      ${s.note ? `<p class="small" style="background:var(--yellow-soft);border-radius:10px;padding:10px 12px"><strong>Note de l'équipe :</strong> ${esc(s.note)}</p>` : ''}
      ${(s.reponses || []).length ? `<div class="small" style="display:flex;flex-direction:column;gap:6px">${s.reponses.map(r => `<p style="white-space:pre-line;background:var(--surface-2);border-radius:10px;padding:10px 12px"><span class="tiny muted" style="display:block">Votre réponse · ${esc(when(r.at))}</span>${esc(r.texte)}</p>`).join('')}</div>` : ''}
      ${(s.docs || []).length ? `<div><p class="small" style="font-weight:700;margin-bottom:6px">Documents joints (${s.docs.length})${s.statut === 'approuve' ? ' · visibles de tous sur la fiche du projet' : ' · publiés avec le projet'}</p>${docList(s.docs, true)}</div>` : ''}
      ${s.statut !== 'refuse' ? `<details data-k="subrep-${esc(s.id)}" ${s.statut === 'complements' && !answered ? 'open' : ''}><summary class="small" style="cursor:pointer;font-weight:600;color:var(--blue)">${s.statut === 'complements' ? 'Répondre à la demande de compléments' : 'Ajouter des documents ou un message'}</summary>
        <form data-form="subrep" data-id="${esc(s.id)}" style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
          <label class="field">Votre réponse à l'équipe <span class="hint">facultatif si vous joignez des documents</span><textarea id="srTxt-${esc(s.id)}" rows="3" maxlength="3000" placeholder="Précisions, budget détaillé, calendrier…"></textarea></label>
          <label class="field">Documents <span class="hint">PDF, images, Word, Excel, PowerPoint · 5 Mo maximum par fichier · ils seront publics sur la fiche du projet une fois celui-ci publié</span><input id="srFiles-${esc(s.id)}" type="file" multiple accept="${DOC_ACCEPT}"></label>
          <button class="btn primary" type="submit" style="align-self:flex-start">Envoyer</button>
        </form></details>` : ''}
    </div>`; }).join('')}</div>`;
}

function projetDetails(p){
  let h = '';
  if(p.chiffres) h += `<section style="margin-top:32px"><h2 style="font-size:24px">Le projet en bref</h2><div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin-top:14px">${p.chiffres.map(([v,l]) => `<div style="border-top:4px solid var(--yellow);padding-top:12px"><p class="num" style="font-family:var(--f-display);font-size:40px;font-weight:700;line-height:1">${esc(v)}</p><p class="small muted" style="margin-top:6px">${esc(l)}</p></div>`).join('')}</div></section>`;
  if(p.criteres) h += `<section style="margin-top:32px"><h2 style="font-size:24px">Qui peut candidater</h2><div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:14px;align-items:flex-start"><ul style="flex:2 1 320px;margin:0;padding-left:20px;display:flex;flex-direction:column;gap:6px">${p.criteres.map(c => `<li>${esc(c)}</li>`).join('')}</ul>${p.priorites ? `<div class="panel" style="flex:1 1 240px;padding:18px;border:2px solid var(--yellow)"><strong>Priorités et sélection</strong><p class="small muted" style="margin-top:6px">${esc(p.priorites)}</p></div>` : ''}</div></section>`;
  if(p.repartition) h += `<section style="margin-top:32px"><h2 style="font-size:24px">Répartition de chaque don</h2><div role="img" aria-label="${esc(p.repartition.map(r => r[0]+' % '+r[1]).join(', '))}" style="display:flex;height:22px;border-radius:99px;overflow:hidden;margin-top:14px">${p.repartition.map(r => `<span style="width:${+r[0]}%;background:${esc(r[2])}"></span>`).join('')}</div><div style="display:flex;flex-direction:column;gap:8px;margin-top:12px">${p.repartition.map(r => `<p class="small" style="display:flex;gap:10px;align-items:center"><span style="width:14px;height:14px;border-radius:4px;background:${esc(r[2])};flex:none"></span><strong class="num">${+r[0]} %</strong> ${esc(r[1])}</p>`).join('')}</div></section>`;
  if(p.objectifs) h += `<section style="margin-top:32px"><h2 style="font-size:24px">Objectifs mesurables</h2><div class="panel" style="margin-top:14px;overflow:hidden">${p.objectifs.map(([v,l],i) => `<div style="display:flex;gap:16px;align-items:baseline;padding:13px 18px;${i?'border-top:1px solid var(--line)':''}"><strong class="num" style="flex:0 0 120px;font-family:var(--f-display);font-size:20px;color:var(--yellow-ink)">${esc(v)}</strong><span>${esc(l)}</span></div>`).join('')}</div></section>`;
  if(p.calendrier) h += `<section style="margin-top:32px"><h2 style="font-size:24px">Calendrier</h2><ol style="list-style:none;margin:14px 0 0;padding:0;display:flex;flex-direction:column;gap:0">${p.calendrier.map(([d,t]) => `<li style="display:flex;gap:16px;padding:10px 0;border-bottom:1px solid var(--line)"><strong style="flex:0 0 130px;${d.startsWith('Oct. 2027')?'color:var(--yellow-ink)':''}">${esc(d)}</strong><span class="muted">${esc(t)}</span></li>`).join('')}</ol></section>`;
  return h;
}
function accListHTML(p){
  const uids = offersFor(p.id);
  if(!uids.length) return `<p class="small muted">Aucune proposition pour l'instant. Soyez le premier à proposer votre aide.</p>`;
  return uids.map((u,i) => { const m = MEMBERS.find(x => x.uid === u); const last = ENG.filter(e => e.uid === u && e.projet === p.id).pop();
    return `<div style="display:flex;gap:12px;align-items:center">${avatar(authorName(u),i,m && m.photo)}<div style="min-width:0"><p style="font-weight:600;font-size:15px">${esc(authorName(u))}${last && modStatus('eng:' + last.id) === 'accepte' ? ' <span class="chip green" style="font-size:12px;padding:1px 8px">Acceptée</span>' : ''}</p><p class="tiny muted">${esc(last ? last.besoin : '')}${m && m.ville ? ' · ' + esc(m.ville) : ''}</p></div></div>`; }).join('');
}
function vProjet(id){
  const p = PROJECTS.find(x => x.id === id);
  if(!p) return `<div class="wrap page-head" style="padding-bottom:88px"><h1>${ST.status === 'loading' ? 'Chargement…' : 'Projet introuvable'}</h1><p class="lead muted">${ST.status === 'loading' ? '' : `Ce projet n'existe pas ou a été clôturé. <a class="link" href="#projets">Voir les projets</a>`}</p></div>`;
  const total = (p.budget || []).reduce((s,b) => s + b[1], 0);
  const open = (p.besoins || []).filter(b => b.s !== 'Pourvu');
  const amounts = [5000,10000,25000,50000];
  return `<div class="wrap">
    <p class="small muted" style="padding-top:24px"><a href="#accueil" style="text-decoration:none">Accueil</a> / <a href="#projets" style="text-decoration:none">Projets</a> / <span style="color:var(--fg)">${esc(p.titre)}</span></p>
    <div class="split" style="padding-top:20px">
      <div class="main">
        <div class="chips"><span class="chip green" style="font-weight:600">${esc(p.cat)}</span><span class="chip" style="font-weight:600">${ico('pin',14,2)} ${esc(lieu(p))}</span>${p.statut ? `<span class="chip yellow" style="font-weight:600">${esc(p.statut)}</span>` : `<span class="chip" style="background:var(--fg);color:var(--bg);font-weight:600">${ico('check',14,2.4)} Projet vérifié</span>`}${p.exemple ? '<span class="chip red" style="font-weight:600">Projet d\'exemple</span>' : ''}${choisi(p.id) ? '<span class="chip ok" style="font-weight:700">Choisi par la communauté</span>' : ''}</div>
        <h1 style="font-size:clamp(30px,4.4vw,44px);margin-top:16px">${esc(p.titre)}</h1>
        <p class="muted" style="font-size:18px;margin-top:10px">Porté par ${esc(p.porteur)} · ${esc(p.benef)}</p>
        <div class="pimg${p.image ? ' has-img' : ''}" id="pImgBox" data-v="${esc(p.image || '')}" style="height:320px;border-radius:20px;margin-top:22px;background:var(--${p.tint || 'blue-soft'});color:var(--fg);justify-content:center;align-items:center">${pimgArt(p,96,1)}</div>
        <div id="pImgCtl">${pimgCtl(p)}</div>
        <section style="margin-top:32px"><h2 style="font-size:24px">Le projet</h2><p style="margin-top:10px;font-size:17px;line-height:1.65;max-width:68ch;white-space:pre-line">${esc(p.desc)}</p></section>
        ${projetDetails(p)}
        <section style="margin-top:32px"><h2 style="font-size:24px">Budget prévisionnel</h2>
          <div class="panel budget num" style="margin-top:14px;overflow:hidden">${(p.budget || []).map(b => `<div><span>${esc(b[0])}</span><span>${fcfa(b[1])}</span></div>`).join('')}<div><span>Total</span><span>${fcfa(total)}</span></div></div>
          <p class="small muted" style="margin-top:10px">${esc(p.budgetNote || 'Fonds placés en séquestre et débloqués en 3 paliers, sur présentation des justificatifs.')}</p></section>
        ${(p.besoins || []).length ? `<section style="margin-top:32px"><h2 style="font-size:24px">Besoins d'accompagnement</h2><p class="muted" style="margin-top:6px">Les bénéficiaires recherchent des membres prêts à partager leurs compétences.</p>
          <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));margin-top:16px">${p.besoins.map(b => `<div class="panel need"><strong>${esc(b.c)}</strong><p class="small muted" style="margin-top:4px">${esc(b.d)}</p><p class="tiny" style="margin-top:10px;font-weight:600;color:${b.s==='Pourvu'?'var(--muted)':'var(--green)'}">${b.s==='Pourvu'?'Pourvu':'Recherche en cours'}</p></div>`).join('')}</div></section>` : ''}
        ${(p.docs || []).length || ST.admin || (ST.uid && p.porteurUid === ST.uid) ? `<section style="margin-top:32px"><h2 style="font-size:24px">Documents du projet</h2><p class="muted" style="margin-top:6px">Pièces publiées par le porteur ou l'équipe : budget, devis, statuts, photos…</p><div style="margin-top:14px" id="docsBox">${docsBoxHTML(p)}</div>${canEditProjet(p) ? docUploadForm(p.id, ST.admin ? 'Ajouter des documents (équipe)' : 'Ajouter des documents') : ''}</section>` : ''}
        ${p.maj ? `<section style="margin-top:32px"><h2 style="font-size:24px">Dernière mise à jour</h2><div class="panel" style="padding:20px;margin-top:14px"><p class="tiny muted">${esc(p.majDate || '')}</p><p style="margin-top:6px">${esc(p.maj)}</p></div>${p.source ? `<p class="tiny muted" style="margin-top:12px">Source : ${esc(p.source)}</p>` : ''}</section>` : ''}
      </div>
      <aside class="side">
        <div class="panel" style="padding:24px;border-radius:20px" id="fundBox">
          <p class="num" style="font-family:var(--f-display);font-size:30px;font-weight:700" id="pColl">${fcfa(p.collecte)}</p>
          <p class="muted small">collectés sur un objectif de ${fcfa(p.objectif)}</p>
          <div style="margin-top:14px" id="pBar">${bar(pct(p))}</div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:16px;text-align:center" class="num">
            <div><b style="font-size:20px" id="pDon">${p.donateurs}</b><p class="tiny muted">donateurs</p></div>
            <div><b style="font-size:20px" id="pAcc">${accCount(p)}</b><p class="tiny muted">accompagnateurs</p></div>
            <div>${p.jours != null ? `<b style="font-size:20px">${p.jours}</b><p class="tiny muted">jours restants</p>` : `<b style="font-size:20px">${esc((p.lancement||['—'])[0])}</b><p class="tiny muted">${esc((p.lancement||['','date à préciser'])[1])}</p>`}</div>
          </div>
          <p style="margin:24px 0 8px;font-weight:600" id="modeLbl">Je contribue en tant que</p>
          <div class="seg" role="tablist" aria-labelledby="modeLbl">
            <button role="tab" data-act="setmode" data-v="don" aria-selected="${S.mode==='don'}">Donateur</button>
            <button role="tab" data-act="setmode" data-v="acc" aria-selected="${S.mode==='acc'}">Accompagnateur</button>
          </div>
          <form id="fDon" data-id="${esc(p.id)}" ${S.mode==='don'?'':'hidden'} style="margin-top:18px;display:flex;flex-direction:column;gap:14px">
            <fieldset style="border:none;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Montant du don</legend>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${amounts.map(a => `<label class="opt num" style="justify-content:center;font-weight:600"><input type="radio" name="amt" value="${a}" ${S.amount===a?'checked':''} class="sr">${nf.format(a)} FCFA</label>`).join('')}</div>
            </fieldset>
            <label class="field">Autre montant (FCFA)<input id="amtOther" type="number" min="500" step="500" placeholder="ex. 15 000"></label>
            <fieldset style="border:none;padding:0;margin:0;display:flex;flex-direction:column;gap:8px"><legend class="small" style="font-weight:600;margin-bottom:8px">Moyen de paiement</legend>
              <label class="opt"><input type="radio" name="pay" value="mm" checked> Mobile Money (Airtel Money, Moov Money)</label>
              <label class="opt"><input type="radio" name="pay" value="cb"> Carte bancaire (Visa, Mastercard)</label>
              <label class="opt"><input type="radio" name="pay" value="paypal"> PayPal (diaspora, payé en euros)</label>
              <label class="opt"><input type="radio" name="pay" value="vir"> Virement bancaire (diaspora)</label>
            </fieldset>
            <label class="field" id="phoneField">Numéro Mobile Money<input id="donPhone" type="tel" autocomplete="tel" maxlength="30" placeholder="+241 77 12 34 56"></label>
            ${ST.uid ? '' : `<label class="field">E-mail pour le reçu <span class="hint">facultatif</span><input id="donMail" type="email" autocomplete="email" maxlength="120"></label>`}
            <label class="small" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" id="anon" style="margin-top:4px"> Rester anonyme sur la page du projet</label>
            <button class="btn primary block" type="submit" id="donBtn">Donner ${nf.format(S.amount)} FCFA</button>
            <p class="tiny muted" style="text-align:center" id="payNote"></p>
          </form>
          <form id="fAcc" data-id="${esc(p.id)}" ${S.mode==='acc'?'':'hidden'} style="margin-top:18px;display:flex;flex-direction:column;gap:14px">
            ${open.length ? `
            <label class="field">Besoin auquel je réponds<select id="accNeed">${open.map(b => `<option>${esc(b.c)}</option>`).join('')}<option>Autre compétence</option></select></label>
            <label class="field">Format<select id="accFmt"><option>À distance</option><option>Sur place (${esc(p.ville || 'au Gabon')})</option><option>Mixte</option></select></label>
            <label class="field">Disponibilité<select id="accDispo"><option>1 à 2 h par semaine</option><option>Une journée par mois</option><option>Mission ponctuelle</option></select></label>
            <label class="field">Message au porteur du projet <span class="hint">lu par l'équipe de modération uniquement</span><textarea id="accMsg" rows="3" required maxlength="1500" placeholder="Votre expérience et ce que vous proposez"></textarea></label>
            <button class="btn blue block" type="submit">Proposer mon accompagnement</button>
            <p class="tiny muted" style="text-align:center">${S.me ? 'Votre profil et votre proposition apparaîtront dans les activités de la communauté (sans le message).' : '<a href="#inscription">Créez votre profil</a> pour proposer votre aide.'}</p>`
            : `<div class="notice">Tous les besoins d'accompagnement sont pourvus. Vous pouvez toujours soutenir le projet par un don.</div>`}
          </form>
          <div id="contribOk" hidden class="notice" style="margin-top:16px"></div>
        </div>
        <div class="panel" style="padding:22px;border-radius:20px">
          <p style="font-weight:600">Équipe d'accompagnement</p>
          <div id="equipe" style="display:flex;flex-direction:column;gap:12px;margin-top:14px">${equipeHTML(p)}</div>
        </div>
        <div class="panel" style="padding:22px;border-radius:20px">
          <p style="font-weight:600">Ils proposent leur aide</p>
          <div id="accList" style="display:flex;flex-direction:column;gap:12px;margin-top:14px">${accListHTML(p)}</div>
        </div>
        <div class="panel" style="padding:22px;border-radius:20px;background:var(--surface);color:var(--fg);border:2px solid var(--yellow)">
          <p style="font-weight:600">Porteur du projet</p>
          <p style="margin-top:6px;color:var(--ink-band-muted);font-size:15px">${esc(p.porteur)} · ${esc(p.porteurNote || 'statuts et identité vérifiés')}</p>
        </div>
      </aside>
    </div>
  </div>`;
}

/* ---------- Réseau de compétences ---------- */
function vCompetences(){
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow blue">Réseau de compétences</p><h1>La carte des talents de la communauté</h1><p class="lead muted">Trouvez un accompagnateur, un intervenant ou un partenaire selon sa compétence et sa province. Touchez une province sur la carte pour voir ses membres. Seuls les membres qui l'ont accepté apparaissent.</p></div>
    <div class="panel filters" role="search">
      <label class="field" style="flex:2 1 240px">Compétence ou métier<input id="mq" type="search" placeholder="ex. comptabilité, agronomie" value="${esc(S.mq)}"></label>
      <label class="field" style="flex:1 1 170px">Province<select id="mprov"><option value="">Toutes</option>${PROVINCES.map(p => `<option ${S.mprov===p.n?'selected':''}>${p.n}</option>`).join('')}<option ${S.mprov==='Diaspora'?'selected':''}>Diaspora</option></select></label>
      <label class="field" style="flex:1 1 170px">Profil<select id="mtype"><option value="">Tous les profils</option><option value="accompagnateur" ${S.mtype==='accompagnateur'?'selected':''}>Accompagnateurs</option><option value="porteur" ${S.mtype==='porteur'?'selected':''}>Porteurs de projet et bénéficiaires</option></select></label>
      <label class="field" style="flex:1 1 170px">Disponible pour<select id="mdispo"><option value="">Tout type</option>${Object.entries(DISPO).map(([k,v]) => `<option value="${k}" ${S.mdispo===k?'selected':''}>${v}</option>`).join('')}</select></label>
    </div>
    <section class="panel mapwrap">
      <div class="mapcol"><div id="mapBox"></div></div>
      <div class="mapside">
        <div id="provInfo"></div>
        <button class="opt dias" data-act="mprov" data-v="Diaspora" aria-pressed="${S.mprov==='Diaspora'}" id="diasBtn"><span style="display:flex;gap:12px;align-items:center">${ico('wave',22,1.8)}<span><strong style="display:block">Diaspora</strong><span class="small muted" id="diasN"></span></span></span><b class="num" id="diasC" style="font-family:var(--f-display);font-size:24px"></b></button>
        <div id="skillBox"></div>
      </div>
    </section>
    <section style="margin-top:32px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;flex-wrap:wrap"><h2 style="font-size:24px" id="mTitle">Profils</h2><span class="small muted num" id="mCount"></span></div>
      <div id="mlist" style="margin-top:16px"></div>
      <div class="band" style="margin-block:28px 88px;padding:24px;border-radius:18px"><p style="flex:1 1 300px">Vous avez une compétence utile ? <span style="color:var(--ink-band-muted)">Ajoutez votre profil pour apparaître sur la carte.</span></p><a class="btn yellow" href="#inscription">${S.me ? 'Modifier mon profil' : 'Ajouter mon profil'}</a></div>
    </section>
  </div>`;
}
function provInfoHTML(){
  const c = countBy(), total = MEMBERS.length, dias = c.Diaspora || 0, covered = PROVINCES.filter(p => c[p.n]).length;
  if(!S.mprov) return `<p class="eyebrow">Toute la communauté</p><p style="font-family:var(--f-display);font-size:44px;font-weight:700;line-height:1.05;margin-top:6px" class="num">${total}</p><p class="muted">membre${total > 1 ? 's' : ''} sur la carte</p>
    <dl class="kv" style="margin-top:14px"><dt>Provinces représentées</dt><dd class="num">${covered} sur 9</dd><dt>Au Gabon</dt><dd class="num">${total - dias}</dd><dt>Dans la diaspora</dt><dd class="num">${dias}</dd></dl>`;
  const n = c[S.mprov] || 0, ms = MEMBERS.filter(m => m.province === S.mprov);
  const acc = ms.filter(m => m.type === 'accompagnateur' || m.type === 'les_deux').length, por = ms.filter(m => m.type === 'porteur' || m.type === 'les_deux').length;
  const villes = [...new Set(ms.map(m => m.ville).filter(Boolean))].slice(0, 6);
  return `<p class="eyebrow">${S.mprov === 'Diaspora' ? 'Hors du Gabon' : 'Province'}</p><p style="font-family:var(--f-display);font-size:30px;font-weight:700;line-height:1.1;margin-top:6px">${esc(S.mprov)}</p>
    <p class="muted" style="margin-top:4px"><strong class="num" style="color:var(--fg)">${n}</strong> membre${n > 1 ? 's' : ''}</p>
    <dl class="kv" style="margin-top:12px"><dt>Accompagnateurs</dt><dd class="num">${acc}</dd><dt>Porteurs de projet</dt><dd class="num">${por}</dd>${villes.length ? `<dt>${S.mprov === 'Diaspora' ? 'Villes' : 'Villes'}</dt><dd>${villes.map(esc).join(', ')}</dd>` : ''}</dl>
    <button class="link" data-act="mprov" data-v="${esc(S.mprov)}" style="background:none;border:none;cursor:pointer;padding:0;margin-top:10px">Voir tout le pays</button>`;
}
function skillsHTML(){
  const pool = S.mprov ? MEMBERS.filter(m => m.province === S.mprov) : MEMBERS;
  const c = {}; pool.forEach(m => (m.skills || []).forEach(s => c[s] = (c[s]||0) + 1));
  const skills = Object.entries(c).sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0])).slice(0, 6), max = skills.length ? skills[0][1] : 1;
  return `<h3 style="font-size:17px">Compétences les plus représentées${S.mprov ? '' : ''}</h3>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${skills.length ? skills.map(([s,n]) => `<button data-act="mskill" data-v="${esc(s)}" style="background:none;border:none;padding:0;text-align:left;cursor:pointer;font:inherit;color:inherit"><div style="display:flex;justify-content:space-between" class="small"><span>${esc(s)}</span><span class="muted num">${n}</span></div><div style="margin-top:4px">${bar(Math.round(n/max*100),'blue')}</div></button>`).join('') : '<p class="small muted">Aucune compétence déclarée ici pour l\'instant.</p>'}</div>`;
}
function contactBlock(m){
  const c = ST.admin ? (CONTACTS[m.uid] || {}) : {};
  const email = m.email || c.email || '', tel = m.tel || c.tel || '';
  const rows = [];
  if(email) rows.push(`<span>E-mail : <span style="user-select:all;color:var(--fg);font-weight:600;overflow-wrap:anywhere">${esc(email)}</span></span>`);
  if(tel) rows.push(`<span>Tél. : <span style="user-select:all;color:var(--fg);font-weight:600">${esc(tel)}</span></span>`);
  if(ST.admin){
    const loc = [c.quartier, m.ville, m.pays].filter(Boolean).map(esc).join(', ');
    if(loc) rows.push(`<span>Localisation : ${loc}</span>`);
    if(c.gps && isFinite(c.gps.lat) && isFinite(c.gps.lng)) rows.push(`<a href="https://www.openstreetmap.org/?mlat=${+c.gps.lat}&mlon=${+c.gps.lng}#map=15/${+c.gps.lat}/${+c.gps.lng}" target="_blank" rel="noopener noreferrer" style="color:var(--blue);font-weight:600">Voir le point GPS (${+c.gps.lat}, ${+c.gps.lng})</a>`);
  }
  if(!rows.length) return '';
  return `<div class="small muted" style="display:flex;flex-direction:column;gap:2px;border-top:1px solid var(--line);padding-top:10px">${rows.join('')}${ST.admin && !m.email ? '<span class="tiny">Visible par les administrateurs uniquement</span>' : ''}</div>`;
}
function renderMembers(){
  if(!$('#mlist')) return;
  const q = S.mq.trim().toLowerCase();
  const list = MEMBERS.filter(m => (!S.mprov || m.province===S.mprov) && (!S.mdispo || m.dispo.includes(S.mdispo)) && (!S.mtype || m.type===S.mtype || m.type==='les_deux') &&
    (!q || [m.nom,m.metier,m.ville,...m.skills].join(' ').toLowerCase().includes(q)));
  $('#mapBox').innerHTML = mapHTML(S.mprov, true);
  $('#diasBtn').setAttribute('aria-pressed', S.mprov==='Diaspora');
  const nd = MEMBERS.filter(m=>m.province==='Diaspora').length;
  $('#diasN').textContent = 'membres vivant hors du Gabon'; $('#diasC').textContent = nd;
  $('#provInfo').innerHTML = provInfoHTML(); $('#skillBox').innerHTML = skillsHTML();
  $('#mTitle').textContent = 'Profils · ' + (S.mprov || 'tout le pays');
  $('#mCount').textContent = list.length + ' résultat' + (list.length>1?'s':'');
  $('#mlist').innerHTML = list.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">${list.map((m,i) => `
    <article class="panel mcard">
      <div style="display:flex;gap:12px;align-items:center">${avatar(m.nom,i,m.photo,'lg')}<div style="min-width:0"><p style="font-weight:700"><a href="#membre-${esc(m.uid)}" style="color:inherit">${esc(m.nom)}</a>${m.isMe?' <span class="chip yellow" style="font-size:12px">Vous</span>':''}${m.demo?' <span class="chip red" style="font-size:12px">Fictif</span>':''}${modStatus('membre:'+m.uid)==='verifie'?' <span class="chip green" style="font-size:12px">Profil vérifié</span>':''}${ST.admin && modStatus('membre:'+m.uid)==='masque'?' <span class="chip red" style="font-size:12px">Masqué</span>':''}${m.isMe && !m.visible ? ' <span class="chip" style="font-size:12px">Non visible sur la carte</span>' : ''}</p><p class="small muted">${esc(m.metier)} · ${esc(m.ville)}${m.province!=='Diaspora'?', '+esc(m.province):' (diaspora)'}</p></div></div>
      ${m.type ? `<div>${ptypeChip(m.type)}</div>` : ''}
      <div class="chips">${m.skills.map(s => `<span class="chip blue">${esc(s)}</span>`).join('')}</div>
      <p class="small" style="color:var(--green);font-weight:600">${m.dispo.map(d => DISPO[d]).filter(Boolean).join(' · ')}</p>
      ${contactBlock(m)}
      <div style="display:flex;gap:8px;margin-top:auto;align-items:center;flex-wrap:wrap">${m.isMe ? `<a class="btn ghost" href="#inscription">Modifier mon profil</a>` : followBtn(m.uid)}<a class="btn ghost" href="#membre-${esc(m.uid)}">Voir ses activités</a>${!m.isMe && m.email ? `<button class="btn ghost" data-act="copy" data-v="${esc(m.email)}">Copier l'e-mail</button>` : ''}${ST.admin && !m.isMe ? `<button class="del" data-act="delm" data-v="${esc(m.uid)}">Retirer de la carte</button>` : ''}</div>
    </article>`).join('')}</div>` : MEMBERS.length
      ? `<div class="empty"><strong>Aucun membre ne correspond.</strong><p class="muted" style="margin-top:6px">Élargissez la recherche ou retirez le filtre de province.</p></div>`
      : `<div class="empty"><strong>${ST.status==='loading' ? 'Chargement des membres…' : "Aucun membre inscrit pour l'instant."}</strong><p class="muted" style="margin-top:6px">Les profils des membres qui acceptent d'être visibles s'affichent ici et sur la carte.</p><a class="btn primary" style="margin-top:14px" href="#inscription">Être le premier inscrit</a></div>`;
}

/* ---------- Comptes : connexion, inscription, mot de passe ---------- */
const PWD_RULES = [['len','Au moins 8 caractères', v => v.length >= 8],['maj','Une majuscule', v => /[A-ZÀ-Ý]/.test(v)],['min','Une minuscule', v => /[a-zà-ÿ]/.test(v)],['num','Un chiffre', v => /\d/.test(v)],['spe','Un caractère spécial (! ? @ # …)', v => /[^A-Za-zÀ-ÿ0-9]/.test(v)]];
function pwdFields(label){
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <label class="field">${label || 'Mot de passe'}
        <span style="display:flex;gap:6px"><input id="iPwd" type="password" autocomplete="new-password" maxlength="128" required style="flex:1"><button type="button" class="icon-btn" data-act="pwdshow" aria-label="Afficher le mot de passe" aria-pressed="false" style="flex:none">${ico('eye',20)}</button></span>
      </label>
      <label class="field">Confirmer le mot de passe<input id="iPwd2" type="password" autocomplete="new-password" maxlength="128" required></label>
    </div>
    <div>
      <div style="display:flex;align-items:center;gap:10px"><div class="bar" style="flex:1" role="presentation"><i id="pwdBar" style="width:0%"></i></div><span class="tiny" id="pwdLbl" style="font-weight:600;min-width:70px;text-align:right">—</span></div>
      <ul id="pwdRules" style="list-style:none;margin:10px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px" class="tiny muted">${PWD_RULES.map(r => `<li data-rule="${r[0]}">○ ${r[1]}</li>`).join('')}<li data-rule="match">○ Les deux saisies sont identiques</li></ul>
    </div>`;
}
function updatePwd(){
  if(!$('#pwdBar')) return;
  const v = $('#iPwd').value || '', v2 = ($('#iPwd2') && $('#iPwd2').value) || '';
  const ok = PWD_RULES.map(r => r[2](v)), score = ok.filter(Boolean).length + (v.length >= 12 ? 1 : 0);
  const lv = !v ? ['—', 0, 'var(--muted)'] : score <= 2 ? ['Faible', 25, '#C2272D'] : score <= 4 ? ['Moyen', 55, '#B08400'] : score === 5 ? ['Bon', 80, '#1F63C4'] : ['Fort', 100, '#1450A3'];
  $('#pwdBar').style.width = lv[1] + '%'; $('#pwdBar').style.background = lv[2];
  $('#pwdLbl').textContent = lv[0]; $('#pwdLbl').style.color = lv[2];
  document.querySelectorAll('#pwdRules li').forEach(li => {
    const k = li.dataset.rule, i = PWD_RULES.findIndex(r => r[0] === k), pass = k === 'match' ? (v && v === v2) : ok[i];
    li.textContent = (pass ? '✓ ' : '○ ') + li.textContent.slice(2);
    li.style.color = pass ? 'var(--green)' : ''; li.style.fontWeight = pass ? '600' : '';
  });
}
function checkPwd(){
  const v = $('#iPwd').value, v2 = $('#iPwd2').value;
  const miss = PWD_RULES.filter(r => !r[2](v));
  if(miss.length){ toast('Mot de passe trop faible : ' + miss.map(r => r[1].toLowerCase()).join(', ') + '.'); $('#iPwd').focus(); return null; }
  if(v !== v2){ toast('Les deux mots de passe ne sont pas identiques.'); $('#iPwd2').focus(); return null; }
  return v;
}
function vConnexion(){
  if(ST.uid) return `<div class="wrap auth"><div class="page-head"><h1>Vous êtes connecté</h1><p class="lead muted">Compte : ${esc(ST.email)}</p></div><div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><a class="btn primary" href="#inscription">Mon profil</a><a class="btn ghost" href="#compte">Mon compte</a></div></div>`;
  const forgot = S.loginTab === 'forgot';
  return `<div class="wrap auth">
    <div class="page-head"><p class="eyebrow">Espace membre</p><h1>${forgot ? 'Mot de passe oublié' : 'Se connecter'}</h1><p class="lead muted">${forgot ? 'Indiquez votre adresse e-mail : vous recevrez un lien pour choisir un nouveau mot de passe.' : 'Retrouvez votre profil, vos contributions et vos propositions.'}</p></div>
    ${forgot ? `<form id="fForgot" class="panel" style="padding:24px;margin-top:20px;display:flex;flex-direction:column;gap:14px;border-radius:20px">
        <label class="field">Adresse e-mail<input id="fgMail" type="email" required autocomplete="email" maxlength="120"></label>
        <button class="btn primary" type="submit">Recevoir le lien</button>
        <button class="link" type="button" data-act="logintab" data-v="login" style="background:none;border:none;cursor:pointer;align-self:flex-start">← Revenir à la connexion</button>
      </form>`
    : `<form id="fLogin" class="panel" style="padding:24px;margin-top:20px;display:flex;flex-direction:column;gap:14px;border-radius:20px">
        <label class="field">Adresse e-mail<input id="lgMail" type="email" required autocomplete="email" maxlength="120"></label>
        <label class="field">Mot de passe<input id="lgPwd" type="password" required autocomplete="current-password" maxlength="128"></label>
        <button class="btn primary" type="submit">Se connecter</button>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><button class="link" type="button" data-act="logintab" data-v="forgot" style="background:none;border:none;cursor:pointer">Mot de passe oublié ?</button><a class="link" href="#inscription">Créer un compte</a></div>
      </form>`}
    <div id="authOk" hidden class="notice" style="margin-top:16px"></div>
  </div>`;
}
function vReset(token){
  return `<div class="wrap auth">
    <div class="page-head"><p class="eyebrow">Espace membre</p><h1>Nouveau mot de passe</h1><p class="lead muted">Choisissez un nouveau mot de passe pour votre compte.</p></div>
    <form id="fReset" data-token="${esc(token)}" class="panel" style="padding:24px;margin-top:20px;display:flex;flex-direction:column;gap:14px;border-radius:20px">
      ${pwdFields('Nouveau mot de passe')}
      <button class="btn primary" type="submit">Enregistrer</button>
    </form>
  </div>`;
}
/* ---------- Documents des projets ---------- */
const docIco = m => m === 'application/pdf' ? 'PDF' : m.startsWith('image/') ? 'Image' : /word|opendocument\.text/.test(m) ? 'Texte' : /sheet/.test(m) ? 'Tableur' : /presentation/.test(m) ? 'Diapos' : 'Fichier';
const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1).replace('.', ',') + ' Mo' : Math.max(1, Math.round(n / 1024)) + ' Ko';
function docList(docs, canDel){
  if(!docs || !docs.length) return '';
  return `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px">${docs.map(d => `<li class="panel" style="padding:12px 14px;display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap"><span style="display:flex;gap:12px;align-items:center;min-width:0"><span class="fmt">${docIco(d.mime)}</span><span style="min-width:0"><a href="/api/documents/${esc(d.id)}" target="_blank" rel="noopener" style="font-weight:600;overflow-wrap:anywhere">${esc(d.titre || d.nom)}</a><span class="tiny muted" style="display:block">${esc(d.nom)} · ${kb(d.taille)} · ajouté ${esc(when(d.at))}</span></span></span>${canDel ? `<button class="del" data-act="docdel" data-v="${esc(d.id)}">Retirer</button>` : ''}</li>`).join('')}</ul>`;
}
const DOC_ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.pptx,.odt,.ods';
function docUploadForm(pid, label){
  return `<form data-form="docs" data-pid="${esc(pid)}" style="display:flex;flex-direction:column;gap:10px;margin-top:12px">
    <label class="field">${label || 'Ajouter des documents'} <span class="hint">PDF, images, Word, Excel, PowerPoint · 5 Mo maximum par fichier</span><input type="file" name="files" multiple accept="${DOC_ACCEPT}" required></label>
    <button class="btn ghost" type="submit" style="align-self:flex-start">Envoyer les documents</button></form>`;
}
async function uploadDocs(pid, files){
  let ok = 0;
  for(const f of files){
    if(f.size > 5 * 1048576){ toast(`« ${f.name} » dépasse 5 Mo : réduisez-le ou découpez-le.`); continue; }
    await api('POST', `/api/projets/${encodeURIComponent(pid)}/documents?nom=${encodeURIComponent(f.name)}&titre=${encodeURIComponent(f.name.replace(/\.[^.]+$/, ''))}`, f, true);
    ok++;
  }
  return ok;
}

const docsBoxHTML = p => (p.docs || []).length ? docList(p.docs, ST.admin || (ST.uid && p.porteurUid === ST.uid)) : '<p class="small muted">Aucun document pour l\'instant.</p>';
/* ---------- Votes de la communauté ---------- */
const scLive = () => SCRUTINS.filter(s => s.etat === 'ouvert');
const choisi = pid => SCRUTINS.find(s => s.gagnant === pid);
const dtCourt = iso => new Date(iso).toLocaleString('fr-FR', {timeZone:TZ, day:'numeric', month:'long', hour:'2-digit', minute:'2-digit'}).replace(':', ' h ');
function scrutinCard(sc, admin){
  const total = sc.resultats ? Object.values(sc.resultats).reduce((a,b) => a + b, 0) : 0;
  const ETAT = {ouvert:['Vote ouvert','ok'], a_venir:['Bientôt ouvert','yellow'], clos:['Vote clos','']}[sc.etat];
  const canVote = sc.etat === 'ouvert';
  return `<article class="panel" style="padding:24px;border-radius:20px;${sc.etat === 'ouvert' ? 'border:2px solid var(--yellow)' : ''}">
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-start"><div style="min-width:0"><p class="eyebrow">Vote de la communauté</p><h2 style="font-size:26px;margin-top:6px">${esc(sc.titre)}</h2></div><span class="chip ${ETAT[1]}" style="font-weight:600">${ETAT[0]}</span></div>
    ${sc.desc ? `<p class="muted" style="margin-top:8px;max-width:70ch;white-space:pre-line">${esc(sc.desc)}</p>` : ''}
    <p class="small muted" style="margin-top:8px">${sc.etat === 'a_venir' ? `Ouverture le ${esc(dtCourt(sc.ouverture))} · ` : ''}${sc.etat === 'clos' ? `Clos le ${esc(dtCourt(sc.cloture))}` : `Clôture le ${esc(dtCourt(sc.cloture))}`} · ${sc.participants} votant${sc.participants > 1 ? 's' : ''}${sc.anciens ? ' · réservé aux membres inscrits avant l\'ouverture' : ''}</p>
    ${sc.gagnant ? `<div class="notice" style="margin-top:14px">Projet retenu par la communauté : <strong>${esc((PROJECTS.find(p => p.id === sc.gagnant) || {}).titre || 'projet retiré')}</strong>. Il sera soutenu en priorité.</div>` : ''}
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:12px;margin-top:16px">${sc.projets.map(pid => { const p = PROJECTS.find(x => x.id === pid); if(!p) return ''; const n = sc.resultats ? sc.resultats[pid] || 0 : null, mine = sc.monVote === pid, pc = total ? Math.round(n / total * 100) : 0;
      return `<div class="panel" style="padding:16px;display:flex;flex-direction:column;gap:8px;${mine ? 'border:2px solid var(--blue)' : ''}${sc.gagnant === pid ? ';background:var(--yellow-soft)' : ''}">
        <p class="eyebrow">${esc(p.cat)} · ${esc(lieu(p))}</p><a href="#projet-${esc(p.id)}" style="font-weight:700;font-size:17px">${esc(p.titre)}</a><p class="small muted">${esc(p.resume || '')}</p>
        ${n != null ? `<div style="margin-top:auto"><div style="display:flex;justify-content:space-between" class="small"><span>${n} voix</span><span class="num">${pc} %</span></div><div style="margin-top:4px">${bar(pc, 'blue')}</div></div>` : ''}
        ${canVote ? (mine ? '<p class="small" style="margin-top:auto;font-weight:700;color:var(--blue)">✓ Votre choix</p>' : `<button class="btn ${sc.monVote ? 'ghost' : 'primary'}" style="margin-top:auto" data-act="scvote" data-k="${esc(sc.id)}" data-v="${esc(pid)}">${sc.monVote ? 'Choisir plutôt ce projet' : 'Voter pour ce projet'}</button>`) : ''}
        ${admin && sc.etat === 'clos' ? (sc.gagnant === pid ? '<button class="btn ghost" data-act="scwin" data-k="' + esc(sc.id) + '" data-v="">Annuler la désignation</button>' : `<button class="btn ghost" data-act="scwin" data-k="${esc(sc.id)}" data-v="${esc(pid)}">Désigner comme projet retenu</button>`) : ''}
      </div>`; }).join('')}</div>
    ${canVote && !admin ? `<p class="tiny muted" style="margin-top:12px">${ST.uid ? (S.me ? 'Une voix par membre. Vous pouvez changer votre choix jusqu\'à la clôture. Les résultats sont publiés à la clôture.' : '<a href="#inscription">Créez votre profil de membre</a> pour voter.') : '<a href="#connexion">Connectez-vous</a> pour voter : le vote est réservé aux membres inscrits.'}</p>` : ''}
    ${admin ? `<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;border-top:1px solid var(--line);padding-top:12px">${sc.etat !== 'clos' ? `<button class="btn ghost" data-act="scclose" data-v="${esc(sc.id)}">Clôturer maintenant</button>` : ''}<button class="del" data-act="scdel" data-v="${esc(sc.id)}">Supprimer ce vote</button>${sc.etat !== 'clos' ? '<span class="tiny muted">Résultats visibles par les administrateurs seulement jusqu\'à la clôture.</span>' : ''}</div>` : ''}
  </article>`;
}
function votesSection(){
  const recent = SCRUTINS.filter(s => s.etat !== 'clos' || s.gagnant || Date.now() - Date.parse(s.cloture) < 60 * 864e5);
  return recent.length ? `<section id="vote" style="margin-top:28px;display:flex;flex-direction:column;gap:16px">${recent.map(s => scrutinCard(s)).join('')}</section>` : '';
}
function adVotes(){
  const pick = PROJECTS.map(p => `<label class="opt"><input type="checkbox" name="scp" value="${esc(p.id)}"> ${esc(p.titre)}${p.exemple ? ' <span class="tiny muted">(exemple)</span>' : ''}</label>`).join('');
  const d = new Date(Date.now() + 14 * 864e5), pad = n => String(n).padStart(2, '0');
  return `<details data-k="sc-form" style="margin-bottom:22px"><summary class="btn primary" style="display:inline-flex;cursor:pointer">Ouvrir un nouveau vote</summary>
    <form data-form="scrutin" class="panel" style="padding:22px;margin-top:12px;display:flex;flex-direction:column;gap:14px">
      <label class="field">Titre<input id="scTitre" required maxlength="140" placeholder="ex. Quel projet la communauté soutient-elle au 1er trimestre 2027 ?"></label>
      <label class="field">Présentation <span class="hint">facultatif</span><textarea id="scDesc" rows="2" maxlength="2000" placeholder="Ce qui sera donné au projet retenu, critères…"></textarea></label>
      <fieldset style="border:none;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Projets soumis au vote (2 à 12)</legend><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px">${pick}</div></fieldset>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">
        <label class="field">Ouverture <span class="hint">vide = tout de suite</span><input id="scOuv" type="datetime-local"></label>
        <label class="field">Clôture<input id="scClo" type="datetime-local" required value="${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T20:00"></label>
      </div>
      <label class="small" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" id="scAnc" checked style="margin-top:4px"> <span>Réserver le vote aux membres inscrits avant l'ouverture<span class="muted" style="display:block">Évite les comptes créés exprès pour peser sur le résultat. Dans tous les cas, il faut un profil de membre, et une seule voix par compte.</span></span></label>
      <button class="btn primary" type="submit" style="align-self:flex-start">Ouvrir le vote</button>
    </form></details>
    ${SCRUTINS.length ? `<div style="display:flex;flex-direction:column;gap:16px">${SCRUTINS.map(s => scrutinCard(s, true)).join('')}</div>` : adEmpty('Aucun vote pour l\'instant.', 'Ouvrez un vote sur une sélection de projets : les membres inscrits choisissent le prochain projet soutenu par la communauté. Il apparaît en haut de la page Projets et sur l\'accueil.')}`;
}

/* ---------- Accompagnement : rôles, rendez-vous de suivi, espace personnel ---------- */
const PTYPE_CHIP = {porteur:['Porteur de projet','yellow'], accompagnateur:['Accompagnateur','green'], les_deux:['Porteur et accompagnateur','blue']};
const ptypeChip = t => PTYPE_CHIP[t] ? `<span class="chip ${PTYPE_CHIP[t][1]}" style="font-size:12px;font-weight:600">${PTYPE_CHIP[t][0]}</span>` : '';
const ETATS = {a_jour:['À jour','ok'], a_faire:['Rendez-vous à planifier','yellow'], en_retard:['En retard','red'], a_venir:['Pas encore commencé',''], libre:['Sans rythme fixé',''], suspendu:['Suspendu','yellow'], termine:['Terminé','']};
const SV_STATUT = {prevu:['Prévu','blue'], tenu:['Tenu','ok'], manque:['Manqué','red'], annule:['Annulé','']};
const SV_FORMATS = ['Visio','Téléphone','En personne'];
const dtFmt = iso => iso ? new Date(iso).toLocaleString('fr-FR', {timeZone:TZ, weekday:'short', day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'}).replace(':', ' h ') : '—';
const dFmt = d => d ? new Date(String(d).length === 10 ? d + 'T12:00:00Z' : d).toLocaleDateString('fr-FR', {timeZone:TZ, day:'numeric', month:'long', year:'numeric'}) : '—';
const roleLabel = r => (ROLES[r] || {l:r}).l;
function etatChip(r){
  const e = r.suivi.etat, d = ETATS[e] || [e,''];
  const l = r.role === 'donateur' && e === 'a_faire' ? 'Don à faire' : d[0];
  return `<span class="chip ${d[1]}" style="font-weight:600">${l}</span>`;
}
function engagementTxt(r){
  const F = FREQUENCES[r.frequence] || {};
  if(r.role === 'donateur') return F.j ? `${r.montant ? fcfa(r.montant) : 'Un don'} ${F.d}` : (r.montant ? fcfa(r.montant) : 'Montant libre');
  return F.l || '—';
}
function bilanTxt(r){
  const s = r.suivi;
  if(r.role === 'donateur') return `${s.realises} don${s.realises > 1 ? 's' : ''} payé${s.realises > 1 ? 's' : ''} · ${fcfa(r.totalDons)}${s.attendus != null ? ` · ${s.attendus} attendu${s.attendus > 1 ? 's' : ''}` : ''}`;
  return `${s.realises} rendez-vous tenu${s.realises > 1 ? 's' : ''}${s.attendus ? ` sur ${s.attendus} attendu${s.attendus > 1 ? 's' : ''}` : ''}${s.taux != null ? ` (${s.taux} %)` : ''}`;
}
const contactTxt = (email, tel) => [email ? `<span style="user-select:all">${esc(email)}</span>` : '', tel ? esc(tel) : ''].filter(Boolean).join(' · ');
function suiviItem(s, r, admin){
  const st = SV_STATUT[s.statut] || [s.statut,''], mine = s.par === ST.uid, party = r.uid === ST.uid || r.benef === ST.uid;
  const canEdit = r.statut === 'actif' || admin;
  return `<li style="border-top:1px solid var(--line);padding:10px 0;display:flex;flex-direction:column;gap:6px">
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between"><span><strong>${esc(dtFmt(s.start))}</strong> <span class="small muted">· ${esc(s.format)} · ${s.duree} min${s.objet ? ' · ' + esc(s.objet) : ''}</span></span>
      <span style="display:flex;gap:6px;align-items:center"><span class="chip ${st[1]}" style="font-size:12px;font-weight:600">${st[0]}</span>${s.statut === 'tenu' && s.confirme ? '<span class="chip ok" style="font-size:12px">Confirmé par les deux</span>' : ''}</span></div>
    ${s.lien && s.statut === 'prevu' ? `<a class="small" href="${esc(s.lien)}" target="_blank" rel="noopener noreferrer">Lien de la réunion</a>` : ''}
    ${s.cr ? `<p class="small" style="white-space:pre-line;background:var(--surface-2);border-radius:10px;padding:10px"><span class="tiny muted" style="display:block">Compte rendu${s.majPar ? ' de ' + esc(authorName(s.majPar)) : ''}</span>${esc(s.cr)}</p>` : ''}
    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">
      ${s.statut === 'tenu' && !s.confirme && party && s.majPar !== ST.uid ? `<button class="btn ghost" data-act="svconfirm" data-v="${esc(s.id)}">Confirmer qu'il a eu lieu</button>` : ''}
      ${s.statut === 'tenu' && !s.confirme && s.majPar === ST.uid ? '<span class="tiny muted">En attente de confirmation par l\'autre participant</span>' : ''}
      ${(mine || admin) ? `<button class="del" data-act="svdel" data-v="${esc(s.id)}">Supprimer</button>` : ''}
    </div>
    ${canEdit ? `<details data-k="cr-${esc(s.id)}"><summary class="small" style="cursor:pointer;font-weight:600;color:var(--blue)">${s.statut === 'prevu' ? 'Indiquer le résultat et le compte rendu' : 'Modifier le compte rendu'}</summary>
      <form data-form="cr" data-id="${esc(s.id)}" style="display:flex;flex-direction:column;gap:10px;margin-top:10px">
        <label class="field">Le rendez-vous<select id="crst-${esc(s.id)}">${[['tenu','a eu lieu'],['manque',"n'a pas eu lieu"],['annule','a été annulé'],['prevu','reste prévu']].map(([k,l]) => `<option value="${k}" ${s.statut === k || (s.statut === 'prevu' && k === 'tenu') ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label class="field">Compte rendu <span class="hint">points abordés, décisions, prochaines étapes</span><textarea id="crtx-${esc(s.id)}" rows="3" maxlength="3000">${esc(s.cr)}</textarea></label>
        <button class="btn primary" type="submit" style="align-self:flex-start">Enregistrer</button>
      </form></details>` : ''}
  </li>`;
}
function suiviForm(r){
  const k = esc(r.id);
  return `<details data-k="plan-${k}"><summary class="btn ghost" style="display:inline-flex;cursor:pointer">Planifier un rendez-vous</summary>
    <form data-form="suivi" data-role="${k}" class="panel" style="padding:16px;margin-top:10px;display:flex;flex-direction:column;gap:12px;background:var(--surface-2)">
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px">
        <label class="field">Date et heure <span class="hint">heure de votre appareil</span><input id="svs-${k}" type="datetime-local" required></label>
        <label class="field">Durée<select id="svd-${k}">${[30,45,60,90,120].map(n => `<option value="${n}" ${n === 60 ? 'selected' : ''}>${n} min</option>`).join('')}</select></label>
        <label class="field">Format<select id="svf-${k}">${SV_FORMATS.map(f => `<option>${f}</option>`).join('')}</select></label>
      </div>
      <label class="field">Objet<input id="svo-${k}" maxlength="200" placeholder="ex. Point mensuel, préparation des examens"></label>
      <label class="field">Lien de la réunion <span class="hint">facultatif · Zoom, Meet, Teams, WhatsApp…</span><input id="svl-${k}" type="url" maxlength="500" placeholder="https://"></label>
      <label class="field">Compte rendu <span class="hint">seulement si l'échange a déjà eu lieu : il sera compté comme tenu</span><textarea id="svc-${k}" rows="2" maxlength="3000"></textarea></label>
      <button class="btn primary" type="submit" style="align-self:flex-start">Enregistrer le rendez-vous</button>
      <p class="tiny muted">L'autre participant est prévenu par e-mail et voit le rendez-vous dans son espace.</p>
    </form></details>`;
}
function roleCard(r, admin){
  const iAmBenef = r.benef === ST.uid && !admin, s = r.suivi;
  const rows = [];
  if(admin){ rows.push(['Membre', `${esc(r.nom)}${contactTxt(r.email, r.tel) ? ' · ' + contactTxt(r.email, r.tel) : ''}`]); if(r.benef) rows.push(['Accompagne', `${esc(r.benefNom)}${contactTxt(r.benefEmail, r.benefTel) ? ' · ' + contactTxt(r.benefEmail, r.benefTel) : ''}`]); }
  else if(iAmBenef) rows.push([esc(roleLabel(r.role)), `<strong>${esc(r.nom)}</strong>${contactTxt(r.email, r.tel) ? ' · ' + contactTxt(r.email, r.tel) : ''}`]);
  else if(r.benef) rows.push(['Personne accompagnée', `<strong>${esc(r.benefNom)}</strong>${contactTxt(r.benefEmail, r.benefTel) ? ' · ' + contactTxt(r.benefEmail, r.benefTel) : ''}`]);
  if(r.mission) rows.push(['Mission', esc(r.mission)]);
  rows.push(['Engagement', `${esc(engagementTxt(r))} · depuis le ${esc(dFmt(r.debut))}${r.fin ? ` jusqu'au ${esc(dFmt(r.fin))}` : ''}`]);
  rows.push(['Bilan', esc(bilanTxt(r))]);
  if(s.dernier) rows.push([r.role === 'donateur' ? 'Dernier don' : 'Dernier rendez-vous', esc(dFmt(s.dernier))]);
  if(s.prochain) rows.push(['Prochain rendez-vous', `<strong>${esc(dtFmt(s.prochain))}</strong>`]);
  if(s.echeance && ['a_jour','a_faire','en_retard','a_venir'].includes(s.etat)) rows.push([r.role === 'donateur' ? 'Prochain don attendu' : 'Prochaine échéance', esc(dFmt(s.echeance))]);
  const svs = [...r.suivis].sort((a,b) => String(b.start).localeCompare(String(a.start)));
  const title = iAmBenef ? `${esc(roleLabel(r.role))} : ${esc(r.nom)}` : esc(roleLabel(r.role));
  return `<article class="panel" style="padding:20px;display:flex;flex-direction:column;gap:12px;${s.etat === 'en_retard' ? 'border:2px solid #E5A29F' : ''}">
    <div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-start"><div style="min-width:0"><p class="eyebrow">${iAmBenef ? 'Je suis accompagné' : admin ? esc(roleLabel(r.role)) : "J'accompagne"}</p><h3 style="font-size:20px;margin-top:4px">${admin ? `${esc(r.nom)} · ` : ''}${admin ? '' : title + ' · '}<a href="#projet-${esc(r.projet)}">${esc(r.projetTitre)}</a></h3></div>${etatChip(r)}</div>
    <dl class="kv">${rows.map(([k,v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${r.role === 'donateur' ? `<div>${r.dons.length ? `<ul style="list-style:none;margin:0;padding:0;font-size:14px">${r.dons.slice(-6).reverse().map(d => `<li style="border-top:1px solid var(--line);padding:6px 0">${esc(dFmt(d.at))} · <strong class="num">${fcfa(d.montant)}</strong></li>`).join('')}</ul>` : '<p class="small muted">Aucun don payé depuis le début de l\'engagement. Les dons en mode démonstration ne sont pas comptés.</p>'}
      ${!admin && r.statut === 'actif' ? `<a class="btn primary" style="margin-top:10px" href="#projet-${esc(r.projet)}">Faire un don</a>` : ''}</div>`
    : `<div><p style="font-weight:700">Rendez-vous de suivi (${svs.length})</p>${svs.length ? `<ul style="list-style:none;margin:6px 0 0;padding:0">${svs.map(x => suiviItem(x, r, admin)).join('')}</ul>` : '<p class="small muted" style="margin-top:4px">Aucun rendez-vous pour l\'instant.</p>'}
      ${r.statut === 'actif' ? `<div style="margin-top:10px">${suiviForm(r)}</div>` : ''}</div>`}
    ${admin ? `<div style="display:flex;flex-wrap:wrap;gap:8px;border-top:1px solid var(--line);padding-top:12px">${r.statut !== 'actif' ? `<button class="btn ghost" data-act="rolest" data-k="${esc(r.id)}" data-v="actif">Réactiver</button>` : `<button class="btn ghost" data-act="rolest" data-k="${esc(r.id)}" data-v="suspendu">Suspendre</button><button class="btn ghost" data-act="rolest" data-k="${esc(r.id)}" data-v="termine">Marquer comme terminé</button>`}<button class="del" data-act="roledel" data-v="${esc(r.id)}">Retirer ce rôle</button></div>` : ''}
  </article>`;
}
function vCompte(){
  if(!ST.uid) return vConnexion();
  const E = S.espace, me = S.me, now = Date.now(), DAY = 864e5;
  const tab = S.etab || 'accueil';
  const roles = E ? [...E.roles].sort((a,b) => (a.statut === 'actif' ? 0 : 1) - (b.statut === 'actif' ? 0 : 1)) : [];
  const actifs = roles.filter(r => r.statut === 'actif');
  // Agenda unique : rendez-vous de suivi et événements
  const agenda = E ? [
    ...roles.flatMap(r => r.suivis.filter(s => s.statut === 'prevu' || s.statut === 'tenu').map(s => ({ kind:'rdv', start:s.start, fin:Date.parse(s.start) + s.duree * 60000, titre:s.objet || 'Rendez-vous de suivi', sub:`${s.format} · avec ${r.uid === ST.uid ? (r.benefNom || 'l\'équipe du projet') : r.nom} · ${r.projetTitre}`, lien:s.statut === 'prevu' ? s.lien : '', statut:s.statut }))),
    ...E.events.map(e => ({ kind:'event', start:e.start, fin:Date.parse(e.start) + e.duree * 60000, titre:e.titre, sub:`Événement en ligne${e.rejoint ? ' · vous y étiez connecté' : e.inscrit ? ' · inscrit' : ''}`, href:'#evenement-' + e.id }))
  ] : [];
  const futur = agenda.filter(a => a.fin >= now).sort((a,b) => a.start.localeCompare(b.start)), passe = agenda.filter(a => a.fin < now).sort((a,b) => b.start.localeCompare(a.start));
  const paid = E ? E.dons.filter(d => d.statut === 'paye') : [], totalPaid = paid.reduce((t,d) => t + d.montant, 0);
  // Ce qui demande une action
  const todo = [];
  if(!me) todo.push({ ico:'users', t:'Créez votre profil de membre', d:'Il permet de proposer votre aide, de porter un projet et de voter.', btn:`<a class="btn primary" href="#inscription">Créer mon profil</a>` });
  else if(!me.type) todo.push({ ico:'users', t:'Précisez votre type de profil', d:'Porteur de projet, accompagnateur, ou les deux.', btn:`<a class="btn ghost" href="#inscription">Compléter</a>` });
  roles.forEach(r => {
    const avec = r.uid === ST.uid ? (r.benefNom ? ' avec ' + r.benefNom : '') : ' avec ' + r.nom;
    if(r.suivi.etat === 'en_retard') todo.push({ ico:'cal', urgent:true, t:`${r.role === 'donateur' ? 'Don régulier en retard' : 'Rendez-vous de suivi en retard'} · ${r.projetTitre}`, d: r.role === 'donateur' ? `Votre engagement : ${engagementTxt(r)}.` : `Planifiez un rendez-vous${avec} pour respecter le rythme prévu (${engagementTxt(r).toLowerCase()}).`, btn:`<button class="btn primary" data-act="etab" data-v="accomp">Planifier</button>` });
    else if(r.suivi.etat === 'a_faire') todo.push({ ico:'cal', t:`Échéance proche · ${r.projetTitre}`, d:`Prochaine échéance le ${dFmt(r.suivi.echeance)}${avec}.`, btn:`<button class="btn ghost" data-act="etab" data-v="accomp">Planifier</button>` });
    r.suivis.forEach(s => {
      const party = r.uid === ST.uid || r.benef === ST.uid;
      if(party && s.statut === 'tenu' && !s.confirme && s.majPar && s.majPar !== ST.uid) todo.push({ ico:'check', t:`Confirmez le rendez-vous du ${dFmt(s.start)}`, d:`${s.objet || 'Rendez-vous de suivi'} · ${r.projetTitre}`, btn:`<button class="btn primary" data-act="svconfirm" data-v="${esc(s.id)}">Confirmer</button>` });
      if(party && s.statut === 'prevu' && Date.parse(s.start) + s.duree * 60000 < now) todo.push({ ico:'check', t:`Le rendez-vous du ${dFmt(s.start)} a-t-il eu lieu ?`, d:'Indiquez-le et ajoutez un court compte rendu.', btn:`<button class="btn ghost" data-act="etab" data-v="accomp">Répondre</button>` });
    });
  });
  (S.mySubs || []).forEach(s => { const rep = (s.reponses || []).concat(s.docs || []).map(x => x.at).sort().pop();
    if(s.statut === 'complements' && !(rep && (!s.decision || rep > s.decision))) todo.push({ ico:'book', urgent:true, t:`L'équipe attend des compléments · ${s.titre}`, d:s.note || '', btn:`<button class="btn primary" data-act="etab" data-v="projets">Répondre</button>` }); });
  scLive().filter(sc => !sc.monVote && me).forEach(sc => todo.push({ ico:'heart', t:`Vote ouvert : ${sc.titre}`, d:`Clôture le ${dtCourt(sc.cloture)}.`, btn:`<a class="btn primary" href="#projets" data-act="vote">Voter</a>` }));
  futur.filter(a => a.kind === 'event' && Date.parse(a.start) - now < 2 * DAY).forEach(a => todo.push({ ico:'video', t:`${a.titre}`, d:`Commence ${dtFmt(a.start)}.`, btn:`<a class="btn ghost" href="${a.href}">Voir</a>` }));
  todo.sort((a,b) => (b.urgent ? 1 : 0) - (a.urgent ? 1 : 0));

  const prenom = me ? me.nom.split(' ')[0] : '';
  const tabs = [['accueil','Vue d\'ensemble', todo.length],['accomp','Mes accompagnements', 0],['agenda','Agenda', futur.length],['suivis','Abonnements', 0],['dons','Mes dons', 0],['projets','Mes projets', 0],['parametres','Paramètres', 0]];
  const head = `<header class="panel esp-head">
      <div style="display:flex;gap:16px;align-items:center;min-width:0">${avatar(me ? me.nom : ST.email, 0, me && me.photo, 'lg esp-av')}
        <div style="min-width:0"><h1 style="font-size:clamp(26px,3.4vw,36px)">${me ? 'Bonjour ' + esc(prenom) : 'Mon espace'}</h1>
          <div class="chips" style="margin-top:8px;align-items:center">${me && me.type ? ptypeChip(me.type) : ''}${modStatus('membre:' + ST.uid) === 'verifie' ? '<span class="chip ok" style="font-size:12px;font-weight:600">Profil vérifié</span>' : ''}${ST.admin ? '<span class="chip" style="font-size:12px;font-weight:600">Administrateur</span>' : ''}<span class="small muted" style="overflow-wrap:anywhere">${esc(ST.email)}</span></div></div></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost" href="#inscription">${me ? 'Modifier mon profil' : 'Créer mon profil'}</a>${ST.admin ? '<a class="btn ghost" href="#admin">Administration</a>' : ''}<button class="btn ghost" data-act="logout">Se déconnecter</button></div>
    </header>
    <nav class="esp-tabs" aria-label="Rubriques de mon espace" id="espTabs">${tabs.map(([k,l,n]) => `<button class="tab" data-act="etab" data-v="${k}" aria-pressed="${tab === k}">${l}${n ? ` <span class="badge-n">${n}</span>` : ''}</button>`).join('')}</nav>`;
  if(!E) return `<div class="wrap esp">${head}<p class="muted" style="margin-top:28px">Chargement de votre espace…</p></div>`;

  const dateBlock = iso => { const d = new Date(iso); return `<div class="dblock"><b>${d.toLocaleDateString('fr-FR', {timeZone:TZ, day:'numeric'})}</b><span>${d.toLocaleDateString('fr-FR', {timeZone:TZ, month:'short'}).replace('.', '')}</span></div>`; };
  const agItem = a => `<li class="agitem">${dateBlock(a.start)}<div style="min-width:0;flex:1"><p class="tiny muted">${esc(new Date(a.start).toLocaleString('fr-FR', {timeZone:TZ, weekday:'long', hour:'2-digit', minute:'2-digit'}).replace(':', ' h '))} · ${a.kind === 'rdv' ? 'Rendez-vous de suivi' : 'Événement'}</p>
      <p style="font-weight:700;margin-top:2px">${a.href ? `<a href="${a.href}">${esc(a.titre)}</a>` : esc(a.titre)}</p><p class="small muted">${esc(a.sub)}</p></div>
      ${a.lien ? `<a class="btn ghost" href="${esc(a.lien)}" target="_blank" rel="noopener noreferrer">Rejoindre</a>` : a.statut === 'tenu' ? '<span class="chip ok" style="font-size:12px">Tenu</span>' : ''}</li>`;
  const empty = (t, d, cta) => `<div class="empty" style="margin-top:14px"><strong>${t}</strong><p class="muted" style="margin-top:6px">${d}</p>${cta || ''}</div>`;
  let body = '';
  if(tab === 'accueil'){
    const stat = (v, l, k) => `<button class="panel stat" data-act="etab" data-v="${k}"><b class="num">${v}</b><span>${l}</span></button>`;
    body = `<div class="esp-grid">
      <section class="panel" style="padding:22px"><h2 class="esp-h">À faire maintenant</h2>
        ${todo.length ? `<ul class="todo">${todo.slice(0, 8).map(x => `<li class="${x.urgent ? 'urgent' : ''}"><span class="todo-ico">${ico(x.ico, 20, 2)}</span><div style="min-width:0;flex:1"><p style="font-weight:700">${esc(x.t)}</p>${x.d ? `<p class="small muted">${esc(x.d)}</p>` : ''}</div>${x.btn}</li>`).join('')}</ul>${todo.length > 8 ? `<p class="small muted" style="margin-top:8px">et ${todo.length - 8} autre${todo.length - 8 > 1 ? 's' : ''}…</p>` : ''}`
          : `<div class="allgood">${ico('check', 22, 2.4)}<div><p style="font-weight:700">Tout est à jour.</p><p class="small muted">Aucune action ne vous attend pour l'instant.</p></div></div>`}
      </section>
      <section class="panel" style="padding:22px"><h2 class="esp-h">Prochainement</h2>
        ${futur.length ? `<ul class="agenda">${futur.slice(0, 4).map(agItem).join('')}</ul>${futur.length > 4 ? `<button class="link" data-act="etab" data-v="agenda" style="background:none;border:none;cursor:pointer;padding:0;margin-top:8px">Tout l'agenda →</button>` : ''}`
          : `<p class="small muted" style="margin-top:10px">Rien de prévu. <a href="#evenements">Découvrir les événements</a></p>`}
      </section>
    </div>
    <div class="esp-stats">${stat(actifs.length, `rôle${actifs.length > 1 ? 's' : ''} actif${actifs.length > 1 ? 's' : ''}`, 'accomp')}${stat(roles.reduce((n, r) => n + r.suivi.realises, 0) - roles.filter(r => r.role === 'donateur').reduce((n, r) => n + r.suivi.realises, 0), 'rendez-vous tenus', 'accomp')}${stat(E.events.length, 'événements suivis', 'agenda')}${stat(fcfa(totalPaid), 'donnés', 'dons')}</div>
    ${roles.length ? `<section style="margin-top:28px"><h2 class="esp-h">Mes accompagnements en bref</h2><div class="panel" style="margin-top:12px;overflow:hidden">${roles.map((r, i) => `<button class="rolerow" data-act="etab" data-v="accomp" style="${i ? 'border-top:1px solid var(--line)' : ''}"><span style="min-width:0;flex:1"><strong>${esc(r.benef === ST.uid ? roleLabel(r.role) + ' : ' + r.nom : roleLabel(r.role))}</strong> <span class="muted">· ${esc(r.projetTitre)}</span><span class="small muted" style="display:block">${esc(r.uid === ST.uid && r.benefNom ? 'Avec ' + r.benefNom + ' · ' : '')}${esc(bilanTxt(r))}</span></span>${etatChip(r)}</button>`).join('')}</div></section>` : ''}`;
  }
  if(tab === 'accomp'){
    const accomp = roles.filter(r => r.uid === ST.uid), recus = roles.filter(r => r.benef === ST.uid);
    body = `<p class="muted" style="max-width:72ch">Retrouvez ici vos rôles sur les projets, les coordonnées de la personne avec qui vous êtes en relation, et vos rendez-vous de suivi. Après chaque rendez-vous, indiquez s'il a eu lieu : l'autre personne le confirme, et votre suivi se met à jour.</p>
      ${accomp.length ? `<h2 class="esp-h" style="margin-top:22px">J'accompagne</h2><div style="display:flex;flex-direction:column;gap:14px;margin-top:12px">${accomp.map(r => roleCard(r)).join('')}</div>` : ''}
      ${recus.length ? `<h2 class="esp-h" style="margin-top:26px">Je suis accompagné</h2><div style="display:flex;flex-direction:column;gap:14px;margin-top:12px">${recus.map(r => roleCard(r)).join('')}</div>` : ''}
      ${!roles.length ? empty('Aucun accompagnement pour l\'instant.', me && me.type === 'porteur' ? "Quand l'équipe vous mettra en relation avec un mentor ou une personne ressource, vous le retrouverez ici avec vos rendez-vous." : "Proposez votre aide depuis la fiche d'un projet. Une fois votre proposition acceptée, l'équipe vous attribue un rôle (mentor, personne ressource, donateur régulier) que vous suivez ici.", '<a class="btn primary" style="margin-top:14px" href="#projets">Voir les projets</a>') : ''}`;
  }
  if(tab === 'agenda'){
    const wk = futur.filter(a => Date.parse(a.start) < now + 7 * DAY), later = futur.filter(a => Date.parse(a.start) >= now + 7 * DAY);
    const grp = (t, l) => l.length ? `<h2 class="esp-h" style="margin-top:22px">${t}</h2><ul class="agenda panel" style="margin-top:10px;padding:6px 18px">${l.map(agItem).join('')}</ul>` : '';
    body = (futur.length ? grp('Dans les 7 prochains jours', wk) + grp('Plus tard', later) : empty('Aucun rendez-vous ni événement à venir.', 'Inscrivez-vous à un événement, ou planifiez un rendez-vous depuis vos accompagnements.', '<a class="btn primary" style="margin-top:14px" href="#evenements">Voir les événements</a>'))
      + (passe.length ? `<details data-k="agenda-passe" style="margin-top:26px"><summary class="esp-h" style="cursor:pointer">Passés (${passe.length})</summary><ul class="agenda panel" style="margin-top:10px;padding:6px 18px">${passe.slice(0, 30).map(agItem).join('')}</ul></details>` : '');
  }
  if(tab === 'dons'){
    const DSTAT = {paye:['Payé','ok'], en_attente:['En attente','yellow'], echec:['Échec','red'], demo:['Démo (non payé)','']};
    const par = {}; paid.forEach(d => { par[d.titre] = (par[d.titre] || 0) + d.montant; });
    const top = Object.entries(par).sort((a,b) => b[1] - a[1]), mx = top.length ? top[0][1] : 1;
    body = E.dons.length ? `<div class="esp-grid">
        <section class="panel" style="padding:22px"><p class="eyebrow">Total donné</p><p class="num" style="font-family:var(--f-display);font-size:40px;font-weight:700;margin-top:6px">${fcfa(totalPaid)}</p><p class="muted">${paid.length} don${paid.length > 1 ? 's' : ''} payé${paid.length > 1 ? 's' : ''}${E.dons.length > paid.length ? ` · ${E.dons.length - paid.length} non abouti${E.dons.length - paid.length > 1 ? 's' : ''} ou en démo` : ''}</p>
          ${top.length ? `<div style="display:flex;flex-direction:column;gap:10px;margin-top:16px">${top.map(([t, v]) => `<div><div class="small" style="display:flex;justify-content:space-between;gap:10px"><span>${esc(t)}</span><span class="num">${fcfa(v)}</span></div><div style="margin-top:4px">${bar(Math.round(v / mx * 100), 'blue')}</div></div>`).join('')}</div>` : ''}</section>
        <section class="panel" style="padding:8px 22px"><ul style="list-style:none;margin:0;padding:0">${E.dons.map((d, i) => { const st = DSTAT[d.statut] || [d.statut, '']; return `<li style="${i ? 'border-top:1px solid var(--line);' : ''}padding:12px 0;display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><span><a href="#projet-${esc(d.projet)}" style="font-weight:600">${esc(d.titre)}</a><span class="small muted" style="display:block">${esc(dFmt(d.at))} · ${esc(METHOD_LABEL[d.method] || d.method)}</span></span><span style="display:flex;gap:8px;align-items:center"><strong class="num">${fcfa(d.montant)}</strong><span class="chip ${st[1]}" style="font-size:12px">${st[0]}</span></span></li>`; }).join('')}</ul></section>
      </div>` : empty('Aucun don pour l\'instant.', 'Chaque projet peut être soutenu par Mobile Money, carte, PayPal ou virement.', '<a class="btn primary" style="margin-top:14px" href="#projets">Soutenir un projet</a>');
  }
  if(tab === 'projets'){
    const ENGS = {accepte:['Acceptée','ok'], decline:['Déclinée','red']};
    body = `<section><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><h2 class="esp-h">Mes projets proposés</h2><a class="link" href="#projets" data-act="propose">Proposer un projet</a></div>
        ${(S.mySubs || []).length ? subsHTML(S.mySubs) : `<p class="small muted" style="margin-top:8px">Aucun projet proposé. Si vous portez un projet, présentez-le : l'équipe le vérifie avant de le publier.</p>`}</section>
      <section style="margin-top:30px"><h2 class="esp-h">Mes propositions d'aide</h2>
        ${E.engagements.length ? `<div class="panel" style="margin-top:12px;padding:4px 18px"><ul style="list-style:none;margin:0;padding:0">${E.engagements.map((e, i) => { const d = ENGS[e.statut] || ['En attente','blue']; return `<li style="${i ? 'border-top:1px solid var(--line);' : ''}padding:12px 0;display:flex;justify-content:space-between;gap:10px"><span><a href="#projet-${esc(e.projet)}" style="font-weight:600">${esc(e.titre)}</a><span class="small muted" style="display:block">${esc(e.besoin)} · ${esc(dFmt(e.at))}</span></span><span class="chip ${d[1]}" style="font-size:12px;align-self:center">${d[0]}</span></li>`; }).join('')}</ul></div>` : `<p class="small muted" style="margin-top:8px">Aucune proposition. Proposez vos compétences depuis la fiche d'un projet.</p>`}</section>`;
  }
  if(tab === 'suivis'){
    const fol = FOLLOWS.map(u => MEMBERS.find(m => m.uid === u)).filter(Boolean), feed = activityItems().filter(i => FOLLOWS.includes(i.uid) && i.type !== 'inscription');
    body = `<div class="esp-grid">
      <section><h2 class="esp-h">Fil des membres que je suis</h2>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${feed.length ? feed.slice(0, 40).map(i => feedItemHTML(i, true)).join('') : empty(fol.length ? 'Pas encore d\'activité.' : 'Vous ne suivez personne pour l\'instant.', 'Suivez des membres pour voir ici leurs événements, commentaires, informations partagées et documents.')}</div></section>
      <aside style="display:flex;flex-direction:column;gap:16px">
        <div class="panel" style="padding:20px"><p style="font-weight:700">Rechercher un membre à suivre</p>
          <label class="field" style="margin-top:10px"><span class="sr">Nom, métier, compétence ou ville</span><input id="espq" type="search" placeholder="Nom, métier, compétence, ville…" autocomplete="off" value="${esc(S.espq || '')}"></label>
          <div id="espRes" style="margin-top:4px">${espSearchHTML(S.espq || '')}</div></div>
        <div class="panel" style="padding:20px"><p style="font-weight:700">Je suis ${fol.length} membre${fol.length > 1 ? 's' : ''}</p>${fol.length ? fol.map(m => memberMini(m)).join('') : '<p class="small muted" style="margin-top:6px">Aucun pour l\'instant.</p>'}</div>
      </aside></div>`;
  }
  if(tab === 'parametres') body = settingsHTML();
  return `<div class="wrap esp">${head}<div id="espBody" style="margin-top:22px">${body}</div></div>`;
}
function settingsHTML(){
  return `<section id="parametres">
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:20px">
    <form id="fPwd" class="panel" style="padding:24px;display:flex;flex-direction:column;gap:14px;border-radius:20px">
      <h3 style="font-size:20px">Changer de mot de passe</h3>
      <label class="field">Mot de passe actuel<input id="cpOld" type="password" required autocomplete="current-password" maxlength="128"></label>
      ${pwdFields('Nouveau mot de passe')}
      <button class="btn primary" type="submit" style="align-self:flex-start">Changer le mot de passe</button>
    </form>
    <form id="fDelAcc" class="panel" style="padding:24px;display:flex;flex-direction:column;gap:14px;border-radius:20px">
      <h3 style="font-size:20px">Supprimer mon compte</h3>
      <p class="small muted">Votre compte, votre profil, vos coordonnées, vos contributions, vos liens, vos propositions et vos rôles sont supprimés définitivement. Les dons déjà effectués restent comptés, sans lien avec vous.</p>
      <label class="field">Mot de passe pour confirmer<input id="daPwd" type="password" required autocomplete="current-password" maxlength="128"></label>
      <button class="btn danger" type="submit" style="align-self:flex-start">Supprimer définitivement</button>
    </form></div></section>`;
}
/* Administration : attribution des rôles et suivi des engagements */
function adAccomp(){
  const roles = (ADSTATS && ADSTATS.roles) || [], D = S.roleDraft || {}, now = Date.now();
  const count = e => roles.filter(r => r.suivi.etat === e).length;
  const rdv30 = roles.reduce((n, r) => n + r.suivis.filter(s => s.statut === 'prevu' && Date.parse(s.start) >= now && Date.parse(s.start) < now + 30 * 864e5).length, 0);
  const profs = [...PROFILS].sort((a,b) => a.nom.localeCompare(b.nom));
  const opt = (v, l, sel) => `<option value="${esc(v)}" ${sel ? 'selected' : ''}>${esc(l)}</option>`;
  let list = roles;
  if(S.rfilter === 'alerte') list = list.filter(r => ['en_retard','a_faire'].includes(r.suivi.etat));
  if(S.rprojet) list = list.filter(r => r.projet === S.rprojet);
  const order = {en_retard:0, a_faire:1, a_jour:2, a_venir:3, libre:4, suspendu:5, termine:6};
  list = [...list].sort((a,b) => (order[a.suivi.etat] ?? 9) - (order[b.suivi.etat] ?? 9));
  const tile = (n, l, hint, red) => `<div class="panel" style="padding:18px;${red && n ? 'border:2px solid #E5A29F' : ''}"><b class="num" style="font-family:var(--f-display);font-size:32px">${n}</b><p style="font-weight:600">${l}</p><p class="tiny muted">${hint}</p></div>`;
  return `<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(190px,1fr))">
      ${tile(roles.filter(r => r.statut === 'actif').length, 'rôles actifs', `${new Set(roles.filter(r => r.statut === 'actif').map(r => r.uid)).size} membres engagés`)}
      ${tile(count('en_retard'), 'en retard', "rythme d'engagement non tenu", true)}
      ${tile(count('a_faire'), 'à planifier', 'échéance dans moins de 7 jours')}
      ${tile(rdv30, 'rendez-vous prévus', 'dans les 30 prochains jours')}
    </div>
    <details data-k="role-form" ${S.roleDraft ? 'open' : ''} style="margin-top:22px"><summary class="btn primary" style="display:inline-flex;cursor:pointer">Attribuer un rôle sur un projet</summary>
    <form data-form="role" class="panel" style="padding:22px;margin-top:12px;display:flex;flex-direction:column;gap:14px">
      ${D.engagement ? `<div class="notice">À partir de la proposition d'aide de ${esc(authorName(D.uid))}.</div>` : ''}
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px">
        <label class="field">Projet<select id="rlProjet" required>${PROJECTS.map(p => opt(p.id, p.titre, D.projet === p.id)).join('')}</select></label>
        <label class="field">Membre<select id="rlUid" required><option value="">Choisir…</option>${profs.map(p => opt(p.uid, p.nom + (p.type ? ' · ' + (PTYPE_CHIP[p.type] || [''])[0] : ''), D.uid === p.uid)).join('')}</select></label>
        <label class="field">Rôle<select id="rlRole">${Object.entries(ROLES).map(([k, r]) => opt(k, r.l, (D.role || 'mentor') === k)).join('')}</select></label>
        <label class="field">Personne accompagnée <span class="hint">mise en relation · facultatif</span><select id="rlBenef"><option value="">Aucune (le projet dans son ensemble)</option>${profs.map(p => opt(p.uid, p.nom + (p.type ? ' · ' + (PTYPE_CHIP[p.type] || [''])[0] : ''), D.benef === p.uid)).join('')}</select></label>
      </div>
      <label class="field">Mission <span class="hint">ce qui est attendu</span><input id="rlMission" maxlength="200" value="${esc(D.mission || '')}" placeholder="ex. 1 entretien par mois avec le boursier, aide à l'orientation"></label>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px">
        <label class="field">Rythme attendu<select id="rlFreq">${Object.entries(FREQUENCES).map(([k, f]) => opt(k, f.l, (D.frequence || 'mensuel') === k)).join('')}</select></label>
        <label class="field">Montant par échéance <span class="hint">donateur régulier, FCFA</span><input id="rlMont" type="number" min="0" step="500" value="${esc(D.montant || '')}"></label>
        <label class="field">Début<input id="rlDebut" type="date" required value="${esc(D.debut || new Date().toISOString().slice(0, 10))}"></label>
        <label class="field">Fin <span class="hint">facultatif</span><input id="rlFin" type="date" value="${esc(D.fin || '')}"></label>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn primary" type="submit">Attribuer le rôle</button>${S.roleDraft ? '<button class="btn ghost" type="button" data-act="roledraftx">Annuler</button>' : ''}</div>
      <p class="tiny muted">Le membre (et la personne accompagnée) sont prévenus par e-mail si l'envoi d'e-mails est configuré. Ils voient le rôle, les coordonnées de l'autre et les rendez-vous dans « Mon espace ».</p>
    </form></details>
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between;margin:26px 0 14px">
      <div class="tabs" role="group" aria-label="Filtre"><button class="tab" data-act="rfilter" data-v="" aria-pressed="${!S.rfilter}">Tous (${roles.length})</button><button class="tab" data-act="rfilter" data-v="alerte" aria-pressed="${S.rfilter === 'alerte'}">En retard ou à planifier (${count('en_retard') + count('a_faire')})</button></div>
      <label class="field" style="min-width:240px">Projet<select id="rProjet"><option value="">Tous les projets</option>${[...new Set(roles.map(r => r.projet))].map(id => opt(id, (roles.find(r => r.projet === id) || {}).projetTitre, S.rprojet === id)).join('')}</select></label>
    </div>
    ${list.length ? `<div class="panel tbl"><table><thead><tr><th>Membre</th><th>Rôle</th><th>Projet</th><th>Accompagne</th><th>Engagement</th><th>Bilan</th><th>Prochain rendez-vous</th><th>État</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${list.map(r => `<tr><td><strong>${esc(r.nom)}</strong></td><td>${esc(roleLabel(r.role))}</td><td><a href="#projet-${esc(r.projet)}">${esc(r.projetTitre)}</a></td><td>${esc(r.benefNom || '—')}</td><td class="small">${esc(engagementTxt(r))}</td><td class="small">${esc(bilanTxt(r))}</td><td class="small" style="white-space:nowrap">${r.suivi.prochain ? esc(dtFmt(r.suivi.prochain)) : '—'}</td><td>${etatChip(r)}</td><td><button class="btn ghost" data-act="roledetail" data-v="${esc(r.id)}" aria-pressed="${S.roleDetail === r.id}">${S.roleDetail === r.id ? 'Fermer' : 'Détails'}</button></td></tr>
      ${S.roleDetail === r.id ? `<tr><td colspan="9" style="background:var(--surface-2)">${roleCard(r, true)}</td></tr>` : ''}`).join('')}</tbody></table></div>`
      : adEmpty(roles.length ? 'Aucun rôle ne correspond au filtre.' : 'Aucun rôle attribué.', "Attribuez un rôle à un membre sur un projet : mentor d'un boursier du Fonds Mbolo-Savoir, personne ressource, donateur régulier ou bénéficiaire. Le suivi des rendez-vous et du respect des engagements s'affiche ici.")}`;
}

/* ---------- Inscription et profil ---------- */
function vInscription(){
  const me = S.me, ct = S.myContact || {email: ST.email || ''};
  const newAccount = !ST.uid;
  return `<div class="wrap" style="max-width:760px">
    <div class="page-head"><p class="eyebrow">Rejoindre la communauté</p><h1>${me ? 'Votre profil' : 'Créer mon profil'}</h1><p class="lead muted">Vos compétences et votre localisation alimentent la carte des compétences. Vous choisissez ce que les autres membres voient.</p></div>
    ${me ? `<div class="notice" style="margin-top:16px">Votre profil est enregistré : ${esc(me.nom)}, ${esc(me.ville)}. ${me.visible ? 'Il apparaît sur la carte.' : "Il n'apparaît pas sur la carte."} Vous pouvez le modifier ci-dessous.</div>` : ''}
    ${newAccount ? `<p class="small muted" style="margin-top:16px">Vous avez déjà un compte ? <a href="#connexion">Connectez-vous</a>.</p>` : ''}
    <form id="fIns" class="panel" style="padding:28px;margin-block:20px 88px;display:flex;flex-direction:column;gap:18px;border-radius:22px">
      ${newAccount ? `<fieldset class="panel" style="border-radius:16px;padding:18px;margin:0;display:flex;flex-direction:column;gap:14px;background:var(--surface-2);border-color:var(--line)">
        <legend class="small" style="font-weight:700;padding:0 6px">Mon compte</legend>
        <label class="field">Adresse e-mail de connexion<input id="iMail" type="email" required autocomplete="email" maxlength="120" placeholder="nom@exemple.com"></label>
        ${pwdFields()}
      </fieldset>` : ''}
      ${photoField(me)}
      <fieldset style="border:none;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Sur la plateforme, je suis</legend>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">${[['porteur','Porteur de projet ou bénéficiaire',"Je présente un projet ou je reçois un accompagnement (par exemple boursier)"],['accompagnateur','Accompagnateur',"J'apporte un accompagnement : mentor, personne ressource, donateur"],['les_deux','Les deux',"Je porte un projet et j'accompagne d'autres membres"]].map(([k,l,d]) => `<label class="opt" style="align-items:flex-start"><input type="radio" name="ptype" value="${k}" required ${me && me.type === k ? 'checked' : ''} style="margin-top:4px"> <span><strong style="display:block">${l}</strong><span class="small muted">${d}</span></span></label>`).join('')}</div>
      </fieldset>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
        <label class="field">Nom et prénom<input id="iNom" required autocomplete="name" maxlength="80" value="${esc(me?.nom||'')}"></label>
        <label class="field">Métier ou activité<input id="iMetier" required maxlength="80" value="${esc(me?.metier||'')}" placeholder="ex. Expert-comptable"></label>
      </div>
      <label class="field">Compétences principales <span class="hint">jusqu'à 5, séparées par des virgules</span><input id="iSkills" required value="${esc(me?.skills?.join(', ')||'')}" placeholder="ex. comptabilité, fiscalité, gestion de coopératives"></label>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr))">
        <label class="field">Province <span class="hint">« Diaspora » si vous vivez hors du Gabon</span><select id="iProv">${PROVINCES.map(p => `<option ${me?.province===p.n?'selected':''}>${p.n}</option>`).join('')}<option ${me?.province==='Diaspora'?'selected':''}>Diaspora</option></select></label>
        <label class="field">Ville<input id="iVille" required maxlength="60" value="${esc(me?.ville||'')}" placeholder="ex. Libreville"></label>
      </div>
      <fieldset class="panel" style="border-radius:16px;padding:18px;margin:0;display:flex;flex-direction:column;gap:14px;background:var(--surface-2);border-color:var(--line)">
        <legend class="small" style="font-weight:700;padding:0 6px">Coordonnées et localisation</legend>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
          <label class="field">E-mail de contact <span class="hint">si différent du compte</span><input id="iCMail" type="email" autocomplete="email" maxlength="120" value="${esc(ct.email && ct.email !== ST.email ? ct.email : '')}" placeholder="nom@exemple.com"></label>
          <label class="field">Téléphone <span class="hint">avec l'indicatif</span><input id="iTel" type="tel" autocomplete="tel" maxlength="30" value="${esc(ct.tel||'')}" placeholder="+241 77 12 34 56"></label>
        </div>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
          <label class="field">Pays de résidence<input id="iPays" required maxlength="60" value="${esc(me?.pays||'Gabon')}" list="paysList"><datalist id="paysList"><option>Gabon</option><option>France</option><option>Cameroun</option><option>Guinée équatoriale</option><option>Congo</option><option>Sénégal</option><option>Côte d'Ivoire</option><option>Belgique</option><option>Canada</option><option>États-Unis</option><option>Royaume-Uni</option></datalist></label>
          <label class="field">Quartier ou village<input id="iQuartier" maxlength="80" value="${esc(ct.quartier||'')}" placeholder="ex. Nzeng-Ayong, Akébé, Bikondom"></label>
        </div>
        <label class="field">Point GPS <span class="hint">facultatif · latitude, longitude, copiées depuis votre application de cartes</span><input id="iGps" inputmode="decimal" maxlength="40" value="${ct.gps ? esc(ct.gps.lat+', '+ct.gps.lng) : ''}" placeholder="ex. 0.4162, 9.4673"></label>
        <label class="small" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" id="iShare" ${me?.partage?'checked':''} style="margin-top:4px"> <span>Montrer mon e-mail et mon téléphone aux membres connectés, sur ma fiche.<span class="muted" style="display:block">Sinon, seuls les administrateurs les voient. Le quartier et le point GPS ne sont jamais publics : ils servent à la cartographie établie par les administrateurs.</span></span></label>
      </fieldset>
      <fieldset style="border:none;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Je souhaite m'engager pour</legend>
        <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px">${Object.entries(DISPO).map(([k,v]) => `<label class="opt"><input type="checkbox" name="dispo" value="${k}" ${me?.dispo?.includes(k)||(!me&&k==='acc')?'checked':''}> ${v}</label>`).join('')}</div>
      </fieldset>
      <label class="opt" style="justify-content:space-between"><span><strong style="display:block">Apparaître sur la carte des compétences</strong><span class="small muted">Seule votre ville est affichée, jamais votre adresse.</span></span><input type="checkbox" id="iVis" ${me?(me.visible?'checked':''):'checked'} style="width:22px;height:22px"></label>
      <label class="small" style="display:flex;gap:10px;align-items:flex-start"><input type="checkbox" required ${me ? 'checked' : ''} style="margin-top:4px"> <span>J'accepte la <a href="#apropos">charte de la communauté</a> et le traitement de mes données décrit dans la page À propos.</span></label>
      <div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><button class="btn primary" type="submit">${me?'Mettre à jour mon profil':newAccount?'Créer mon compte et mon profil':'Créer mon profil'}</button>${me ? `<button class="btn ghost" type="button" data-act="delme">Retirer mon profil</button>` : ''}</div>
    </form>
  </div>`;
}
function photoField(me){
  const id = currentPhoto(), nom = (me && me.nom) || '';
  return `<div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap">
    <span id="phPrev">${avatar(nom || '?', 0, id, 'xl')}</span>
    <div style="display:flex;flex-direction:column;gap:8px;min-width:0;flex:1 1 240px">
      <span style="font-size:14px;font-weight:600">Photo de profil <span class="hint">facultative · JPG, PNG ou WebP</span></span>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <input id="iPhoto" type="file" accept="image/jpeg,image/png,image/webp" class="sr">
        <label for="iPhoto" class="btn ghost" id="phPick" style="cursor:pointer">${id ? 'Changer la photo' : 'Choisir une photo'}</label>
        <button type="button" class="btn ghost" data-act="phdel" id="phDel" ${id ? '' : 'hidden'}>Retirer la photo</button>
      </div>
      <span class="tiny muted" id="phMsg" role="status">Elle s'affiche sur votre fiche, dans la carte des compétences et auprès des projets que vous accompagnez.</span>
    </div>
  </div>`;
}
/* La photo choisie reste dans le navigateur jusqu'à l'enregistrement du profil */
function currentPhoto(){ return S.photoDraft !== undefined ? ((S.photoDraft && S.photoDraft.url) || '') : ((S.me && S.me.photo) || ''); }
function updatePhotoField(){
  if(!$('#phPrev')) return;
  const id = currentPhoto(), nom = ($('#iNom') && $('#iNom').value.trim()) || (S.me && S.me.nom) || '?';
  $('#phPrev').innerHTML = avatar(nom, 0, id, 'xl');
  $('#phDel').hidden = !id;
  $('#phPick').textContent = id ? 'Changer la photo' : 'Choisir une photo';
}
async function shrinkImage(file){
  const url = URL.createObjectURL(file);
  try{
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const side = Math.min(img.naturalWidth, img.naturalHeight), out = Math.min(512, side);
    const c = document.createElement('canvas'); c.width = out; c.height = out;
    c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, out, out);
    return await new Promise((res, rej) => c.toBlob(b => b ? res(b) : rej(new Error('encode')), 'image/jpeg', 0.86));
  } finally { URL.revokeObjectURL(url); }
}
async function pickPhoto(file){
  const msg = $('#phMsg');
  if(!/^image\/(jpeg|png|webp)$/.test(file.type)){ msg.textContent = 'Choisissez une image JPG, PNG ou WebP.'; return; }
  let blob; try{ blob = await shrinkImage(file); }catch(err){ msg.textContent = "Cette image n'a pas pu être lue. Essayez une autre photo."; return; }
  if(S.photoDraft && S.photoDraft.url) URL.revokeObjectURL(S.photoDraft.url);
  S.photoDraft = { blob, url: URL.createObjectURL(blob) }; S.insTouched = true;
  updatePhotoField();
  $('#phMsg').textContent = 'Photo prête. Elle sera publiée quand vous enregistrerez votre profil.';
}
async function saveProfile(f){
  const btn = f.querySelector('button[type="submit"]');
  const gpsRaw = $('#iGps').value.trim(); let gps = null;
  if(gpsRaw){
    const g = gpsRaw.replace(/;/g, ',').split(',').map(x => parseFloat(x.trim()));
    if(g.length!==2 || g.some(isNaN) || Math.abs(g[0])>90 || Math.abs(g[1])>180){ toast('Point GPS invalide : écrivez la latitude puis la longitude, par exemple 0.4162, 9.4673.'); $('#iGps').focus(); return; }
    gps = {lat:g[0], lng:g[1]};
  }
  let pwd = null;
  if(!ST.uid){ pwd = checkPwd(); if(!pwd) return; }
  btn.disabled = true;
  try{
    if(!ST.uid){
      await api('POST', '/api/auth/register', { email: $('#iMail').value.trim(), password: pwd });
      await load();
    }
    let photo = (S.me && S.me.photo) || null;
    if(S.photoDraft === null) photo = null;
    else if(S.photoDraft && S.photoDraft.blob){ photo = (await api('POST', '/api/photos', S.photoDraft.blob, true)).id; }
    const vis = $('#iVis').checked;
    await api('PUT', '/api/profile', {
      nom:$('#iNom').value, metier:$('#iMetier').value, skills:$('#iSkills').value.split(','), province:$('#iProv').value, ville:$('#iVille').value,
      pays:$('#iPays').value, dispo:[...f.querySelectorAll('input[name="dispo"]:checked')].map(i => i.value), visible:vis, partage:$('#iShare').checked,
      email:$('#iCMail').value.trim(), tel:$('#iTel').value, quartier:$('#iQuartier').value, gps, photo,
      type:(f.querySelector('input[name="ptype"]:checked') || {}).value || ''
    });
    S.photoDraft = undefined; S.insTouched = false;
    S.mprov = $('#iProv').value; S.mq = ''; S.mdispo = '';
    await load();
    toast(vis ? 'Profil enregistré. Vous apparaissez sur la carte.' : 'Profil enregistré (non visible sur la carte).');
    const next = S.afterLogin; S.afterLogin = null;
    location.hash = next && next !== '#inscription' && next !== '#connexion' ? next : '#competences';
  }catch(e){
    toast(errMsg(e)); btn.disabled = false;
    // Compte créé mais profil refusé : on retire la partie « compte » du formulaire sans perdre la saisie
    if(ST.uid && $('#iMail')){ const fs = $('#iMail').closest('fieldset'); if(fs) fs.remove(); btn.textContent = 'Créer mon profil'; }
  }
}
async function removeProfile(){
  if(!confirmInline('delme')) return;
  try{ await api('DELETE', '/api/profile'); S.photoDraft = undefined; S.insTouched = false; await load(); route(); toast('Votre profil a été retiré. Votre compte reste actif.'); }
  catch(e){ toast(errMsg(e)); }
}
/* Confirmation sans boîte de dialogue : un deuxième clic dans les 4 secondes confirme */
const pendingConfirm = {};
function confirmInline(k, msg){
  if(pendingConfirm[k] && Date.now() - pendingConfirm[k] < 4000){ delete pendingConfirm[k]; return true; }
  pendingConfirm[k] = Date.now(); toast(msg || 'Cliquez une seconde fois pour confirmer.'); return false;
}

/* ---------- Événements ---------- */
const EV_STATUTS = {approuve:['Publié','green'], refuse:['Refusé','red'], complements:['Compléments demandés','yellow']};
function evDetail(e, withBack){
  const d = evParts(e), st = evState(e);
  const stChip = st === 'direct' ? '<span class="live"><i></i>EN DIRECT</span>' : st === 'passe' ? '<span class="chip">Terminé</span>' : st === 'ouvert' ? '<span class="chip yellow" style="font-weight:600">La salle est ouverte</span>' : '';
  return `${withBack ? '<p class="small muted" style="padding-top:24px"><a href="#evenements" style="text-decoration:none">← Tous les événements</a></p>' : ''}
    <div class="chips" style="align-items:center;margin-top:${withBack ? 16 : 0}px">${stChip}<span class="chip" style="font-weight:600">${esc(e.type)}</span>${e.exemple ? '<span class="chip red" style="font-weight:600">Exemple</span>' : ''}${!e.publie ? `<span class="chip yellow" style="font-weight:600">${esc((EV_STATUTS[e.statut] || ['En attente de validation'])[0])}</span>` : ''}</div>
    <h2 style="font-size:clamp(26px,3.6vw,36px);margin-top:14px">${esc(e.titre)}</h2>
    <p class="muted" style="margin-top:8px">${esc(d.jour.charAt(0).toUpperCase() + d.jour.slice(1))} · ${esc(d.h)} – ${esc(d.fin)} (heure de Libreville)${e.intervenants ? ' · Avec ' + esc(e.intervenants) : ''}</p>
    <div class="video" style="margin-top:20px;flex-direction:column;gap:14px;padding:24px;text-align:center">
      <span style="width:64px;height:64px;border-radius:99px;background:var(--yellow);color:var(--on-yellow);display:flex;align-items:center;justify-content:center">${ico(st === 'passe' ? 'check' : 'video',26)}</span>
      <span style="max-width:46ch">${!e.publie ? "Cet événement sera visible de tous après validation par l'équipe." : st === 'passe' ? 'Cet événement est terminé. Le rapport collectif sera publié dans la médiathèque.' : st === 'avenir' ? `La salle en ligne${e.zoom ? ' (Zoom)' : ''} ouvrira 30 minutes avant le début. Inscrivez-vous pour être prévenu.` : e.lienPret ? 'La salle est ouverte : cliquez pour rejoindre la réunion.' : "La salle ouvre bientôt : le lien de connexion n'est pas encore disponible."}</span>
      <div style="display:flex;gap:10px;flex-wrap:wrap;justify-content:center">${evAction(e)}</div>
      <div class="ov"><span>${e.inscrits} inscrit${e.inscrits > 1 ? 's' : ''}</span>${e.zoom ? '<span>Réunion Zoom</span>' : ''}</div>
    </div>
    ${e.desc ? `<p style="margin-top:20px;font-size:17px;line-height:1.65;max-width:68ch;white-space:pre-line">${esc(e.desc)}</p>` : ''}
    <p class="small muted" style="margin-top:10px">Proposé par ${esc(e.porteur)}</p>
    ${e.publie ? `<form id="fContrib" class="panel" data-ev="${esc(e.id)}" style="padding:18px;margin-top:22px">
      <label for="cTxt" style="font-weight:600">Votre contribution</label>
      <textarea id="cTxt" rows="3" required maxlength="1000" placeholder="Une idée, une expérience ou une donnée utile au rapport collectif" style="display:block;width:100%;margin-top:8px;padding:12px;border:1px solid var(--line);border-radius:10px;background:var(--surface);resize:vertical"></textarea>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-top:12px">
        <div class="chips">${CONTRIB_TYPES.map((t,i) => `<label class="opt" style="padding:8px 12px;border-radius:99px"><input type="radio" name="ctype" value="${esc(t)}" ${i===0?'checked':''}> ${esc(t)}</label>`).join('')}</div>
        <button class="btn dark" type="submit">Publier</button>
      </div>
      ${ST.uid ? '' : '<p class="tiny muted" style="margin-top:8px"><a href="#connexion">Connectez-vous</a> pour publier une contribution ou soutenir celles des autres.</p>'}
    </form>
    <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:24px"><h3 style="font-size:20px">Contributions</h3><span class="small muted num" id="cCount"></span></div>
    <div id="clist" data-ev="${esc(e.id)}" style="display:flex;flex-direction:column;gap:12px;margin-top:12px"></div>` : ''}`;
}
function evAside(e){
  return `<div class="panel" style="padding:22px;border-radius:20px;background:var(--surface);color:var(--fg);border:2px solid var(--yellow)">
      <p style="color:var(--yellow-ink);font-weight:700;font-size:14px;text-transform:uppercase;letter-spacing:.06em">Rapport collectif</p>
      <p style="font-family:var(--f-display);font-size:21px;font-weight:700;line-height:1.2;margin-top:6px">Vos contributions deviennent un rapport public.</p>
      <ol style="list-style:none;padding:0;margin:16px 0 0;display:flex;flex-direction:column;gap:8px;font-size:14px">
        <li style="display:flex;justify-content:space-between"><span>1. Collecte des contributions</span><span style="color:var(--yellow-ink);font-weight:700">${e && evState(e) === 'passe' ? 'Terminée' : 'En cours'}</span></li>
        <li style="display:flex;justify-content:space-between;color:var(--ink-band-muted)"><span>2. Synthèse thématique</span><span>À venir</span></li>
        <li style="display:flex;justify-content:space-between;color:var(--ink-band-muted)"><span>3. Relecture par les participants</span><span>À venir</span></li>
        <li style="display:flex;justify-content:space-between;color:var(--ink-band-muted)"><span>4. Publication en médiathèque</span><span>À venir</span></li>
      </ol>
    </div>
    ${e && e.programme ? `<div class="panel" style="padding:22px;border-radius:20px"><p style="font-family:var(--f-display);font-weight:700;font-size:18px">Programme</p>
      <ol style="list-style:none;padding:0;margin:14px 0 0;display:flex;flex-direction:column;gap:12px;font-size:15px">${e.programme.map(([h,t]) => `<li style="display:flex;gap:12px"><span class="num muted" style="flex:0 0 48px">${esc(h)}</span><span>${esc(t)}</span></li>`).join('')}</ol></div>` : ''}
    <div class="panel" style="padding:22px;border-radius:20px">
      <p style="font-family:var(--f-display);font-weight:700;font-size:18px">Organiser un événement</p>
      <p class="small muted" style="margin-top:6px">Membres, associations et partenaires peuvent proposer une conférence, un atelier ou une consultation. L'équipe le valide puis crée la salle en ligne.</p>
      <a class="btn ghost" style="margin-top:12px" href="#evenements" data-act="propose-ev">Proposer un événement</a>
    </div>`;
}
function vEvenements(){
  const up = upcoming(), past = published().filter(e => evState(e) === 'passe').reverse();
  const feat = up[0] || past[0];
  const mine = EVENTS.filter(e => e.uid && e.uid === ST.uid);
  return `<div class="wrap">
    <div class="page-head" style="padding-bottom:18px"><p class="eyebrow yellow">Événements virtuels</p><h1>Débattre, contribuer, produire ensemble</h1><p class="lead muted">Conférences, ateliers et consultations en ligne. Les contributions des participants sont synthétisées dans un rapport public.</p></div>
  </div>
  ${subnav([feat && ['e-une', feat && evState(feat) === 'passe' ? 'Dernier événement' : 'À l\'affiche'], up.length > 1 && ['e-prochains','Prochains', up.length - 1], past.length && feat !== past[0] && ['e-passes','Passés'], ['proposer-ev','Proposer un événement']], 'Sections de la page Événements')}
  <div class="wrap">
    <div class="split psec" id="e-une">
      <div class="main">${feat ? evDetail(feat) : '<div class="empty"><strong>Aucun événement programmé pour l\'instant.</strong><p class="muted" style="margin-top:6px">Proposez le premier avec le formulaire ci-dessous.</p></div>'}</div>
      <aside class="side">${evAside(feat)}</aside>
    </div>
    ${up.length > 1 ? `<section id="e-prochains" class="psec"><h2 style="font-size:28px;margin-bottom:20px">Prochains événements</h2><div class="grid g2">${up.slice(1).map(evCard).join('')}</div></section>` : ''}
    ${past.length && feat !== past[0] ? `<section id="e-passes" class="psec"><h2 style="font-size:24px;margin-bottom:16px">Événements passés</h2><div class="grid g2">${past.slice(0,6).map(evCard).join('')}</div></section>` : ''}
    ${evProposeForm(mine)}
  </div>`;
}
function evProposeForm(mine){
  const min = new Date(Date.now() + 2 * 3600000), pad = n => String(n).padStart(2, '0');
  const minStr = `${min.getFullYear()}-${pad(min.getMonth()+1)}-${pad(min.getDate())}T${pad(min.getHours())}:00`;
  return `<section id="proposer-ev" class="panel psec-box" style="margin-block:56px 88px;padding:28px;border-radius:22px">
      <p class="eyebrow">Vous organisez un événement ?</p>
      <h2 style="font-size:30px;margin-top:8px">Proposer un événement</h2>
      <p class="muted" style="margin-top:8px;max-width:62ch">L'équipe de modération vérifie votre proposition. Une fois validé, l'événement est publié avec sa salle en ligne${CONFIG.zoom ? ' Zoom, créée automatiquement' : ''}, et les membres peuvent s'inscrire.</p>
      ${ST.uid ? '' : `<div class="notice warn" style="margin-top:16px"><a href="#connexion">Connectez-vous</a> ou <a href="#inscription">créez votre profil</a> pour proposer un événement.</div>`}
      <form id="fEvent" class="grid" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:20px">
        <label class="field" style="grid-column:1/-1">Titre<input id="evTitre" required maxlength="160" placeholder="ex. Atelier : financer son projet agricole"></label>
        <label class="field">Format<select id="evType">${EVENT_TYPES.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
        <label class="field">Date et heure de début <span class="hint">heure de votre appareil</span><input id="evStart" type="datetime-local" required min="${minStr}"></label>
        <label class="field">Durée<select id="evDuree"><option value="60">1 heure</option><option value="90" selected>1 h 30</option><option value="120">2 heures</option><option value="180">3 heures</option></select></label>
        <label class="field">Intervenants <span class="hint">facultatif</span><input id="evInter" maxlength="300" placeholder="ex. Awa Ndong, agronome"></label>
        <label class="field" style="grid-column:1/-1">Description<textarea id="evDesc" rows="4" required maxlength="3000" placeholder="Objectif, public visé, déroulé"></textarea></label>
        <div style="grid-column:1/-1;display:flex;gap:12px;align-items:center;flex-wrap:wrap"><button class="btn primary" type="submit">Envoyer pour validation</button></div>
      </form>
      ${mine.length ? `<h3 style="font-size:20px;margin-top:28px">Mes événements proposés</h3><div style="display:flex;flex-direction:column;gap:10px;margin-top:12px">${mine.map(e => { const d = EV_STATUTS[e.statut];
        return `<div class="panel" style="padding:16px;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center"><div style="min-width:0;flex:1 1 260px"><a href="#evenement-${esc(e.id)}" style="font-weight:600">${esc(e.titre)}</a><p class="tiny muted" style="margin-top:2px">${esc(evParts(e).jour)} · ${esc(evParts(e).h)}${e.note ? ` · Note de l'équipe : ${esc(e.note)}` : ''}</p></div><div style="display:flex;gap:10px;align-items:center">${d ? `<span class="chip ${d[1]}" style="font-weight:600">${d[0]}</span>` : '<span class="chip" style="font-weight:600;background:var(--blue-soft);color:var(--blue-ink)">En attente de validation</span>'}${!e.publie ? `<button class="del" data-act="delev" data-v="${esc(e.id)}">Retirer</button>` : ''}</div></div>`; }).join('')}</div>` : ''}
    </section>`;
}
function vEvenement(id){
  const e = EVENTS.find(x => x.id === id);
  if(!e) return `<div class="wrap page-head" style="padding-bottom:88px"><h1>${ST.status === 'loading' ? 'Chargement…' : 'Événement introuvable'}</h1><p class="lead muted">${ST.status === 'loading' ? '' : `Cet événement n'existe pas ou n'est pas encore publié. <a class="link" href="#evenements">Voir les événements</a>`}</p></div>`;
  return `<div class="wrap"><div class="split" style="padding-top:0"><div class="main">${evDetail(e, true)}</div><aside class="side" style="padding-top:60px">${evAside(e)}</aside></div></div>`;
}
function renderContribs(){
  if(!$('#clist')) return;
  const ev = $('#clist').dataset.ev;
  const list = S.contribs.filter(c => c.ev === ev).sort((a,b) => b.votes - a.votes || String(b.at).localeCompare(String(a.at)));
  const tone = {Idée:'green',Témoignage:'yellow',Donnée:'blue',Recommandation:'green'};
  $('#cCount').textContent = list.length + ' contribution' + (list.length>1?'s':'');
  $('#clist').innerHTML = list.length ? list.map(c => `<article class="panel contrib">
    <div class="vote"><button data-act="vote" data-v="${esc(c.id)}" aria-pressed="${c.voted}" aria-label="Soutenir cette contribution">${ico('up',18,2)}</button><span class="num" style="font-weight:700">${c.votes}</span></div>
    <div style="min-width:0;flex:1"><p class="tiny muted"><strong style="color:var(--fg)">${esc(authorName(c.uid))}</strong>${authorVille(c.uid) ? ' · '+esc(authorVille(c.uid)) : ''} · <span class="chip ${tone[c.type]||'green'}" style="font-size:12px;padding:2px 8px">${esc(c.type)}</span> · ${esc(when(c.at))}${c.masque ? ' · <span class="chip red" style="font-size:12px;padding:2px 8px">Masquée</span>' : ''}</p><p style="margin-top:8px;overflow-wrap:anywhere;white-space:pre-line">${esc(c.txt)}</p>${(c.uid===ST.uid || ST.admin) ? `<button class="del" data-act="delc" data-v="${esc(c.id)}">Retirer</button>` : ''}</div>
  </article>`).join('') : `<div class="empty"><strong>${ST.status==='loading' ? 'Chargement des contributions…' : "Aucune contribution pour l'instant."}</strong><p class="muted" style="margin-top:6px">Partagez une idée, un témoignage ou une donnée : elle nourrira le rapport collectif.</p></div>`;
}

/* ---------- Médiathèque ---------- */
function vMediatheque(){
  const tabs = [['Tout','Tout'],['Actualités','Actualités'],['Vidéos','Vidéos'],['Podcasts','Podcasts'],['Articles','Articles'],['Documents','Documents'],['Données','Données ouvertes']];
  return `<div class="wrap">
    <div class="page-head" style="padding-bottom:18px"><p class="eyebrow">Médiathèque &amp; actualités</p><h1>Savoirs partagés</h1><p class="lead muted">Actualités partagées par les membres, vidéos, podcasts, documents de référence et données ouvertes, vérifiés par la modération.</p></div>
  </div>
  <nav class="subnav" aria-label="Type de contenu"><div class="wrap"><div class="subnav-in">${tabs.map(([k,l]) => `<button class="tab" data-act="mtab" data-v="${k}" aria-pressed="${S.mtab===k}">${l}${k === 'Actualités' && S.news.length ? ` <span class="badge-n">${S.news.length}</span>` : ''}</button>`).join('')}</div></div></nav>
  <div class="wrap">
    <div class="split" style="padding-top:28px"><div class="main" id="mediaMain" style="display:flex;flex-direction:column;gap:40px"></div>
      <aside class="side">
        <form id="fNews" class="panel" style="padding:22px;border-radius:20px;display:flex;flex-direction:column;gap:12px">
          <p style="font-family:var(--f-display);font-weight:700;font-size:19px">Partager une actualité</p>
          <p class="small muted" style="margin-top:-6px">Un article, une annonce ou une étude utile à la communauté.</p>
          <label class="field">Titre<input id="nTitre" required maxlength="200" placeholder="Titre de l'article"></label>
          <label class="field">Adresse du lien<input id="nUrl" type="url" required maxlength="500" placeholder="https://"></label>
          <label class="field">Thème<select id="nCat">${NEWS_CATS.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>
          <button class="btn yellow" type="submit">Partager</button>
        </form>
        <div class="panel" id="newsCats" style="padding:22px;border-radius:20px"></div>
      </aside>
    </div>
  </div>`;
}
function newsCard(n){
  const link = /^https?:\/\//i.test(n.url || '');
  return `<article class="panel news"><p class="tiny news-cat">${esc(n.cat)}${n.masque ? ' · <span style="color:#8C1D18">masqué</span>' : ''}</p>
    ${link ? `<a class="news-t" href="${esc(n.url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(n.titre)}</a>` : `<p class="news-t">${esc(n.titre)}</p>`}
    <p class="tiny muted">${esc(hostOf(n.url))} · ${esc(when(n.at))}</p>
    <div class="news-f"><a href="#membre-${esc(n.uid)}" class="tiny" style="display:flex;gap:8px;align-items:center;text-decoration:none">${avatar(authorName(n.uid), hashIdx(n.uid), (MEMBERS.find(m => m.uid === n.uid) || {}).photo)}<span>partagé par <strong>${esc(authorName(n.uid))}</strong></span></a>${(n.uid===ST.uid || ST.admin) ? `<button class="del" data-act="dell" data-v="${esc(n.id)}">Retirer</button>` : ''}</div></article>`;
}
function renderMedia(){
  if(!$('#mediaMain')) return;
  const t = S.mtab, show = k => t==='Tout' || t===k;
  const tmap = {'Vidéos':'Vidéo','Podcasts':'Podcast','Articles':'Article'};
  const items = MEDIA.filter(m => t==='Tout' || tmap[t]===m.type);
  let h = '';
  if(items.length && (t==='Tout' || tmap[t])) h += `<section><h2 style="font-size:24px;margin-bottom:14px">${t==='Tout'?'À voir, à écouter, à lire':t}</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${items.map(m => `
    <article class="panel media"><div class="thumb" style="background:var(--${m.tint});color:var(--${m.ink})">${ico(m.type==='Vidéo'?'play':m.type==='Podcast'?'mic':'doc',22)} ${esc(m.type)}</div>
    <div class="mb"><p style="font-weight:600">${esc(m.titre)}</p><p class="tiny muted">${esc(m.meta)}</p>${m.url ? `<a class="link" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer" style="margin-top:auto">${m.type==='Article'?'Lire':m.type==='Podcast'?'Écouter':'Regarder'} →</a>` : '<span class="tiny muted" style="margin-top:auto">Bientôt en ligne</span>'}</div></article>`).join('')}</div></section>`;
  if(show('Documents')) h += `<section><h2 style="font-size:24px;margin-bottom:14px">Documents de référence</h2><div class="panel tbl"><table><thead><tr><th>Titre</th><th>Format</th><th>Publié par</th><th><span class="sr">Action</span></th></tr></thead><tbody>${DOCS.map(d => `<tr><td style="font-weight:600">${esc(d.titre)}</td><td><span class="fmt">${esc(d.fmt)}</span></td><td class="muted">${esc(d.par)}</td><td>${d.url ? `<a class="link" href="${esc(d.url)}" download>Télécharger</a>` : '<span class="tiny muted">Bientôt</span>'}</td></tr>`).join('')}</tbody></table></div></section>`;
  if(show('Données')) h += `<section><h2 style="font-size:24px;margin-bottom:14px">Données ouvertes</h2><div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">${DATA.map(d => `<article class="panel" style="padding:18px;display:flex;flex-direction:column;gap:8px"><div class="chips"><span class="fmt">${esc(d.fmt)}</span><span class="chip" style="font-size:12px">Licence ouverte</span></div><p style="font-weight:700">${esc(d.titre)}</p><p class="small muted">${esc(d.src)}</p><div style="display:flex;gap:14px;margin-top:auto">${d.url ? `<a class="link" style="color:var(--blue)" href="${esc(d.url)}" download>Télécharger</a>` : '<span class="tiny muted">Bientôt disponible</span>'}</div></article>`).join('')}</div></section>`;
  const news = S.news.filter(n => !S.ncat || n.cat === S.ncat);
  const newsSec = (all) => `<section><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:baseline;margin-bottom:14px"><h2 style="font-size:24px">${all ? 'Actualités' : 'Dernières actualités'}${S.ncat ? ` · ${esc(S.ncat)}` : ''}</h2>${!all && S.news.length > 4 ? `<button class="link" data-act="mtab" data-v="Actualités" style="background:none;border:none;cursor:pointer">Toutes les actualités (${S.news.length}) →</button>` : ''}${S.ncat ? `<button class="link" data-act="ncat" data-v="" style="background:none;border:none;cursor:pointer">Tous les thèmes</button>` : ''}</div>
    ${news.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(250px,1fr))">${(all ? news : news.slice(0, 4)).map(newsCard).join('')}</div>` : `<div class="empty"><strong>${ST.status==='loading' ? 'Chargement…' : "Aucune actualité pour l'instant."}</strong><p class="muted" style="margin-top:6px">Partagez la première avec le formulaire.</p></div>`}</section>`;
  if(t==='Actualités') h = newsSec(true);
  else if(t==='Tout') h = newsSec(false) + h;
  $('#mediaMain').innerHTML = h;
  const cc = {}; S.news.forEach(n => cc[n.cat] = (cc[n.cat] || 0) + 1);
  $('#newsCats').innerHTML = `<p style="font-family:var(--f-display);font-weight:700;font-size:18px">Thèmes de l'actualité</p><div class="chips" style="margin-top:12px">${Object.keys(cc).length ? Object.entries(cc).sort((a,b) => b[1] - a[1]).map(([c,n]) => `<button class="tab" data-act="ncat" data-v="${esc(c)}" aria-pressed="${S.ncat === c}" style="min-height:36px;padding:5px 12px;font-size:14px">${esc(c)} <span class="tiny">${n}</span></button>`).join('') : '<p class="small muted">Les thèmes apparaîtront avec les premières actualités.</p>'}</div>`;
}

/* ---------- Activités ---------- */
const ATYPES = {inscription:'Inscription', contribution:'Commentaire', lien:'Information partagée', accompagnement:"Proposition d'aide", evenement:'Événement', document:'Document', projet:'Projet', role:'Accompagnement'};
const ATABS = [['tout','Tout'],['evenement','Événements'],['contribution','Commentaires'],['lien','Informations'],['document','Documents'],['accompagnement',"Propositions d'aide"],['inscription','Inscriptions']];
function activityItems(){
  const items = [];
  MEMBERS.filter(m => m.visible).forEach(m => items.push({type:'inscription', uid:m.uid, at:m.joined || m.at, html:`a rejoint la communauté${m.metier ? ' · ' + esc(m.metier) : ''}${m.ville ? ' à ' + esc(m.ville) : ''}`}));
  S.contribs.forEach(c => { const ev = EVENTS.find(e => e.id === c.ev); items.push({type:'contribution', uid:c.uid, at:c.at, html:`a contribué à <a href="#evenement-${esc(c.ev)}">${esc(ev ? ev.titre.split(':')[0] : 'un événement')}</a> · ${esc(c.type)}`, quote:c.txt}); });
  S.news.forEach(n => items.push({type:'lien', uid:n.uid, at:n.at, html:`a partagé un lien : ${/^https?:\/\//i.test(n.url || '') ? `<a href="${esc(n.url)}" target="_blank" rel="noopener noreferrer nofollow ugc">${esc(n.titre)}</a>` : esc(n.titre)}`}));
  ENG.forEach(e => { const p = PROJECTS.find(x => x.id === e.projet); if(!p) return;
    items.push({type:'accompagnement', uid:e.uid, at:e.at, html:`propose d'accompagner <a href="#projet-${esc(p.id)}">${esc(p.titre)}</a> · ${esc(e.besoin)}${e.format ? ' · ' + esc(e.format) : ''}`, quote: ST.admin ? (PROPS[e.id] || '') : '', priv: ST.admin}); });
  EVENTS.filter(e => e.uid && e.publie).forEach(e => items.push({type:'evenement', uid:e.uid, at:e.at || e.start, html:`organise l'événement <a href="#evenement-${esc(e.id)}">${esc(e.titre)}</a> · ${esc(evParts(e).jour)}`}));
  PROJECTS.forEach(p => { if(p.porteurUid) items.push({type:'projet', uid:p.porteurUid, at:p.at, html:`porte le projet <a href="#projet-${esc(p.id)}">${esc(p.titre)}</a>, publié après validation`});
    (p.docs || []).forEach(d => { if(d.uid) items.push({type:'document', uid:d.uid, at:d.at, html:`a publié un document sur <a href="#projet-${esc(p.id)}">${esc(p.titre)}</a> : <a href="/api/documents/${esc(d.id)}" target="_blank" rel="noopener">${esc(d.titre || d.nom)}</a>`}); }); });
  EQUIPES.forEach(r => { const p = PROJECTS.find(x => x.id === r.projet); if(p) items.push({type:'role', uid:r.uid, at:r.at, html:`accompagne <a href="#projet-${esc(p.id)}">${esc(p.titre)}</a> comme ${esc(roleLabel(r.role).toLowerCase())}`}); });
  return items.filter(i => i.at).sort((a,b) => String(b.at).localeCompare(String(a.at)));
}
function feedItemHTML(i, compact){
  const m = MEMBERS.find(x => x.uid === i.uid), nom = authorName(i.uid);
  const who = m && m.visible ? `<a href="#membre-${esc(i.uid)}" style="font-weight:700">${esc(nom)}</a>` : `<strong>${esc(nom)}</strong>`;
  return `<article class="panel" style="padding:${compact ? '12px 14px' : '16px 18px'};display:flex;gap:14px;align-items:flex-start">${avatar(nom, hashIdx(i.uid), m && m.photo)}
    <div style="min-width:0;flex:1"><p style="overflow-wrap:anywhere">${who}${i.uid === ST.uid ? ' <span class="chip yellow" style="font-size:12px;padding:1px 8px">Vous</span>' : ''} ${i.html}</p>
    ${i.quote ? `<p class="small muted" style="margin-top:6px;white-space:pre-line;overflow-wrap:anywhere;border-left:3px solid var(--line);padding-left:10px">${esc(i.quote.length > 280 ? i.quote.slice(0,280) + '…' : i.quote)}</p>` : ''}
    <p class="tiny muted" style="margin-top:6px">${ATYPES[i.type] || ''} · ${esc(when(i.at))}</p></div></article>`;
}
function followBtn(uid, small){
  if(uid === ST.uid) return '';
  const on = FOLLOWS.includes(uid);
  return `<button class="btn ${on ? 'ghost' : 'blue'}${small ? ' sm' : ''}" data-act="follow" data-v="${esc(uid)}" aria-pressed="${on}">${on ? '✓ Suivi' : '+ Suivre'}</button>`;
}
const enVue = () => { const c = {}; activityItems().filter(i => i.type !== 'inscription').forEach(i => c[i.uid] = (c[i.uid] || 0) + 1);
  return MEMBERS.filter(m => m.visible && !m.isMe).map(m => ({ m, score:(ABONNES[m.uid] || 0) * 3 + (c[m.uid] || 0) + (modStatus('membre:' + m.uid) === 'verifie' ? 2 : 0), acts:c[m.uid] || 0 })).sort((a,b) => b.score - a.score); };
function memberMini(m, extra){
  return `<div style="display:flex;gap:12px;align-items:center;padding:10px 0">${avatar(m.nom, hashIdx(m.uid), m.photo)}<a href="#membre-${esc(m.uid)}" style="min-width:0;flex:1;text-decoration:none;color:inherit"><strong style="display:block;font-size:15px">${esc(m.nom)}</strong><span class="tiny muted">${esc(m.metier)} · ${esc(m.ville)}${extra ? ' · ' + extra : ''}</span></a>${followBtn(m.uid, true)}</div>`;
}
function espSearchHTML(q){
  q = q.trim().toLowerCase();
  const list = q ? MEMBERS.filter(m => m.visible && !m.isMe && [m.nom, m.metier, m.ville, m.province, ...m.skills].join(' ').toLowerCase().includes(q)).slice(0, 8)
    : enVue().filter(x => !FOLLOWS.includes(x.m.uid)).slice(0, 5).map(x => x.m);
  return (q ? '' : '<p class="tiny muted" style="margin-top:6px">Suggestions : membres en vue</p>') + (list.length ? list.map(m => memberMini(m)).join('') : '<p class="small muted" style="margin-top:8px">Aucun membre ne correspond.</p>');
}
function communauteHTML(){
  const all = activityItems().filter(i => i.type !== 'inscription'), vue = enVue().slice(0, 5);
  if(!all.length && !vue.length) return '';
  const suivis = FOLLOWS.length ? all.filter(i => FOLLOWS.includes(i.uid)) : [];
  const tab = S.hfeed || (suivis.length ? 'suivis' : 'tous');
  const list = (tab === 'suivis' ? suivis : all).slice(0, 6);
  return `<section class="wrap section">
    <div class="shead"><div><p class="eyebrow blue">La communauté en action</p><h2>Suivez les membres qui font bouger les choses</h2></div><a class="link" href="#activites">Toutes les activités →</a></div>
    <div class="esp-grid" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr)">
      <div>${ST.uid ? `<div class="tabs" style="margin-bottom:12px"><button class="tab" data-act="hfeed" data-v="suivis" aria-pressed="${tab === 'suivis'}">Membres que je suis (${FOLLOWS.length})</button><button class="tab" data-act="hfeed" data-v="tous" aria-pressed="${tab === 'tous'}">Toute la communauté</button></div>` : ''}
        <div style="display:flex;flex-direction:column;gap:10px">${list.length ? list.map(i => feedItemHTML(i, true)).join('') : `<div class="empty"><strong>${tab === 'suivis' ? 'Les membres que vous suivez n\'ont rien publié récemment.' : 'Aucune activité pour l\'instant.'}</strong><p class="muted" style="margin-top:6px">${tab === 'suivis' ? 'Suivez d\'autres membres depuis la liste « Membres en vue » ou la carte des compétences.' : ''}</p></div>`}</div></div>
      <aside class="panel" style="padding:20px"><p style="font-family:var(--f-display);font-weight:700;font-size:18px">Membres en vue</p><p class="tiny muted">Les plus suivis et les plus actifs</p>
        <div style="margin-top:6px">${vue.map(({m, acts}) => memberMini(m, `${ABONNES[m.uid] || 0} abonné${(ABONNES[m.uid] || 0) > 1 ? 's' : ''}`)).join('') || '<p class="small muted">Bientôt ici.</p>'}</div>
        <a class="btn ghost block" style="margin-top:10px" href="#competences">Rechercher des membres à suivre</a></aside>
    </div></section>`;
}
function vMembre(uid){
  const m = MEMBERS.find(x => x.uid === uid && (x.visible || x.isMe));
  if(!m) return `<div class="wrap page-head" style="padding-bottom:88px"><h1>${ST.status === 'loading' ? 'Chargement…' : 'Membre introuvable'}</h1><p class="lead muted">${ST.status === 'loading' ? '' : `Ce profil n'existe pas ou n'est pas public. <a class="link" href="#competences">Rechercher un membre</a>`}</p></div>`;
  const items = activityItems().filter(i => i.uid === uid), n = t => items.filter(i => i.type === t).length;
  const filt = S.mfeed && S.mfeed !== 'tout' ? items.filter(i => i.type === S.mfeed) : items;
  const roles = EQUIPES.filter(r => r.uid === uid);
  return `<div class="wrap" style="padding-bottom:88px">
    <p class="small muted" style="padding-top:24px"><a href="#competences" style="text-decoration:none">Membres</a> / <span style="color:var(--fg)">${esc(m.nom)}</span></p>
    <header class="panel esp-head" style="margin-top:16px">
      <div style="display:flex;gap:18px;align-items:center;min-width:0">${avatar(m.nom, hashIdx(uid), m.photo, 'lg esp-av')}
        <div style="min-width:0"><h1 style="font-size:clamp(26px,3.4vw,38px)">${esc(m.nom)}</h1><p class="muted">${esc(m.metier)} · ${esc(m.ville)}${m.province !== 'Diaspora' ? ', ' + esc(m.province) : ' (diaspora)'}</p>
          <div class="chips" style="margin-top:8px">${ptypeChip(m.type)}${modStatus('membre:' + uid) === 'verifie' ? '<span class="chip ok" style="font-size:12px;font-weight:600">Profil vérifié</span>' : ''}${m.demo ? '<span class="chip red" style="font-size:12px">Profil fictif (démonstration)</span>' : ''}</div></div></div>
      <div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><span class="small muted"><strong class="num" style="color:var(--fg);font-size:20px">${ABONNES[uid] || 0}</strong> abonné${(ABONNES[uid] || 0) > 1 ? 's' : ''}</span>${m.isMe ? '<a class="btn ghost" href="#inscription">Modifier mon profil</a>' : followBtn(uid)}</div>
    </header>
    <div class="esp-grid" style="margin-top:22px;grid-template-columns:minmax(0,1.6fr) minmax(260px,1fr)">
      <section><div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:10px"><h2 class="esp-h">Activités</h2><span class="small muted">${items.length} au total</span></div>
        <div class="tabs" style="margin-top:12px">${ATABS.filter(([k]) => k === 'tout' || n(k)).map(([k,l]) => `<button class="tab" data-act="mfeed" data-v="${k}" aria-pressed="${(S.mfeed || 'tout') === k}">${l}${k !== 'tout' ? ` (${n(k)})` : ''}</button>`).join('')}</div>
        <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">${filt.length ? filt.slice(0, 60).map(i => feedItemHTML(i)).join('') : '<div class="empty"><strong>Aucune activité pour l\'instant.</strong></div>'}</div></section>
      <aside style="display:flex;flex-direction:column;gap:16px">
        <div class="panel" style="padding:20px"><p style="font-weight:700">Compétences</p><div class="chips" style="margin-top:10px">${m.skills.map(x => `<span class="chip blue">${esc(x)}</span>`).join('')}</div>
          ${m.dispo.length ? `<p class="small" style="color:var(--green);font-weight:600;margin-top:12px">${m.dispo.map(d => DISPO[d]).filter(Boolean).join(' · ')}</p>` : ''}
          ${contactBlock(m) ? `<div style="margin-top:12px">${contactBlock(m)}</div>` : ''}</div>
        ${roles.length ? `<div class="panel" style="padding:20px"><p style="font-weight:700">Accompagne</p>${roles.map(r => { const p = PROJECTS.find(x => x.id === r.projet); return p ? `<p class="small" style="margin-top:8px"><a href="#projet-${esc(p.id)}">${esc(p.titre)}</a> · ${esc(roleLabel(r.role))}</p>` : ''; }).join('')}</div>` : ''}
        <div class="panel" style="padding:20px"><p style="font-weight:700">En chiffres</p><dl class="kv" style="margin-top:10px"><dt>Événements organisés</dt><dd class="num">${n('evenement')}</dd><dt>Commentaires</dt><dd class="num">${n('contribution')}</dd><dt>Informations partagées</dt><dd class="num">${n('lien')}</dd><dt>Documents publiés</dt><dd class="num">${n('document')}</dd><dt>Membre depuis</dt><dd>${esc(dFmt(m.joined))}</dd></dl></div>
      </aside>
    </div></div>`;
}
function vActivites(){
  return `<div class="wrap">
    <div class="page-head"><p class="eyebrow">Activités</p><h1>Ce que fait la communauté</h1><p class="lead muted">Inscriptions, contributions aux événements, liens partagés et propositions d'aide aux projets.</p></div>
    <div id="aStats" class="grid" style="grid-template-columns:repeat(auto-fit,minmax(180px,1fr));margin-top:24px"></div>
    <div class="split">
      <div class="main">
        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end;justify-content:space-between">
          <div class="tabs" role="group" aria-label="Type d'activité">${ATABS.map(([k,l]) => `<button class="tab" data-act="atype" data-v="${k}" aria-pressed="${S.atype===k}">${l}</button>`).join('')}</div>
          <label class="field" style="min-width:200px">Membre<select id="aPerson"></select></label>
        </div>
        <div id="aFeed" style="display:flex;flex-direction:column;gap:10px;margin-top:18px"></div>
      </div>
      <aside class="side">
        <div class="panel" id="aMine" style="padding:22px;border-radius:20px"></div>
        <div class="panel" style="padding:22px;border-radius:20px"><p style="font-family:var(--f-display);font-weight:700;font-size:18px">Membres les plus actifs</p><div id="aTop" style="display:flex;flex-direction:column;gap:12px;margin-top:14px"></div></div>
      </aside>
    </div>
  </div>`;
}
function renderActivites(){
  if(!$('#aFeed')) return;
  const all = activityItems();
  const stat = (n,l,h) => `<a class="panel" href="${h}" style="padding:18px;text-decoration:none"><b class="num" style="display:block;font-family:var(--f-display);font-size:32px">${n}</b><span class="small muted">${l}</span></a>`;
  $('#aStats').innerHTML = stat(MEMBERS.filter(m => m.visible).length,'membres visibles sur la carte','#competences') + stat(S.contribs.length,'contributions aux événements','#evenements') + stat(S.news.length,'liens partagés','#mediatheque') + stat(ENG.length,"propositions d'aide aux projets",'#projets');
  const people = [...new Set(all.map(i => i.uid))];
  const sel = $('#aPerson');
  sel.innerHTML = `<option value="">Tous les membres</option>${ST.uid ? `<option value="${esc(ST.uid)}">Mon activité</option>` : ''}${people.filter(u => u !== ST.uid).map(u => `<option value="${esc(u)}">${esc(authorName(u))}</option>`).sort().join('')}`;
  sel.value = people.includes(S.aperson) || S.aperson === ST.uid ? S.aperson : '';
  const list = all.filter(i => (S.atype === 'tout' || i.type === S.atype) && (!sel.value || i.uid === sel.value));
  const shown = list.slice(0, S.alimit);
  $('#aFeed').innerHTML = shown.length ? shown.map(i => feedItemHTML(i)).join('') +
      (list.length > shown.length ? `<button class="btn ghost" data-act="amore" style="align-self:center">Afficher plus d'activités</button>` : '')
    : `<div class="empty"><strong>${ST.status === 'loading' ? 'Chargement des activités…' : "Aucune activité pour l'instant."}</strong><p class="muted" style="margin-top:6px">Les inscriptions, contributions, liens partagés et propositions d'aide des membres apparaîtront ici.</p><a class="btn primary" style="margin-top:14px" href="#inscription">Créer mon profil</a></div>`;
  const count = {}; all.filter(i => i.type !== 'inscription').forEach(i => count[i.uid] = (count[i.uid] || 0) + 1);
  const top = Object.entries(count).sort((a,b) => b[1] - a[1]).slice(0,5);
  $('#aTop').innerHTML = top.length ? top.map(([u,n]) => { const m = MEMBERS.find(x => x.uid === u);
    return `<button class="opt" data-act="aperson" data-v="${esc(u)}" style="justify-content:flex-start;text-align:left;width:100%;padding:8px 10px">${avatar(authorName(u), hashIdx(u), m && m.photo)}<span style="min-width:0;flex:1"><strong style="display:block;font-size:15px">${esc(authorName(u))}</strong><span class="tiny muted">${n} activité${n > 1 ? 's' : ''}</span></span></button>`; }).join('')
    : `<p class="small muted">Le classement apparaîtra avec les premières contributions.</p>`;
  if(!ST.uid){ $('#aMine').innerHTML = `<p style="font-family:var(--f-display);font-weight:700;font-size:18px">Mon activité</p><p class="small muted" style="margin-top:6px"><a href="#connexion">Connectez-vous</a> pour suivre votre activité.</p>`; return; }
  const mine = all.filter(i => i.uid === ST.uid), c = t => mine.filter(i => i.type === t).length;
  $('#aMine').innerHTML = `<p style="font-family:var(--f-display);font-weight:700;font-size:18px">Mon activité</p>
    ${S.me ? `<div style="display:flex;gap:12px;align-items:center;margin-top:12px">${avatar(S.me.nom, 0, S.me.photo, 'lg')}<div><p style="font-weight:600">${esc(S.me.nom)}</p><p class="tiny muted">Membre depuis ${esc(when(S.me.joined))}</p></div></div>` : `<p class="small muted" style="margin-top:6px">Vous n'avez pas encore de profil.</p>`}
    <div class="grid num" style="grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:14px">
      <div><b style="font-size:22px">${c('contribution')}</b><p class="tiny muted">contributions</p></div>
      <div><b style="font-size:22px">${S.myVotes.length}</b><p class="tiny muted">soutiens donnés</p></div>
      <div><b style="font-size:22px">${c('lien')}</b><p class="tiny muted">liens partagés</p></div>
      <div><b style="font-size:22px">${c('accompagnement')}</b><p class="tiny muted">propositions d'aide</p></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">${S.me ? `<button class="btn ghost" data-act="aperson" data-v="${esc(ST.uid)}">Voir mon fil</button><a class="btn ghost" href="#inscription">Mon profil</a>` : `<a class="btn primary" href="#inscription">Créer mon profil</a>`}</div>`;
}

/* ---------- Administration ---------- */
const STATUTS = {approuve:['Approuvé','green'], refuse:['Refusé','red'], complements:['Compléments demandés','yellow'], verifie:['Vérifié','green'], masque:['Masqué','red'], accepte:['Acceptée','green'], decline:['Déclinée','red'], annule:['Décision annulée',''], virement_recu:['Virement reçu','green'], role_attribue:['Rôle attribué','green'], role_suspendu:['Rôle suspendu','yellow'], role_termine:['Rôle terminé',''], role_actif:['Rôle réactivé','green'], role_retire:['Rôle retiré','red'], vote_ouvert:['Vote ouvert','green'], vote_clos:['Vote clôturé',''], vote_gagnant:['Projet retenu','green'], vote_supprime:['Vote supprimé','red'], demo_cree:['Démo créée',''], demo_supprime:['Démo supprimée',''], doc_retire:['Document retiré','red']};
const ACTION_LABEL = {approuve:'a approuvé', refuse:'a refusé', complements:'a demandé des compléments pour', verifie:'a vérifié', masque:'a masqué', accepte:'a accepté', decline:'a décliné', annule:'a annulé la décision sur', virement_recu:'a confirmé', demo_cree:'a créé', demo_supprime:'a supprimé', role_attribue:'a attribué', role_suspendu:'a suspendu', role_termine:'a clôturé', role_actif:'a réactivé', role_retire:'a retiré', vote_ouvert:'a ouvert', vote_clos:'a clôturé', vote_gagnant:'a désigné le projet retenu pour', vote_supprime:'a supprimé', doc_retire:'a retiré'};
const METHOD_LABEL = {mm:'Mobile Money', cb:'Carte bancaire', paypal:'PayPal', vir:'Virement'};
const DON_STATUT = {paye:['Payé','green'], en_attente:['En attente','yellow'], echec:['Échec','red'], demo:['Démo','']};
const modOf = k => MOD[k] || null;
function statutChip(k, pending){ const d = STATUTS[modStatus(k)]; return d ? `<span class="chip ${d[1]}" style="font-weight:600">${d[0]}</span>` : `<span class="chip" style="font-weight:600;background:var(--blue-soft);color:var(--blue-ink)">${pending || 'À traiter'}</span>`; }
function adminQueues(){
  const desc = (a,b) => String(b.at).localeCompare(String(a.at));
  const subs = SUBS.map(s => ({...s, key:'projet:' + s.id}));
  const aides = ENG.map(e => ({...e, key:'eng:' + e.id}));
  const profils = PROFILS.map(m => ({...m, key:'membre:' + m.uid}));
  const contenus = [...S.contribs.map(c => ({kind:'contrib', ...c, key:'contrib:' + c.id})), ...S.news.map(l => ({kind:'lien', ...l, key:'lien:' + l.id}))];
  const events = EVENTS.filter(e => e.uid).map(e => ({...e, key:'event:' + e.id, at:e.start}));
  [subs, aides, profils, contenus, events].forEach(l => l.sort(desc));
  const todo = (l, done) => l.filter(x => !done.includes(modStatus(x.key)));
  return {subs, aides, profils, contenus, events, todo:{events:todo(events, ['approuve','refuse','complements']), projets:subs.filter(x => { const st = modStatus(x.key); if(st !== 'complements') return !['approuve','refuse'].includes(st); const m = modOf(x.key), last = [...(x.reponses || []), ...(x.docs || [])].map(r => r.at).sort().pop(); return last && m && last > m.at; }), aides:todo(aides, ['accepte','decline']), profils:todo(profils, ['verifie','masque']), contenus:todo(contenus, ['approuve','masque'])}};
}
function vAdmin(){
  if(!ST.admin) return `<div class="wrap page-head" style="padding-bottom:88px"><p class="eyebrow">Administration</p><h1>Accès réservé</h1><p class="lead muted">${ST.status === 'loading' ? 'Vérification de vos droits…' : "Cet espace est réservé aux administrateurs de la plateforme."}</p><a class="btn primary" style="margin-top:20px" href="${ST.uid ? '#accueil' : '#connexion'}">${ST.uid ? "Retour à l'accueil" : 'Se connecter'}</a></div>`;
  return `<div class="wrap esp" style="padding-bottom:88px">
    <div class="panel esp-head ad-head" id="adHead"></div>
    <div class="esp-tabs" role="group" aria-label="Rubriques d'administration" id="adTabs"></div>
    <div id="adBody" style="margin-top:22px"></div>
  </div>`;
}
const adId = k => String(k).replace(/[^a-zA-Z0-9_-]/g, '_');
const ageJ = iso => { const t = Date.parse(iso); return isNaN(t) ? 0 : Math.floor((Date.now() - t) / 864e5); };
/* Toutes les tâches en attente, de la plus ancienne à la plus récente */
function adminTasks(){
  const Q = adminQueues(), T = Q.todo, out = [];
  const pname = id => { const p = PROJECTS.find(x => x.id === id); return p ? p.titre : 'un projet retiré'; };
  T.projets.forEach(x => { const rep = modStatus(x.key) === 'complements';
    out.push({type:'projets', label:'Projet', key:x.key, at: rep ? [...(x.reponses || []), ...(x.docs || [])].map(r => r.at).sort().pop() : x.at,
      titre:x.titre, sub:`${rep ? 'Réponse du porteur aux compléments demandés' : 'Nouveau projet proposé'} par ${authorName(x.uid)}${x.montant ? ' · ' + fcfa(x.montant) : ''}`,
      acts:[['mod','approuve','Approuver et publier','primary']]}); });
  T.events.forEach(x => out.push({type:'evenements', label:'Événement', key:x.key, at:x.at || x.start, titre:x.titre, sub:`Proposé par ${authorName(x.uid)} · ${evParts(x).jour}`, acts:[['mod','approuve', (ADSTATS && ADSTATS.zoom && ADSTATS.zoom.api) ? 'Publier avec Zoom' : 'Publier','primary']]}));
  T.aides.forEach(x => out.push({type:'aides', label:"Proposition d'aide", key:x.key, at:x.at, titre:`${authorName(x.uid)} → ${pname(x.projet)}`, sub:`${x.besoin}${x.format ? ' · ' + x.format : ''}`, acts:[['mod','accepte','Accepter','primary'],['mod','decline','Décliner','ghost']]}));
  T.profils.forEach(x => out.push({type:'profils', label:'Profil', key:x.key, at:x.joined, titre:x.nom, sub:[x.metier, x.ville || x.province, x.pays].filter(Boolean).join(' · '), acts:[['mod','verifie','Vérifier','primary'],['mod','masque','Masquer','ghost']]}));
  T.contenus.forEach(x => out.push({type:'contenus', label:x.kind === 'contrib' ? 'Commentaire' : 'Lien partagé', key:x.key, at:x.at, titre: x.kind === 'contrib' ? `« ${String(x.txt || '').slice(0, 110)}${String(x.txt || '').length > 110 ? '…' : ''} »` : x.titre, sub:`par ${authorName(x.uid)}${x.kind === 'lien' && x.url ? ' · ' + hostOf(x.url) : ''}`, acts:[['mod','approuve','Valider','primary'],['mod','masque','Masquer','ghost']]}));
  ((ADSTATS && ADSTATS.roles) || []).filter(r => r.suivi.etat === 'en_retard').forEach(r => out.push({type:'accomp', label:'Accompagnement en retard', key:'role:' + r.id, at:r.suivi.echeance || r.at, titre:`${r.nom} · ${roleLabel(r.role)}`, sub:`sur « ${r.projetTitre} » · rendez-vous de suivi attendu non tenu`, acts:[]}));
  SCRUTINS.filter(v => v.etat === 'clos' && !v.gagnant).forEach(v => out.push({type:'votes', label:'Vote clos', key:'scrutin:' + v.id, at:v.cloture, titre:v.titre, sub:`${v.participants} votant${v.participants > 1 ? 's' : ''} · désignez le projet retenu`, acts:[]}));
  ((ADSTATS && ADSTATS.donsListe) || []).filter(d => d.status === 'en_attente' && d.method === 'vir').forEach(d => out.push({type:'dons', label:'Virement', key:'don:' + d.id, at:d.created_at, titre:`${fcfa(d.amount)} pour « ${pname(d.project_id)} »`, sub:`${d.nom || 'Donateur'} · à confirmer dès réception sur le compte`, acts:[['donconfirm', d.id, 'Virement reçu','primary']]}));
  // Les décisions qui débloquent un porteur ou un donateur passent avant les vérifications courantes
  const PRIO = {projets:0, evenements:0, dons:0, aides:1, votes:1, accomp:1, profils:2, contenus:2};
  return out.sort((a,b) => (PRIO[a.type] - PRIO[b.type]) || String(a.at || '').localeCompare(String(b.at || '')));
}
const AD_TYPES = [['tout','Tout'],['projets','Projets'],['evenements','Événements'],['aides',"Propositions d'aide"],['profils','Profils'],['contenus','Contenus'],['accomp','Accompagnement'],['votes','Votes'],['dons','Virements']];
function adTaskRow(t){
  const j = ageJ(t.at), urgent = j >= 7;
  return `<li class="task${urgent ? ' late' : ''}">
    <div class="task-main"><p class="tiny task-meta"><span class="chip task-type">${esc(t.label)}</span> ${t.at ? `<span class="${urgent ? 'late-txt' : 'muted'}">${j >= 1 ? `en attente depuis ${j} jour${j > 1 ? 's' : ''}` : 'aujourd\'hui'}</span>` : ''}</p>
      <p class="task-title">${esc(t.titre)}</p><p class="small muted">${esc(t.sub)}</p></div>
    <div class="task-acts">${t.acts.map(([act, v, l, cls]) => act === 'mod' ? `<button class="btn sm ${cls}" data-act="mod" data-k="${esc(t.key)}" data-v="${v}">${l}</button>` : `<button class="btn sm ${cls}" data-act="${act}" data-v="${esc(v)}">${l}</button>`).join('')}
      <button class="btn sm ghost" data-act="adgo" data-v="${t.type}" data-k="${esc(t.key)}">${t.acts.length ? 'Examiner' : 'Ouvrir'} →</button></div>
  </li>`;
}
function adBord(tasks){
  const counts = {}; tasks.forEach(t => counts[t.type] = (counts[t.type] || 0) + 1);
  const f = counts[S.adinbox] || S.adinbox === 'tout' ? S.adinbox : 'tout';
  const list = tasks.filter(t => f === 'tout' || t.type === f), shown = list.slice(0, S.adlimit || 15);
  const d = (ADSTATS && ADSTATS.dons) || {payes:0,total:0,demo:0,attente:0}, pay = (ADSTATS && ADSTATS.payments) || {};
  const rdv = ((ADSTATS && ADSTATS.roles) || []).reduce((n, r) => n + r.suivis.filter(x => x.statut === 'prevu' && Date.parse(x.start) >= Date.now() && Date.parse(x.start) < Date.now() + 7 * 864e5).length, 0);
  const up = EVENTS.filter(e => e.publie && Date.parse(e.start) >= Date.now() && Date.parse(e.start) < Date.now() + 7 * 864e5);
  const kpi = (n, l, href, hint) => `<${href ? `a href="${href}"` : 'div'} class="panel stat">${`<b class="num">${n}</b><span>${l}</span>${hint ? `<span class="tiny muted">${hint}</span>` : ''}`}</${href ? 'a' : 'div'}>`;
  const ok = (on, a, b) => on ? `<span class="chip ok" style="font-weight:600">${a}</span>` : `<span class="chip yellow" style="font-weight:600">${b}</span>`;
  return `<div class="ad-bord"><div class="esp-stats ad-kpis">
      ${kpi((ADSTATS && ADSTATS.comptes) || 0, 'comptes créés', '', `${PROFILS.length} profils · ${PROFILS.filter(p => p.visible).length} sur la carte`)}
      ${kpi(PROJECTS.length, 'projets publiés', '#projets', `${PROJECTS.filter(p => p.dyn).length} proposés par des membres`)}
      ${kpi(fcfa(d.total), 'collectés', '', `${d.payes} don${d.payes > 1 ? 's' : ''} payé${d.payes > 1 ? 's' : ''}${d.attente ? ` · ${d.attente} en attente` : ''}`)}
      ${kpi(up.length + rdv, 'rendez-vous cette semaine', '', `${up.length} événement${up.length > 1 ? 's' : ''} · ${rdv} rendez-vous d'accompagnement`)}
    </div>
    <div class="ad-grid">
      <section class="panel inbox" aria-labelledby="inboxH">
        <div class="inbox-head"><h2 id="inboxH" style="font-size:22px">À traiter ${tasks.length ? `<span class="badge-n">${tasks.length}</span>` : ''}</h2><p class="small muted">Projets, événements et virements d'abord, puis les plus anciennes demandes. Celles qui attendent depuis plus de 7 jours sont signalées en rouge.</p></div>
        ${tasks.length ? `<div class="tabs inbox-filter" role="group" aria-label="Type de tâche">${AD_TYPES.filter(([k]) => k === 'tout' || counts[k]).map(([k,l]) => `<button class="tab" data-act="adinbox" data-v="${k}" aria-pressed="${f === k}">${l} <span class="tiny">${k === 'tout' ? tasks.length : counts[k]}</span></button>`).join('')}</div>
        ${['profils','contenus'].includes(f) ? `<div class="notice" style="margin-top:14px;display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between"><span class="small">Vous avez relu la liste ? Traitez-la en une fois.</span><button class="btn sm primary" data-act="adbulk" data-v="${f}">${f === 'profils' ? `Vérifier les ${list.length} profils` : `Valider les ${list.length} contenus`}</button></div>` : ''}
        <ul class="tasks">${shown.map(adTaskRow).join('')}</ul>
        ${list.length > shown.length ? `<button class="btn ghost" data-act="admore" style="margin:6px auto 0;display:flex">Afficher les ${list.length - shown.length} autres</button>` : ''}
        <p class="tiny muted" style="margin-top:12px">Pour refuser ou demander des compléments, cliquez sur « Examiner » : une note expliquant la décision est demandée.</p>`
        : `<div class="allgood" style="margin-top:12px"><strong>Tout est à jour.</strong><p class="small muted">Aucune demande en attente. Les nouveaux projets, événements, profils et contenus apparaîtront ici.</p></div>`}
      </section>
      <aside class="ad-side">
        <div class="panel" style="padding:20px"><p class="ad-h">Dernières décisions</p>
          <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">${JOURNAL.length ? JOURNAL.slice(0,5).map(m => `<p class="small"><strong>${esc(authorName(m.admin_id))}</strong> ${ACTION_LABEL[m.statut] || 'a traité'} ${describeKey(m.key)} <span class="tiny muted">· ${esc(when(m.at))}</span></p>`).join('') : "<p class=\"small muted\">Aucune décision pour l'instant.</p>"}</div>
          <button class="link" data-act="adtab" data-v="journal" style="background:none;border:none;cursor:pointer;padding-left:0;margin-top:8px">Voir tout le journal →</button></div>
        <div class="panel" style="padding:20px"><p class="ad-h">Services connectés</p>
          <dl class="kv" style="margin-top:10px">${Object.entries(METHOD_LABEL).map(([k,l]) => `<dt>${l}</dt><dd>${ok(pay[k], 'Actif', 'Mode démo')}</dd>`).join('')}<dt>Zoom (réunions)</dt><dd>${ok(ADSTATS && ADSTATS.zoom && ADSTATS.zoom.api, 'Actif', 'Non connecté')}</dd><dt>Zoom (présences)</dt><dd>${ok(ADSTATS && ADSTATS.zoom && ADSTATS.zoom.webhook, 'Actif', 'Non connecté')}</dd></dl>
          <p class="tiny muted" style="margin-top:10px">Un service passe en « Actif » dès que ses identifiants sont ajoutés chez l'hébergeur (voir le guide de mise en ligne).</p></div>
        <div class="panel" style="padding:20px;${ADSTATS && ADSTATS.demo ? 'border:2px solid var(--yellow)' : ''}"><p class="ad-h">Données de démonstration</p>
          ${ADSTATS && ADSTATS.demo ? `<p class="small" style="margin-top:8px"><strong>${ADSTATS.demo} profils fictifs</strong> sont en ligne avec leurs activités. Ils sont marqués « Fictif » sur le site.</p>
            <button class="btn danger sm" style="margin-top:12px" data-act="demodel">Supprimer les données de démonstration</button><p class="tiny muted" style="margin-top:8px">Les vrais membres, projets et dons ne sont pas touchés.</p>`
          : `<p class="small muted" style="margin-top:8px">Une vingtaine de profils fictifs avec des activités, pour voir le site avec de nombreux membres. Supprimables d'un clic.</p><button class="btn primary sm" style="margin-top:12px" data-act="demoadd">Créer les données de démonstration</button>`}</div>
      </aside>
    </div></div>`;
}
function decisionLine(k){ const m = modOf(k); return m ? `<p class="tiny muted">Décision : <strong style="color:var(--fg)">${esc((STATUTS[m.statut] || [m.statut])[0])}</strong> par ${esc(authorName(m.par))} · ${esc(when(m.at))}${m.note ? ` · « ${esc(m.note)} »` : ''}</p>` : ''; }
function adActions(k, btns){
  return `<div style="display:flex;flex-direction:column;gap:8px;margin-top:6px;border-top:1px solid var(--line);padding-top:12px">
    <label class="field">Note <span class="hint">facultative ; visible par le porteur pour un projet</span><textarea id="note-${esc(k)}" rows="2" maxlength="600">${esc((modOf(k) || {}).note || '')}</textarea></label>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${btns.map(([st, label, cls]) => `<button class="btn ${cls}" data-act="mod" data-k="${esc(k)}" data-v="${st}" ${modStatus(k) === st ? 'aria-pressed="true" disabled' : ''}>${label}</button>`).join('')}${modOf(k) ? `<button class="btn ghost" data-act="modundo" data-k="${esc(k)}">Annuler la décision</button>` : ''}</div>
  </div>`;
}
function adFilterBar(n, total){ return `<div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin-bottom:16px"><div class="tabs" role="group" aria-label="Filtre"><button class="tab" data-act="adfilter" data-v="todo" aria-pressed="${S.adfilter === 'todo'}">À traiter (${n})</button><button class="tab" data-act="adfilter" data-v="all" aria-pressed="${S.adfilter === 'all'}">Tout (${total})</button></div></div>`; }
const adEmpty = (t, d) => `<div class="empty"><strong>${t}</strong><p class="muted" style="margin-top:6px">${d}</p></div>`;
const gpsLink = g => g && isFinite(g.lat) ? `<a href="https://www.openstreetmap.org/?mlat=${+g.lat}&mlon=${+g.lng}#map=15/${+g.lat}/${+g.lng}" target="_blank" rel="noopener noreferrer">${+g.lat}, ${+g.lng}</a>` : '—';
function renderAdmin(){
  if(current !== 'admin') return;
  if(!$('#adBody')){ $('#app').innerHTML = vAdmin(); if(!$('#adBody')) return; }
  const notes = {}; document.querySelectorAll('#adBody textarea[id^="note-"]').forEach(t => notes[t.id] = t.value);
  const Q = adminQueues(), T = Q.todo, tasks = adminTasks(), late = tasks.filter(t => ageJ(t.at) >= 7).length;
  const nb = k => tasks.filter(t => t.type === k).length;
  const tabs = [['bord','Tableau de bord',tasks.length],['projets','Projets',nb('projets')],['evenements','Événements',nb('evenements')],['aides',"Propositions d'aide",nb('aides')],['profils','Profils',nb('profils')],['contenus','Contenus',nb('contenus')],['accomp','Accompagnement',nb('accomp')],['votes','Votes',nb('votes')],['dons','Dons',nb('dons')],['journal','Journal',0]];
  const hour = parseInt(new Intl.DateTimeFormat('fr-FR', {timeZone:TZ, hour:'numeric', hourCycle:'h23'}).format(new Date()), 10), nom = S.me && S.me.nom ? S.me.nom.split(' ')[0] : '';
  $('#adHead').innerHTML = `<div style="min-width:0"><p class="eyebrow">Administration</p><h1 style="font-size:clamp(26px,3.6vw,36px);margin-top:4px">${hour < 18 && hour >= 5 ? 'Bonjour' : 'Bonsoir'}${nom ? ' ' + esc(nom) : ''}</h1>
      <p class="muted" style="margin-top:6px">${tasks.length ? `<strong style="color:var(--fg)">${tasks.length} tâche${tasks.length > 1 ? 's' : ''} à traiter</strong>${late ? `, dont <strong class="late-txt">${late} en attente depuis plus de 7 jours</strong>` : ''}.` : 'Aucune tâche en attente : tout est à jour.'}</p></div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${tasks.length && S.adtab !== 'bord' ? `<button class="btn primary" data-act="adtab" data-v="bord">Voir les tâches</button>` : ''}<button class="btn ghost" data-act="adtab" data-v="votes">Ouvrir un vote</button><button class="btn ghost" data-act="adtab" data-v="accomp">Attribuer un rôle</button></div>`;
  $('#adTabs').innerHTML = tabs.map(([k,l,n]) => `<button class="tab" data-act="adtab" data-v="${k}" aria-pressed="${S.adtab === k}">${l}${n ? ` <span class="badge-n">${n}</span>` : ''}</button>`).join('');
  const pick = (all, todo) => S.adfilter === 'todo' ? todo : all;
  let h = '';
  if(S.adtab === 'bord') h = adBord(tasks);
  if(S.adtab === 'projets'){
    const list = pick(Q.subs, T.projets);
    h = adFilterBar(T.projets.length, Q.subs.length) + (list.length ? `<div style="display:flex;flex-direction:column;gap:14px">${list.map(s => { const c = CONTACTS[s.uid] || {};
      return `<article class="panel adcard" id="ad-${adId(s.key)}"><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-start"><div style="min-width:0"><p class="eyebrow">${esc(s.cat)} · ${esc(s.prov)}</p><h3 style="font-size:21px;margin-top:4px">${esc(s.titre)}</h3></div>${statutChip(s.key)}</div>
        <dl class="kv"><dt>Porteur</dt><dd>${esc(authorName(s.uid))}${c.email ? ` · <span style="user-select:all">${esc(c.email)}</span>` : ''}${c.tel ? ` · ${esc(c.tel)}` : ''}</dd><dt>Montant recherché</dt><dd class="num">${s.montant ? fcfa(s.montant) : 'non précisé'}</dd><dt>Compétences recherchées</dt><dd>${(s.skills || []).length ? s.skills.map(x => `<span class="chip blue">${esc(x)}</span>`).join(' ') : '—'}</dd><dt>Envoyé</dt><dd>${esc(when(s.at))}</dd></dl>
        <p style="white-space:pre-line;overflow-wrap:anywhere;background:var(--surface-2);border-radius:10px;padding:12px">${esc(s.desc)}</p>
        ${(s.reponses || []).map(r => `<p style="white-space:pre-line;overflow-wrap:anywhere;border-left:4px solid var(--yellow);background:var(--yellow-soft);border-radius:10px;padding:12px"><span class="tiny muted" style="display:block;margin-bottom:4px">Réponse du porteur · ${esc(when(r.at))}</span>${esc(r.texte)}</p>`).join('')}
        ${(s.docs || []).length ? `<div><p class="small" style="font-weight:700;margin-bottom:6px">Documents joints (${s.docs.length})</p>${docList(s.docs, true)}</div>` : ''}
        ${decisionLine(s.key)}
        ${adActions(s.key, [['approuve','Approuver et publier','primary'],['complements','Demander des compléments','ghost'],['refuse','Refuser','ghost']])}</article>`; }).join('')}</div>`
      : adEmpty(S.adfilter === 'todo' ? 'Aucun projet en attente.' : 'Aucun projet soumis.', 'Les projets proposés par les membres depuis la page Projets apparaissent ici. Une fois approuvés, ils sont publiés dans la liste des projets.'));
  }
  if(S.adtab === 'aides'){
    const list = pick(Q.aides, T.aides);
    h = adFilterBar(T.aides.length, Q.aides.length) + (list.length ? `<div style="display:flex;flex-direction:column;gap:14px">${list.map(a => { const p = PROJECTS.find(x => x.id === a.projet), m = PROFILS.find(x => x.uid === a.uid), c = CONTACTS[a.uid] || {}, msg = PROPS[a.id];
      return `<article class="panel adcard" id="ad-${adId(a.key)}"><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center"><div style="display:flex;gap:12px;align-items:center;min-width:0">${avatar(authorName(a.uid), hashIdx(a.uid), m && m.photo, 'lg')}<div style="min-width:0"><p style="font-weight:700">${esc(authorName(a.uid))}</p><p class="small muted">propose d'accompagner ${p ? `<a href="#projet-${esc(p.id)}">${esc(p.titre)}</a>` : 'un projet retiré'}</p></div></div>${statutChip(a.key)}</div>
        <dl class="kv"><dt>Besoin</dt><dd>${esc(a.besoin)}</dd><dt>Format</dt><dd>${esc(a.format || '—')}</dd><dt>Disponibilité</dt><dd>${esc(a.dispo || '—')}</dd><dt>Compétences</dt><dd>${m && m.skills.length ? m.skills.map(x => esc(x)).join(', ') : '—'}</dd><dt>Contact</dt><dd>${c.email ? `<span style="user-select:all">${esc(c.email)}</span>` : '—'}${c.tel ? ' · ' + esc(c.tel) : ''}</dd><dt>Reçue</dt><dd>${esc(when(a.at))}</dd></dl>
        ${msg ? `<p style="white-space:pre-line;overflow-wrap:anywhere;background:var(--surface-2);border-radius:10px;padding:12px"><span class="tiny muted" style="display:block;margin-bottom:4px">Message au porteur</span>${esc(msg)}</p>` : ''}
        ${decisionLine(a.key)}
        ${adActions(a.key, [['accepte','Accepter la proposition','primary'],['decline','Décliner','ghost']])}
        ${modStatus(a.key) === 'accepte' ? (((ADSTATS && ADSTATS.roles) || []).some(r => r.engagement === a.id) ? '<p class="small" style="color:var(--green);font-weight:600">Rôle attribué : suivi dans l\'onglet Accompagnement.</p>' : `<button class="btn blue" style="align-self:flex-start" data-act="roleassign" data-v="${esc(a.id)}">Attribuer un rôle sur ce projet</button>`) : ''}</article>`; }).join('')}</div>`
      : adEmpty(S.adfilter === 'todo' ? 'Aucune proposition en attente.' : "Aucune proposition d'aide.", "Les propositions faites depuis les fiches projet apparaissent ici. Une proposition déclinée disparaît de la fiche du projet et des activités."));
  }
  if(S.adtab === 'profils'){
    const list = pick(Q.profils, T.profils);
    h = adFilterBar(T.profils.length, Q.profils.length) + (list.length ? `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:14px">${list.map((m,i) => { const c = CONTACTS[m.uid] || {};
      return `<article class="panel adcard" id="ad-${adId(m.key)}"><div style="display:flex;gap:12px;align-items:center;justify-content:space-between"><div style="display:flex;gap:12px;align-items:center;min-width:0">${avatar(m.nom, i, m.photo, 'lg')}<div style="min-width:0"><p style="font-weight:700">${esc(m.nom)}</p><p class="small muted">${esc(m.metier)}${m.visible ? '' : ' · hors carte'}</p></div></div>${statutChip(m.key, 'À vérifier')}</div>
        <dl class="kv"><dt>Lieu</dt><dd>${esc([c.quartier, m.ville, m.province, m.pays].filter(Boolean).join(', '))}</dd><dt>Compétences</dt><dd>${m.skills.map(x => esc(x)).join(', ') || '—'}</dd><dt>E-mail</dt><dd>${c.email ? `<span style="user-select:all">${esc(c.email)}</span>` : '—'}</dd><dt>Téléphone</dt><dd>${esc(c.tel || '—')}</dd><dt>Point GPS</dt><dd>${gpsLink(c.gps)}</dd><dt>Inscrit</dt><dd>${esc(when(m.joined))}</dd></dl>
        ${decisionLine(m.key)}
        ${adActions(m.key, [['verifie','Marquer comme vérifié','primary'],['masque','Masquer de la carte','ghost']])}</article>`; }).join('')}</div>`
      : adEmpty(S.adfilter === 'todo' ? 'Aucun profil à vérifier.' : 'Aucun profil.', "Les profils des membres sont listés ici. Un profil vérifié porte un badge ; un profil masqué n'apparaît plus sur la carte ni dans les activités."));
  }
  if(S.adtab === 'contenus'){
    const list = pick(Q.contenus, T.contenus);
    h = adFilterBar(T.contenus.length, Q.contenus.length) + (list.length ? `<div style="display:flex;flex-direction:column;gap:14px">${list.map(x => { const m = PROFILS.find(y => y.uid === x.uid);
      return `<article class="panel adcard" id="ad-${adId(x.key)}"><div style="display:flex;flex-wrap:wrap;gap:12px;justify-content:space-between;align-items:center"><div style="display:flex;gap:12px;align-items:center;min-width:0">${avatar(authorName(x.uid), hashIdx(x.uid), m && m.photo)}<div style="min-width:0"><p style="font-weight:700">${esc(authorName(x.uid))}</p><p class="tiny muted">${x.kind === 'contrib' ? `Contribution · ${esc(x.type)}` : `Lien partagé · ${esc(x.cat)}`} · ${esc(when(x.at))}</p></div></div>${statutChip(x.key, 'À relire')}</div>
        ${x.kind === 'contrib' ? `<p style="white-space:pre-line;overflow-wrap:anywhere;background:var(--surface-2);border-radius:10px;padding:12px">${esc(x.txt)}</p>` : `<p style="overflow-wrap:anywhere;background:var(--surface-2);border-radius:10px;padding:12px"><strong>${esc(x.titre)}</strong><br>${/^https?:\/\//i.test(x.url || '') ? `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer nofollow">${esc(x.url)}</a>` : esc(x.url || '')}</p>`}
        ${decisionLine(x.key)}
        ${adActions(x.key, [['approuve','Valider','primary'],['masque','Masquer','ghost']])}</article>`; }).join('')}</div>`
      : adEmpty(S.adfilter === 'todo' ? 'Aucun contenu à relire.' : 'Aucun contenu publié.', "Les contributions aux événements et les liens d'actualité sont publiés tout de suite, puis relus ici. Un contenu masqué disparaît du site pour les membres."));
  }
  if(S.adtab === 'evenements'){
    const list = pick(Q.events, T.events), st = (ADSTATS && ADSTATS.evStats) || {}, z = (ADSTATS && ADSTATS.zoom) || {};
    const pubs = EVENTS.filter(e => e.publie).sort((a,b) => String(b.start).localeCompare(String(a.start)));
    h = `<h2 style="font-size:22px;margin-bottom:12px">Propositions des membres</h2>` + adFilterBar(T.events.length, Q.events.length) + (list.length ? `<div style="display:flex;flex-direction:column;gap:14px">${list.map(e => { const c = CONTACTS[e.uid] || {}, d = evParts(e);
      return `<article class="panel adcard" id="ad-${adId(e.key)}"><div style="display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:flex-start"><div style="min-width:0"><p class="eyebrow">${esc(e.type)} · ${esc(d.jour)} · ${esc(d.h)} – ${esc(d.fin)}</p><h3 style="font-size:21px;margin-top:4px"><a href="#evenement-${esc(e.id)}" style="text-decoration:none">${esc(e.titre)}</a></h3></div>${statutChip(e.key)}</div>
        <dl class="kv"><dt>Proposé par</dt><dd>${esc(authorName(e.uid))}${c.email ? ` · <span style="user-select:all">${esc(c.email)}</span>` : ''}${c.tel ? ` · ${esc(c.tel)}` : ''}</dd><dt>Intervenants</dt><dd>${esc(e.intervenants || '—')}</dd><dt>Durée</dt><dd>${e.duree} min</dd></dl>
        <p style="white-space:pre-line;overflow-wrap:anywhere;background:var(--surface-2);border-radius:10px;padding:12px">${esc(e.desc)}</p>
        ${decisionLine(e.key)}
        ${adActions(e.key, [['approuve', z.api ? 'Publier et créer la réunion Zoom' : 'Publier', 'primary'],['complements','Demander des compléments','ghost'],['refuse','Refuser','ghost']])}</article>`; }).join('')}</div>`
      : adEmpty(S.adfilter === 'todo' ? 'Aucun événement en attente.' : 'Aucun événement proposé.', 'Les événements proposés par les membres depuis la page Événements apparaissent ici. Une fois publiés, ils sont visibles de tous et les membres peuvent s\'inscrire.'));
    h += `<h2 style="font-size:22px;margin:36px 0 6px">Suivi des inscriptions et des connexions</h2>
      <p class="small muted" style="margin-bottom:14px">« Demandes de connexion » : clics sur « Rejoindre » par des membres connectés. « Connectés à Zoom » : participants signalés par Zoom${z.webhook ? '' : ' (nécessite le suivi Zoom, voir docs/ZOOM.md)'}.</p>
      ${pubs.length ? `<div class="panel tbl"><table><thead><tr><th>Date</th><th>Événement</th><th>Inscrits</th><th>Demandes de connexion</th><th>Connectés à Zoom</th><th>Salle en ligne</th><th><span class="sr">Actions</span></th></tr></thead><tbody>${pubs.map(e => { const x = st[e.id] || {}, d = evParts(e), state = evState(e);
        return `<tr><td class="num" style="white-space:nowrap">${esc(d.j)} ${esc(d.m)} · ${esc(d.h)}${state === 'direct' ? ' <span class="live" style="font-size:11px;padding:2px 8px"><i></i>DIRECT</span>' : ''}</td><td><a href="#evenement-${esc(e.id)}">${esc(e.titre)}</a></td><td class="num">${x.inscrits || 0}</td><td class="num">${x.demandes || 0}${x.demandeurs ? ` <span class="tiny muted">(${x.demandeurs} membre${x.demandeurs > 1 ? 's' : ''})</span>` : ''}</td><td class="num">${x.connexions || 0}${x.enLigne ? ` <span class="chip green" style="font-size:12px">${x.enLigne} en ligne</span>` : ''}</td><td>${x.zoom ? `<span class="chip green" style="font-weight:600">Zoom ${esc(x.zoom)}</span>${x.startUrl ? ` <a class="tiny" href="${esc(x.startUrl)}" target="_blank" rel="noopener noreferrer">Démarrer (hôte)</a>` : ''}` : x.lien ? '<span class="chip blue" style="font-weight:600">Lien manuel</span>' : '<span class="chip yellow" style="font-weight:600">Aucune</span>'}</td><td><button class="btn ghost" data-act="evdetail" data-v="${esc(e.id)}" aria-pressed="${S.evDetail === e.id}">${S.evDetail === e.id ? 'Fermer' : 'Détails'}</button></td></tr>
        ${S.evDetail === e.id ? `<tr><td colspan="7" style="background:var(--surface-2)">${evAdminDetail(e, x, z)}</td></tr>` : ''}`; }).join('')}</tbody></table></div>` : adEmpty('Aucun événement publié.', 'Les événements publiés et leurs statistiques apparaîtront ici.')}`;
  }
  if(S.adtab === 'accomp') h = adAccomp();
  if(S.adtab === 'votes') h = adVotes();
  if(S.adtab === 'dons'){
    const list = (ADSTATS && ADSTATS.donsListe) || [];
    h = list.length ? `<div class="panel tbl"><table><thead><tr><th>Date</th><th>Projet</th><th>Montant</th><th>Moyen</th><th>Donateur</th><th>Statut</th><th><span class="sr">Action</span></th></tr></thead><tbody>${list.map(d => { const p = PROJECTS.find(x => x.id === d.project_id), st = DON_STATUT[d.status] || [d.status,''];
      return `<tr><td class="num" style="white-space:nowrap">${esc(new Date(d.created_at).toLocaleString('fr-FR', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'}))}</td><td>${esc(p ? p.titre : d.project_id)}</td><td class="num" style="white-space:nowrap">${fcfa(d.amount)}</td><td>${esc(METHOD_LABEL[d.method] || d.method)}</td><td style="overflow-wrap:anywhere">${esc(d.nom || '')}${d.donor_email ? ` <span class="tiny muted">${esc(d.donor_email)}</span>` : ''}${d.donor_phone ? ` <span class="tiny muted">${esc(d.donor_phone)}</span>` : ''}${d.anonymous ? ' <span class="chip" style="font-size:12px">anonyme</span>' : ''}</td><td><span class="chip ${st[1]}" style="font-weight:600">${st[0]}</span></td><td>${d.status === 'en_attente' && d.method === 'vir' ? `<button class="btn ghost" data-act="donconfirm" data-v="${esc(d.id)}">Virement reçu</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div><p class="tiny muted" style="margin-top:10px">Les essais faits en mode démo ne figurent pas dans cette liste. Un virement est compté dans la collecte quand vous confirmez sa réception.</p>`
      : adEmpty('Aucun don pour l\'instant.', 'Les dons par Mobile Money, carte, PayPal ou virement apparaissent ici dès qu\'un moyen de paiement est activé.');
  }
  if(S.adtab === 'journal'){
    h = JOURNAL.length ? `<div class="panel tbl"><table><thead><tr><th>Date</th><th>Administrateur</th><th>Décision</th><th>Élément</th><th>Note</th></tr></thead><tbody>${JOURNAL.map(m => { const d = STATUTS[m.statut] || [m.statut, ''];
      return `<tr><td class="num" style="white-space:nowrap">${esc(new Date(m.at).toLocaleString('fr-FR', {day:'2-digit', month:'2-digit', year:'numeric', hour:'2-digit', minute:'2-digit'}))}</td><td>${esc(authorName(m.admin_id))}</td><td><span class="chip ${d[1]}" style="font-weight:600">${d[0]}</span></td><td>${describeKey(m.key)}</td><td class="muted" style="overflow-wrap:anywhere">${esc(m.note || '—')}</td></tr>`; }).join('')}</tbody></table></div>`
      : adEmpty('Le journal est vide.', 'Chaque approbation, refus, vérification ou masquage sera enregistré ici avec son auteur et sa date.');
  }
  $('#adBody').innerHTML = h;
  Object.entries(notes).forEach(([id, v]) => { const t = document.getElementById(id); if(t && v) t.value = v; });
}
async function loadEvDetail(id){
  try{ S.evDetailData = { id, ...(await api('GET', '/api/admin/events/' + encodeURIComponent(id))) }; }
  catch(e){ S.evDetailData = { id, error: errMsg(e) }; }
  renderAdmin();
}
function evAdminDetail(e, x, z){
  const D = S.evDetailData && S.evDetailData.id === e.id ? S.evDetailData : null;
  const fmt = iso => iso ? new Date(iso).toLocaleString('fr-FR', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'}) : '—';
  const list = (title, rows, empty) => `<div style="flex:1 1 280px;min-width:0"><p style="font-weight:700;margin-bottom:8px">${title}</p>${rows.length ? `<ul style="list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:14px;max-height:280px;overflow:auto">${rows.join('')}</ul>` : `<p class="small muted">${empty}</p>`}</div>`;
  return `<div style="display:flex;flex-direction:column;gap:16px;padding:8px 0">
    <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:flex-end">
      ${z.api && !x.zoom ? `<button class="btn primary" data-act="evzoom" data-v="${esc(e.id)}">Créer la réunion Zoom</button>` : ''}
      <label class="field" style="flex:1 1 320px">Lien de connexion manuel <span class="hint">Zoom, Google Meet, Teams… ; utilisé si aucune réunion Zoom n'est créée</span><input id="lien-${esc(e.id)}" type="url" placeholder="https://" value="${esc(x.lien || '')}"></label>
      <button class="btn ghost" data-act="evlink" data-v="${esc(e.id)}">Enregistrer le lien</button>
    </div>
    ${!D ? '<p class="small muted">Chargement du détail…</p>' : D.error ? `<p class="small muted">${esc(D.error)}</p>` : `<div style="display:flex;flex-wrap:wrap;gap:20px">
      ${list(`Inscrits (${D.inscrits.length})`, D.inscrits.map(r => `<li><strong>${esc(r.nom || 'Sans profil')}</strong> · <span style="user-select:all">${esc(r.email)}</span>${r.tel ? ' · ' + esc(r.tel) : ''} <span class="tiny muted">${esc(fmt(r.at))}</span></li>`), 'Aucun inscrit pour l\'instant.')}
      ${list(`Demandes de connexion (${D.demandes.length})`, D.demandes.map(r => `<li><strong>${esc(r.nom || r.email || 'Compte supprimé')}</strong> <span class="tiny muted">${esc(fmt(r.at))}</span></li>`), 'Personne n\'a encore cliqué sur « Rejoindre ».')}
      ${list(`Connectés à Zoom (${D.participants.length})`, D.participants.map(r => `<li><strong>${esc(r.nom || 'Participant')}</strong>${r.email ? ' · ' + esc(r.email) : ''} <span class="tiny muted">${esc(fmt(r.joined))} → ${r.left ? esc(fmt(r.left)) : '<span style="color:var(--green);font-weight:600">en ligne</span>'}</span></li>`), z.webhook ? 'Aucun participant signalé par Zoom.' : 'Le suivi Zoom n\'est pas activé (voir docs/ZOOM.md).')}
    </div>`}
  </div>`;
}
function describeKey(k){
  const i = k.indexOf(':'), type = k.slice(0, i), id = k.slice(i + 1);
  if(type === 'projet'){ const s = SUBS.find(x => x.id === id); return `le projet « ${esc(s ? s.titre : 'retiré')} »`; }
  if(type === 'eng'){ const e = ENG.find(x => x.id === id), p = e && PROJECTS.find(x => x.id === e.projet); return `la proposition d'aide de ${esc(e ? authorName(e.uid) : 'un membre')}${p ? ` pour « ${esc(p.titre)} »` : ''}`; }
  if(type === 'membre') return `le profil de ${esc(authorName(id))}`;
  if(type === 'contrib'){ const c = S.contribs.find(x => x.id === id); return `une contribution${c ? ' de ' + esc(authorName(c.uid)) : ''}`; }
  if(type === 'lien'){ const l = S.news.find(x => x.id === id); return `un lien${l ? ' partagé par ' + esc(authorName(l.uid)) : ''}`; }
  if(type === 'don') return 'un virement';
  if(type === 'doc') return 'un document de projet';
  if(type === 'demo') return 'les données de démonstration';
  if(type === 'scrutin'){ const v = SCRUTINS.find(x => x.id === id); return `le vote « ${esc(v ? v.titre : 'supprimé')} »`; }
  if(type === 'role'){ const r = ((ADSTATS && ADSTATS.roles) || []).find(x => x.id === id); return r ? `le rôle de ${esc(roleLabel(r.role).toLowerCase())} de ${esc(r.nom)} sur « ${esc(r.projetTitre)} »` : 'un rôle retiré'; }
  if(type === 'event'){ const e = EVENTS.find(x => x.id === id); return `l'événement « ${esc(e ? e.titre : 'retiré')} »`; }
  return esc(k);
}
async function decide(k, statut){
  const noteEl = document.getElementById('note-' + k), note = noteEl ? noteEl.value.trim() : '';
  if((statut === 'complements' || statut === 'refuse') && !note){ toast(statut === 'refuse' ? 'Indiquez dans la note le motif du refus.' : 'Précisez dans la note les compléments attendus.'); if(noteEl) noteEl.focus(); return; }
  try{
    const r = await api('POST', '/api/admin/moderation', { key:k, statut, note });
    await load();
    if(k.startsWith('event:') && statut === 'approuve'){ toast(r.zoom === 'cree' ? 'Événement publié et réunion Zoom créée.' : r.zoom === 'erreur' ? "Événement publié, mais Zoom n'a pas pu créer la réunion : réessayez depuis le suivi ou collez un lien." : 'Événement publié. Ajoutez un lien de connexion dans le suivi ci-dessous.'); return; }
    toast({approuve:k.startsWith('projet:') ? 'Projet approuvé et publié.' : 'Contenu validé.', refuse:'Projet refusé.', complements:'Demande de compléments enregistrée.', verifie:'Profil vérifié.', masque:'Élément masqué sur le site.', accepte:'Proposition acceptée.', decline:'Proposition déclinée.'}[statut] || 'Décision enregistrée.');
  }catch(e){ toast(errMsg(e)); }
}
async function undoDecision(k){
  try{ await api('DELETE', '/api/admin/moderation/' + encodeURIComponent(k)); await load(); toast("Décision annulée : l'élément revient dans la liste à traiter."); }
  catch(e){ toast(errMsg(e)); }
}

/* ---------- À propos ---------- */
function vApropos(){
  return `<div class="wrap" style="max-width:900px;padding-bottom:88px">
    <div class="page-head"><p class="eyebrow">À propos</p><h1>Une plateforme pour agir autrement</h1><p class="lead muted">Gabonais Autrement relie l'argent, le temps et les savoirs de la communauté à des projets concrets, partout au Gabon et dans la diaspora.</p></div>
    <div class="grid g2" style="margin-top:28px">
      ${[['Projets vérifiés','Identité du porteur, faisabilité et pièces justificatives contrôlées avant publication.'],
         ['Fonds sécurisés',"Dons encaissés par des prestataires de paiement agréés, débloqués par paliers sur justificatifs, rapport d'impact publié."],
         ['Données personnelles',"Visibilité sur la carte au choix du membre, localisation publique limitée à la ville. Coordonnées, quartier et point GPS ne sont visibles que des administrateurs, sauf si vous choisissez de partager e-mail et téléphone. Vous pouvez retirer votre profil ou supprimer votre compte à tout moment depuis « Mon compte »."],
         ['Charte et modération','Respect, bienveillance et exactitude : les contenus, contributions et documents sont relus par la modération, qui peut masquer tout contenu contraire à la charte.']
        ].map(([t,d]) => `<div class="panel" style="padding:22px"><strong style="font-family:var(--f-display);font-size:19px">${t}</strong><p class="muted" style="margin-top:6px">${d}</p></div>`).join('')}
    </div>
    <h2 style="font-size:28px;margin-top:48px">Qui fait quoi</h2>
    <div class="panel tbl" style="margin-top:16px"><table><thead><tr><th>Acteur</th><th>Rôle sur la plateforme</th></tr></thead><tbody>
      ${[['Porteur de projet','Publie le projet, ses besoins financiers et en compétences, puis rend compte.'],['Bénéficiaires',"Reçoivent l'accompagnement et témoignent de l'impact."],['Donateur','Finance un projet, ponctuellement ou chaque mois.'],['Accompagnateur','Met ses compétences au service des bénéficiaires.'],['Membre','Publie des contenus, des documents et des données, participe aux événements.'],['Partenaire','Co-finance, organise des événements, partage des données.'],['Modérateur','Vérifie projets et profils, valide les rapports, applique la charte.']].map(r => `<tr><td style="font-weight:600;white-space:nowrap">${r[0]}</td><td class="muted">${r[1]}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="panel" style="padding:24px;margin-top:32px;display:flex;flex-wrap:wrap;gap:16px;justify-content:space-between;align-items:center">
      <div><strong>Contact</strong><p class="muted small" style="margin-top:4px">${CONFIG.contact ? `Écrivez-nous : <a href="mailto:${esc(CONFIG.contact)}" style="color:var(--fg);font-weight:600">${esc(CONFIG.contact)}</a>` : 'Adresse de contact à venir.'}</p></div>
      <a class="btn primary" href="#inscription">Rejoindre la communauté</a>
    </div>
  </div>`;
}

/* ---------- Suivi d'un don ---------- */
function vDon(id){
  return `<div class="wrap auth"><div class="page-head"><p class="eyebrow">Merci</p><h1>Votre don</h1></div><div id="donBox" class="panel" style="padding:24px;margin-top:20px;border-radius:20px"><p class="muted">Vérification du paiement…</p></div></div>`;
}
async function renderDon(id, tries = 0){
  const box = $('#donBox'); if(!box) return;
  try{
    const d = await api('GET', '/api/donations/' + encodeURIComponent(id));
    const st = {paye:`<div class="notice">Paiement confirmé. Merci pour votre don de ${fcfa(d.amount)} à « ${esc(d.titre)} » !</div>`,
      en_attente:`<div class="notice warn">Paiement en cours de confirmation (${fcfa(d.amount)}${d.method === 'vir' ? ', virement à recevoir' : ''}). Cette page se met à jour toute seule.</div>`,
      echec:`<div class="notice err">Le paiement n'a pas abouti. Aucun montant n'a été prélevé.</div>`,
      demo:`<div class="notice warn">Mode démonstration : aucun paiement n'a été effectué.</div>`}[d.status] || '';
    box.innerHTML = st + `<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><a class="btn primary" href="#projet-${esc(d.projet)}">Retour au projet</a><a class="btn ghost" href="#projets">Autres projets</a></div>`;
    if(d.status === 'en_attente' && d.method !== 'vir' && tries < 20) setTimeout(() => { if(current === 'don-' + id) renderDon(id, tries + 1); }, 4000);
  }catch(e){ box.innerHTML = `<p class="muted">${esc(errMsg(e))}</p>`; }
}

/* ---------- Chargement des données ---------- */
S.myVotes = [];
let loading = null;
async function load(){
  if(loading) return loading;
  loading = (async () => {
    try{
      const b = await api('GET', '/api/bootstrap');
      ST.uid = b.me ? b.me.id : null; ST.email = b.me ? b.me.email : ''; ST.admin = !!(b.me && b.me.role === 'admin');
      PROJECTS = b.projects; EVENTS = b.events; EQUIPES = b.equipes || []; SCRUTINS = b.scrutins || []; FOLLOWS = b.follows || []; ABONNES = b.abonnes || {}; MEMBERS = b.members; ENG = b.engagements; MOD = b.moderation;
      S.contribs = b.contributions; S.news = b.links; S.names = b.names; S.myVotes = b.myVotes; S.evReg = b.evReg; S.mySubs = b.mySubs;
      S.me = b.profile; S.myContact = b.contact;
      S.espace = ST.uid ? await api('GET', '/api/espace').catch(() => S.espace) : null;
      if(ST.admin){
        const a = await api('GET', '/api/admin');
        SUBS = a.subs; CONTACTS = a.contacts; PROPS = a.props; PROFILS = a.profils; JOURNAL = a.journal; ADSTATS = a;
        a.profils.forEach(p => { S.names[p.uid] = p.nom; });
      }
      ST.status = 'ready';
    }catch(e){ ST.status = ST.status === 'ready' ? 'ready' : 'error'; if(e.status !== 401) console.warn(e); }
    setChrome(); refreshAll();
  })();
  try{ await loading; } finally { loading = null; }
}
function setChrome(){
  const el = $('#sync');
  el.textContent = ST.status === 'error' ? "Le serveur ne répond pas pour l'instant. Les données s'afficheront dès que la connexion sera rétablie." : '';
  el.hidden = !el.textContent;
  const demo = $('#demo'), ex = PROJECTS.some(p => p.exemple);
  const msgs = [];
  if(ex) msgs.push('Le Fonds Mbolo-Savoir est un vrai projet en préparation, les autres projets sont des exemples');
  if(EVENTS.some(e => e.exemple && e.publie)) msgs.push("les événements marqués « exemple » servent de démonstration");
  if(MEMBERS.some(m => m.demo)) msgs.push('les profils marqués « Fictif » sont des données de démonstration');
  if(!CONFIG.paymentLive) msgs.push('les dons sont en mode démonstration');
  demo.textContent = msgs.join(' · '); demo.hidden = !msgs.length;
  $('#navAdmin').hidden = !ST.admin;
  if(ST.admin && ADSTATS){ const n = adminTasks().length; $('#navAdmin').innerHTML = `Admin${n ? ` <span class="badge-n" aria-label="${n} tâches à traiter">${n}</span>` : ''}`; }
  $('#hLogin').hidden = !!ST.uid;
  $('#hJoin').textContent = ST.uid ? 'Mon espace' : 'Rejoindre';
  $('#hJoin').setAttribute('href', ST.uid ? '#compte' : '#inscription');
}
/* Garde les saisies non envoyées et les volets ouverts quand la page est redessinée */
const DIRTY = new Set(), TOGGLED = new Map();
document.addEventListener('click', e => { const sm = e.target.closest && e.target.closest('details[data-k] > summary'); if(sm){ const d = sm.parentElement; setTimeout(() => TOGGLED.set(d.dataset.k, d.open), 0); } });
function preserve(fn){
  const vals = {}; DIRTY.forEach(id => { const el = document.getElementById(id); if(el) vals[id] = el.value; });
  fn();
  TOGGLED.forEach((o, k) => { const d = document.querySelector(`details[data-k="${CSS.escape(k)}"]`); if(d) d.open = o; });
  Object.entries(vals).forEach(([id, v]) => { const el = document.getElementById(id); if(el) el.value = v; });
}
/* Met à jour la page affichée sans effacer une saisie en cours */
function refreshAll(){
  const h = current;
  if(!h) return;
  const typing = document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.closest('form');
  if(h === 'accueil'){ const y = window.scrollY; $('#app').innerHTML = vAccueil(); window.scrollTo(0, y); }
  if(h === 'competences') renderMembers();
  if(h === 'evenements' || h.startsWith('evenement-')){ if(typing) renderContribs(); else { const y = window.scrollY; route(true); window.scrollTo(0, y); } }
  if(h === 'mediatheque') renderMedia();
  if(h === 'activites') renderActivites();
  if(h.startsWith('membre-') && !typing){ const y = window.scrollY; route(true); window.scrollTo(0, y); }
  if(h === 'accueil' || h === 'compte'){}
  if(h === 'admin' && !typing) preserve(renderAdmin);
  if(h === 'projets'){ if($('#votesBox')){ const v = votesSection(); $('#votesBox').innerHTML = (v ? `<div class="sec-h psec" style="padding-bottom:0"><h2>Votes de la communauté</h2><p class="muted">Les membres inscrits choisissent les prochains projets financés.</p></div>` : '') + v; } renderPList(); if(!typing) preserve(renderMySubs); }
  if(h.startsWith('projet-')){
    const p = PROJECTS.find(x => x.id === h.slice(7));
    if(!$('#fundBox')){ if(!typing) route(true); }
    else if(p){ const ib = $('#pImgBox'); if(ib && ib.dataset.v !== p.image){ ib.dataset.v = p.image; ib.classList.toggle('has-img', !!p.image); ib.innerHTML = pimgArt(p,96,1); $('#pImgCtl').innerHTML = pimgCtl(p); } $('#pColl').textContent = fcfa(p.collecte); $('#pDon').textContent = p.donateurs; $('#pBar').innerHTML = bar(pct(p)); $('#pAcc').textContent = accCount(p); $('#accList').innerHTML = accListHTML(p); if($('#equipe')) $('#equipe').innerHTML = equipeHTML(p); if($('#docsBox')) $('#docsBox').innerHTML = docsBoxHTML(p); }
  }
  if(['inscription','connexion'].includes(h) && !S.insTouched && !typing) route(true);
  if(h === 'compte' && !typing){ const y = window.scrollY; preserve(() => route(true)); window.scrollTo(0, y); }
}

/* ---------- Routage ---------- */
const VIEWS = {accueil:vAccueil, projets:vProjets, competences:vCompetences, evenements:vEvenements, mediatheque:vMediatheque, activites:vActivites, inscription:vInscription, apropos:vApropos, admin:vAdmin, connexion:vConnexion, compte:vCompte};
const TITLES = {accueil:'', projets:'Projets', competences:'Compétences', evenements:'Événements', mediatheque:'Médiathèque', activites:'Activités', inscription:'Mon profil', apropos:'À propos', admin:'Administration', connexion:'Connexion', compte:'Mon espace'};
let current = '', pendingScroll = null;
function route(keepScroll){
  const h = decodeURIComponent((location.hash || '#accueil').slice(1));
  let v = h, html;
  if(h.startsWith('projet-')){ v = 'projets'; html = vProjet(h.slice(7)); }
  else if(h.startsWith('reinitialiser=')){ v = ''; html = vReset(h.slice(14)); }
  else if(h.startsWith('don-')){ v = 'projets'; html = vDon(h.slice(4)); }
  else if(h.startsWith('evenement-')){ v = 'evenements'; html = vEvenement(h.slice(10)); }
  else if(h.startsWith('membre-')){ v = 'competences'; html = vMembre(h.slice(7)); }
  else if(!VIEWS[h]){ v = 'accueil'; html = vAccueil(); }
  else html = VIEWS[h]();
  if(current !== h){ DIRTY.clear(); TOGGLED.clear(); S.insTouched = false; if(S.photoDraft && S.photoDraft.url) URL.revokeObjectURL(S.photoDraft.url); S.photoDraft = undefined; }
  const changed = current !== h;
  current = h;
  $('#app').innerHTML = html;
  if(h === 'projets'){ renderPList(); renderMySubs(); }
  if(h === 'competences') renderMembers();
  if(h === 'evenements' || h.startsWith('evenement-')) renderContribs();
  if(h === 'mediatheque') renderMedia();
  if(h === 'activites') renderActivites();
  if(h === 'admin') renderAdmin();
  setHH(); syncSubnav();
  if(h.startsWith('don-')) renderDon(h.slice(4));
  if(h.startsWith('projet-')) updatePayFields();
  const p = (h.startsWith('projet-') && PROJECTS.find(x => x.id === h.slice(7))) || (h.startsWith('evenement-') && EVENTS.find(x => x.id === h.slice(10))) || (h.startsWith('membre-') && (({nom}) => ({titre:nom}))(MEMBERS.find(x => x.uid === h.slice(7)) || {nom:'Membre'}));
  document.title = (p ? p.titre + ' · ' : TITLES[h] ? TITLES[h] + ' · ' : '') + 'Gabonais Autrement';
  document.querySelectorAll('nav.main a').forEach(a => a.getAttribute('href')==='#'+v ? a.setAttribute('aria-current','page') : a.removeAttribute('aria-current'));
  $('#nav').classList.remove('open'); $('#menuBtn').setAttribute('aria-expanded','false');
  if(changed && !keepScroll){
    if(pendingScroll){ const el = document.getElementById(pendingScroll); pendingScroll = null; if(el){ el.scrollIntoView(); return; } }
    window.scrollTo(0,0);
  }
}
window.addEventListener('hashchange', () => route());
function updatePayFields(){
  const m = (document.querySelector('input[name="pay"]:checked') || {}).value;
  if($('#phoneField')) $('#phoneField').hidden = m !== 'mm';
  const live = CONFIG.payments && CONFIG.payments[m];
  if($('#payNote')) $('#payNote').textContent = !live ? "Mode démonstration : ce moyen de paiement n'est pas encore activé, aucun paiement ne sera effectué."
    : m === 'vir' ? 'Les coordonnées bancaires s\'affichent après validation.' : m === 'paypal' ? 'Vous serez redirigé vers PayPal. Montant converti en euros (1 € = 655,957 FCFA).' : 'Vous serez redirigé vers la page de paiement sécurisée (Airtel Money, Moov Money ou carte).';
}

/* ---------- Interactions ---------- */
async function act(fn, okMsg){ try{ await fn(); await load(); if(okMsg) toast(okMsg); }catch(e){ toast(errMsg(e)); } }
document.addEventListener('click', e => {
  if(e.target.closest('#menuBtn')){ const n = $('#nav'); const o = n.classList.toggle('open'); $('#menuBtn').setAttribute('aria-expanded', o); return; }
  const t = e.target.closest('[data-act]'); if(!t) return;
  const v = t.dataset.v;
  switch(t.dataset.act){
    case 'pcat': S.cat = v; document.querySelectorAll('[data-act="pcat"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v===v)); renderPList(); break;
    case 'mskill': S.mq = v; if($('#mq')) $('#mq').value = v; renderMembers(); $('#mlist').scrollIntoView({behavior:'smooth', block:'start'}); break;
    case 'mprov': { S.mprov = S.mprov===v ? '' : v; const sel = $('#mprov'); if(sel) sel.value = S.mprov; renderMembers(); break; }
    case 'setmode':
      S.mode = v;
      if($('#fDon')){ e.preventDefault(); $('#fDon').hidden = v!=='don'; $('#fAcc').hidden = v!=='acc'; $('#contribOk').hidden = true; document.querySelectorAll('.seg button').forEach(b => b.setAttribute('aria-selected', b.dataset.v===v)); }
      break;
    case 'vote': if(location.hash==='#projets'){ e.preventDefault(); const el = $('#vote'); if(el) el.scrollIntoView({behavior:'smooth'}); } else pendingScroll = 'vote'; break;
    case 'scvote': if(writable()){ if(!S.me){ toast('Créez votre profil de membre pour voter.'); S.afterLogin = '#projets'; location.hash = '#inscription'; break; } act(() => api('POST', `/api/scrutins/${encodeURIComponent(t.dataset.k)}/vote`, { projet:v }), 'Votre vote est enregistré. Vous pouvez le changer jusqu\'à la clôture.'); } break;
    case 'scclose': if(confirmInline('sc' + v, 'Cliquez une seconde fois pour clôturer le vote maintenant.')) act(() => api('PUT', '/api/admin/scrutins/' + encodeURIComponent(v), { action:'cloturer' }), 'Vote clôturé : les résultats sont publics.'); break;
    case 'scwin': act(() => api('PUT', '/api/admin/scrutins/' + encodeURIComponent(t.dataset.k), { gagnant:v }), v ? 'Projet retenu : il est mis en avant sur le site.' : 'Désignation annulée.'); break;
    case 'scdel': if(confirmInline('scd' + v, 'Cliquez une seconde fois pour supprimer ce vote et toutes ses voix.')) act(() => api('DELETE', '/api/admin/scrutins/' + encodeURIComponent(v)), 'Vote supprimé.'); break;
    case 'pimgdel': if(confirmInline('pimg' + v, 'Cliquez une seconde fois pour retirer l\'image du projet.')) act(() => api('DELETE', `/api/projets/${encodeURIComponent(v)}/image`), 'Image retirée.'); break;
    case 'docdel': if(confirmInline('doc' + v, 'Cliquez une seconde fois pour retirer ce document.')) act(() => api('DELETE', '/api/documents/' + encodeURIComponent(v)), 'Document retiré.'); break;
    case 'propose': if(location.hash==='#projets'){ e.preventDefault(); $('#proposer').scrollIntoView({behavior:'smooth'}); } else pendingScroll = 'proposer'; break;
    case 'ncat': S.ncat = v; if(v) S.mtab = 'Actualités'; document.querySelectorAll('[data-act="mtab"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v===S.mtab)); renderMedia(); break;
    case 'mtab': S.mtab = v; if($('#mediaMain')){ document.querySelectorAll('[data-act="mtab"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v===v)); renderMedia(); } break;
    case 'vote': {
      if(!writable()) break;
      const c = S.contribs.find(x => x.id === v); if(c){ c.voted = !c.voted; c.votes += c.voted ? 1 : -1; renderContribs(); }
      act(() => api('POST', `/api/contributions/${encodeURIComponent(v)}/vote`));
      break; }
    case 'delc': if(confirmInline('c' + v)) act(() => api('DELETE', '/api/contributions/' + encodeURIComponent(v)), 'Contribution retirée.'); break;
    case 'dell': if(confirmInline('l' + v)) act(() => api('DELETE', '/api/links/' + encodeURIComponent(v)), 'Lien retiré.'); break;
    case 'delm': if(confirmInline('m' + v)) act(() => api('POST', `/api/admin/members/${encodeURIComponent(v)}/hide`), 'Profil retiré de la carte.'); break;
    case 'delme': removeProfile(); break;
    case 'donconfirm': if(confirmInline('d' + v, 'Cliquez une seconde fois pour confirmer la réception du virement.')) act(() => api('POST', `/api/admin/donations/${encodeURIComponent(v)}/confirm`), 'Virement confirmé : il est compté dans la collecte.'); break;
    case 'adtab': S.adtab = v; renderAdmin(); window.scrollTo(0, 0); break;
    case 'adinbox': S.adinbox = v; S.adlimit = 15; renderAdmin(); break;
    case 'adbulk': { const st = v === 'profils' ? 'verifie' : 'approuve', keys = adminTasks().filter(x => x.type === v).map(x => x.key);
      if(confirmInline('bulk' + v, `Cliquez une seconde fois pour ${v === 'profils' ? 'vérifier' : 'valider'} les ${keys.length} éléments.`)) act(async () => { for(const k of keys) await api('POST', '/api/admin/moderation', { key:k, statut:st, note:'' }); }, `${keys.length} éléments traités.`); break; }
    case 'admore': S.adlimit = (S.adlimit || 15) + 30; renderAdmin(); break;
    case 'adgo': { S.adtab = v; S.adfilter = 'todo'; renderAdmin(); const el = document.getElementById('ad-' + adId(t.dataset.k)); if(el){ el.scrollIntoView({behavior:'smooth', block:'start'}); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 2200); } else window.scrollTo(0, 0); break; }
    case 'adfilter': S.adfilter = v; renderAdmin(); break;
    case 'mod': decide(t.dataset.k, v); break;
    case 'modundo': undoDecision(t.dataset.k); break;
    case 'atype': S.atype = v; S.alimit = 40; document.querySelectorAll('[data-act="atype"]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v===v)); renderActivites(); break;
    case 'aperson': S.aperson = v; S.alimit = 40; renderActivites(); if($('#aFeed')) $('#aFeed').scrollIntoView({behavior:'smooth', block:'start'}); break;
    case 'amore': S.alimit += 40; renderActivites(); break;
    case 'logintab': S.loginTab = v; route(true); break;
    case 'logout': act(async () => { await api('POST', '/api/auth/logout'); location.hash = '#accueil'; }, 'Vous êtes déconnecté.'); break;
    case 'pwdshow': { const show = $('#iPwd').type === 'password'; ['#iPwd','#iPwd2'].forEach(s => { if($(s)) $(s).type = show ? 'text' : 'password'; }); t.setAttribute('aria-pressed', show); t.setAttribute('aria-label', show ? 'Masquer le mot de passe' : 'Afficher le mot de passe'); break; }
    case 'phdel': if(S.photoDraft && S.photoDraft.url) URL.revokeObjectURL(S.photoDraft.url); S.photoDraft = null; S.insTouched = true; updatePhotoField(); $('#phMsg').textContent = 'La photo sera retirée quand vous enregistrerez votre profil.'; break;
    case 'copy': navigator.clipboard.writeText(v).then(() => toast('Adresse copiée.')).catch(() => toast("Copie impossible : sélectionnez l'adresse sur la fiche.")); break;
    case 'evjoin': if(writable()){
      // Fenêtre ouverte tout de suite (sinon bloquée par le navigateur), puis dirigée vers la réunion
      const w = window.open('', '_blank');
      api('POST', `/api/events/${encodeURIComponent(v)}/join`).then(r => { if(w){ w.opener = null; w.location.href = r.url; } else location.href = r.url; load(); })
        .catch(err => { if(w) w.close(); toast(errMsg(err)); });
    } break;
    case 'delev': if(confirmInline('e' + v)) act(() => api('DELETE', '/api/events/' + encodeURIComponent(v)), 'Événement retiré.'); break;
    case 'propose-ev': if(location.hash === '#evenements'){ e.preventDefault(); $('#proposer-ev').scrollIntoView({behavior:'smooth'}); } else pendingScroll = 'proposer-ev'; break;
    case 'evdetail': S.evDetail = S.evDetail === v ? null : v; renderAdmin(); if(S.evDetail) loadEvDetail(v); break;
    case 'evzoom': act(() => api('POST', `/api/admin/events/${encodeURIComponent(v)}/zoom`), 'Réunion Zoom créée.'); break;
    case 'evlink': { const inp = document.getElementById('lien-' + v); act(() => api('POST', `/api/admin/events/${encodeURIComponent(v)}/link`, { lien: inp ? inp.value.trim() : '' }), 'Lien de connexion enregistré.'); break; }
    case 'evreg': if(writable()) act(async () => { const r = await api('POST', `/api/events/${encodeURIComponent(v)}/register`); toast(r.registered ? 'Inscription confirmée. Le lien de connexion vous sera envoyé.' : 'Inscription annulée.'); }); break;
    case 'roleassign': { const en = ENG.find(x => x.id === v); if(en){ const p = PROJECTS.find(x => x.id === en.projet), need = ((p && p.besoins) || []).find(b => b.c === en.besoin);
      S.roleDraft = { projet:en.projet, uid:en.uid, engagement:en.id, role:/mentor/i.test(en.besoin) ? 'mentor' : 'ressource', mission:en.besoin + (need ? ' · ' + need.d : ''), frequence:/mois|mensuel/i.test(need ? need.d : '') ? 'mensuel' : /semaine/i.test(need ? need.d : '') ? 'hebdo' : 'mensuel' };
      S.adtab = 'accomp'; renderAdmin(); window.scrollTo(0, 0); } break; }
    case 'etab': S.etab = v; if(current !== 'compte'){ location.hash = '#compte'; break; } route(true); { const el = $('#espTabs'); if(el && el.getBoundingClientRect().top < 0) el.scrollIntoView({block:'start'}); } break;
    case 'follow': if(!ST.uid){ toast('Connectez-vous pour suivre les activités des membres.'); S.afterLogin = location.hash; location.hash = '#connexion'; break; }
      { const on = FOLLOWS.includes(v); act(() => api(on ? 'DELETE' : 'POST', '/api/follows/' + encodeURIComponent(v)), on ? 'Vous ne suivez plus ce membre.' : `Vous suivez ${authorName(v)} : ses activités apparaissent sur l'accueil et dans votre espace.`); } break;
    case 'mfeed': S.mfeed = v; route(true); break;
    case 'hfeed': S.hfeed = v; { const y = window.scrollY; route(true); window.scrollTo(0, y); } break;
    case 'demoadd': act(() => api('POST', '/api/admin/demo'), 'Données de démonstration créées : parcourez le site pour les voir.'); break;
    case 'demodel': if(confirmInline('demodel', 'Cliquez une seconde fois pour supprimer tous les profils fictifs et leurs activités.')) act(() => api('DELETE', '/api/admin/demo'), 'Données de démonstration supprimées.'); break;
    case 'goto': { const el = document.getElementById(v); if(el) el.scrollIntoView({behavior:'smooth', block:'start'}); break; }
    case 'roledraftx': S.roleDraft = null; renderAdmin(); break;
    case 'rfilter': S.rfilter = v; renderAdmin(); break;
    case 'roledetail': S.roleDetail = S.roleDetail === v ? null : v; renderAdmin(); break;
    case 'rolest': act(() => api('PUT', '/api/admin/roles/' + encodeURIComponent(t.dataset.k), { statut:v }), {actif:'Rôle réactivé.', suspendu:'Rôle suspendu.', termine:'Rôle marqué comme terminé.'}[v]); break;
    case 'roledel': if(confirmInline('r' + v, 'Cliquez une seconde fois pour retirer ce rôle et son historique de rendez-vous.')) act(() => api('DELETE', '/api/admin/roles/' + encodeURIComponent(v)), 'Rôle retiré.'); break;
    case 'svconfirm': act(() => api('POST', `/api/suivis/${encodeURIComponent(v)}/confirm`), 'Merci : le rendez-vous est confirmé.'); break;
    case 'svdel': if(confirmInline('s' + v, 'Cliquez une seconde fois pour supprimer ce rendez-vous.')) act(() => api('DELETE', '/api/suivis/' + encodeURIComponent(v)), 'Rendez-vous supprimé.'); break;
    case 'contact': toast(ST.uid ? "Ce membre n'a pas rendu ses coordonnées publiques. L'équipe peut vous mettre en relation : écrivez-nous depuis la page À propos." : 'Connectez-vous pour contacter un membre.'); break;
  }
});
document.addEventListener('keydown', e => { if((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('g[role="button"][data-act]')){ e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', {bubbles:true})); } });
document.addEventListener('input', e => {
  if(e.target.id && e.target.closest && e.target.closest('#app form') && !e.target.closest('#fIns')) DIRTY.add(e.target.id);
  if(e.target.closest && e.target.closest('#fIns')) S.insTouched = true;
  if(e.target.id==='iPwd' || e.target.id==='iPwd2') updatePwd();
  if(e.target.id==='pq'){ S.q = e.target.value; renderPList(); }
  if(e.target.id==='mq'){ S.mq = e.target.value; renderMembers(); }
  if(e.target.id==='espq' && $('#espRes')){ S.espq = e.target.value; $('#espRes').innerHTML = espSearchHTML(e.target.value); }
  if(e.target.id==='amtOther'){ const n = parseInt(e.target.value,10); if(n>0){ S.amount = n; document.querySelectorAll('input[name="amt"]').forEach(r => r.checked = false); $('#donBtn').textContent = `Donner ${nf.format(n)} FCFA`; } }
});
document.addEventListener('change', e => {
  if(e.target.id==='aPerson'){ S.aperson = e.target.value; S.alimit = 40; renderActivites(); return; }
  if(e.target.id==='pImgFile'){ pickProjectImage(e.target); return; }
  if(e.target.id==='iPhoto'){ const f = e.target.files && e.target.files[0]; e.target.value = ''; if(f) pickPhoto(f); return; }
  const id = e.target.id;
  if(id && e.target.closest('#app form') && !e.target.closest('#fIns')) DIRTY.add(id);
  if(id==='rProjet'){ S.rprojet = e.target.value; renderAdmin(); }
  if(id==='mtype'){ S.mtype = e.target.value; renderMembers(); }
  if(id==='pprov'){ S.prov = e.target.value; renderPList(); }
  if(id==='mprov'){ S.mprov = e.target.value; renderMembers(); }
  if(id==='mdispo'){ S.mdispo = e.target.value; renderMembers(); }
  if(e.target.name==='amt'){ S.amount = +e.target.value; $('#amtOther').value = ''; $('#donBtn').textContent = `Donner ${nf.format(S.amount)} FCFA`; }
  if(e.target.name==='pay') updatePayFields();
});
/* Envoie le donateur vers le portail du prestataire (formulaire POST) */
function postForm(action, fields){
  const f = document.createElement('form'); f.method = 'POST'; f.action = action;
  Object.entries(fields).forEach(([k, v]) => { const i = document.createElement('input'); i.type = 'hidden'; i.name = k; i.value = v; f.appendChild(i); });
  document.body.appendChild(f); f.submit();
}
document.addEventListener('submit', async e => {
  e.preventDefault();
  const f = e.target, btn = f.querySelector('button[type="submit"]');
  const busy = on => { if(btn) btn.disabled = on; };
  if(f.id==='fDon'){
    const method = (f.querySelector('input[name="pay"]:checked') || {}).value || 'mm';
    busy(true);
    try{
      const r = await api('POST', '/api/donations', { projet:f.dataset.id, amount:S.amount, method, phone: $('#donPhone') ? $('#donPhone').value : '', email: $('#donMail') ? $('#donMail').value : '', anonymous: $('#anon').checked });
      if(r.form){ postForm(r.form.action, r.form.fields); return; }
      if(r.redirectUrl){ location.href = r.redirectUrl; return; }
      const ok = $('#contribOk'); ok.hidden = false;
      if(r.instructions){ const i = r.instructions;
        ok.innerHTML = `Merci ! Pour finaliser votre don de ${fcfa(S.amount)}, faites un virement :<br><strong>${esc(i.titulaire)}</strong>${i.banque ? ' · ' + esc(i.banque) : ''}<br>IBAN : <span style="user-select:all">${esc(i.iban)}</span>${i.bic ? `<br>BIC : ${esc(i.bic)}` : ''}<br>Référence à indiquer : <strong style="user-select:all">${esc(i.reference)}</strong><br><span class="tiny">Votre don sera compté dès réception par l'équipe.</span>`;
      } else ok.innerHTML = `Merci ! Votre intention de don de ${fcfa(S.amount)} est enregistrée. <strong>Mode démonstration :</strong> aucun paiement n'a été effectué, car ce moyen de paiement n'est pas encore activé.`;
      busy(false);
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.id==='fAcc'){
    if(!writable()) return;
    if(!S.me){ toast('Créez votre profil pour proposer votre aide : il sera joint à votre proposition.'); S.afterLogin = location.hash; location.hash = '#inscription'; return; }
    busy(true);
    const besoin = $('#accNeed').value;
    try{
      await api('POST', '/api/engagements', { projet:f.dataset.id, besoin, format:$('#accFmt').value, dispo:$('#accDispo').value, message:$('#accMsg').value });
      f.reset(); await load();
      const ok = $('#contribOk'); if(ok){ ok.hidden = false; ok.innerHTML = `Merci ! Votre proposition pour « ${esc(besoin)} » est enregistrée. Elle apparaît dans les <a href="#activites">activités de la communauté</a> ; l'équipe transmet votre message au porteur du projet.`; }
      toast("Proposition d'aide enregistrée.");
    }catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fProp'){
    if(!writable()) return;
    if(!S.me){ toast('Créez votre profil avant de proposer un projet : il sert de fiche porteur.'); S.afterLogin = '#projets'; location.hash = '#inscription'; return; }
    busy(true);
    const titre = $('#prTitre').value.trim();
    try{
      await api('POST', '/api/submissions', { titre, cat:$('#prCat').value, province:$('#prProv').value, montant:$('#prMont').value, desc:$('#prDesc').value, skills:$('#prSkills').value });
      f.reset(); await load();
      $('#propOk').hidden = false; $('#propOk').textContent = `« ${titre} » est envoyé à l'équipe de modération. Vous suivrez sa validation ci-dessous.`;
      toast('Projet envoyé pour vérification.');
    }catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fIns') saveProfile(f);
  if(f.dataset.form === 'subrep'){
    const k = f.dataset.id, txt = $('#srTxt-' + k).value.trim(), files = [...$('#srFiles-' + k).files];
    if(!txt && !files.length){ toast('Écrivez une réponse ou joignez au moins un document.'); return; }
    busy(true);
    try{
      const n = files.length ? await uploadDocs('c-' + k, files) : 0;
      if(txt) await api('POST', `/api/submissions/${encodeURIComponent(k)}/reponse`, { texte:txt });
      f.querySelectorAll('[id]').forEach(el => DIRTY.delete(el.id)); f.reset();
      await load(); toast(`Réponse envoyée à l'équipe${n ? ` avec ${n} document${n > 1 ? 's' : ''}` : ''}.`);
    }catch(err){ toast(errMsg(err)); await load(); }
    busy(false);
  }
  if(f.dataset.form === 'docs'){
    const files = [...f.querySelector('input[type=file]').files];
    busy(true);
    try{ const n = await uploadDocs(f.dataset.pid, files); f.reset(); await load(); if(n) toast(`${n} document${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''}.`); }
    catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.dataset.form === 'scrutin'){
    const projets = [...f.querySelectorAll('input[name="scp"]:checked')].map(i => i.value);
    if(projets.length < 2){ toast('Choisissez au moins 2 projets.'); return; }
    const ouv = $('#scOuv').value ? new Date($('#scOuv').value) : null, clo = new Date($('#scClo').value);
    busy(true);
    try{
      await api('POST', '/api/admin/scrutins', { titre:$('#scTitre').value, desc:$('#scDesc').value, projets, ouverture: ouv ? ouv.toISOString() : '', cloture: isNaN(clo) ? '' : clo.toISOString(), anciens:$('#scAnc').checked });
      f.querySelectorAll('[id]').forEach(el => DIRTY.delete(el.id)); const d = f.closest('details'); if(d){ d.open = false; if(d.dataset.k) TOGGLED.set(d.dataset.k, false); }
      await load(); toast('Vote ouvert. Il apparaît en haut de la page Projets et sur l\'accueil.');
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  const clearDirty = () => f.querySelectorAll('[id]').forEach(el => DIRTY.delete(el.id));
  if(f.dataset.form === 'role'){
    busy(true);
    try{
      await api('POST', '/api/admin/roles', { projet:$('#rlProjet').value, uid:$('#rlUid').value, role:$('#rlRole').value, benef:$('#rlBenef').value, mission:$('#rlMission').value,
        frequence:$('#rlFreq').value, montant:$('#rlMont').value, debut:$('#rlDebut').value, fin:$('#rlFin').value, engagement:(S.roleDraft && S.roleDraft.engagement) || '' });
      clearDirty(); S.roleDraft = null; const d = f.closest('details'); if(d){ d.open = false; if(d.dataset.k) TOGGLED.set(d.dataset.k, false); }
      await load(); toast('Rôle attribué. Le membre le retrouve dans « Mon espace ».');
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.dataset.form === 'suivi'){
    const k = f.dataset.role, start = new Date($('#svs-' + k).value);
    if(isNaN(start)){ toast("Indiquez la date et l'heure du rendez-vous."); return; }
    busy(true);
    try{
      const r = await api('POST', `/api/roles/${encodeURIComponent(k)}/suivis`, { start:start.toISOString(), duree:+$('#svd-' + k).value, format:$('#svf-' + k).value, objet:$('#svo-' + k).value, lien:$('#svl-' + k).value.trim(), cr:$('#svc-' + k).value });
      clearDirty(); const d = f.closest('details'); if(d){ d.open = false; if(d.dataset.k) TOGGLED.set(d.dataset.k, false); }
      await load(); toast(start.getTime() < Date.now() - 3600e3 ? 'Échange enregistré comme tenu.' : "Rendez-vous enregistré. L'autre participant est prévenu.");
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.dataset.form === 'cr'){
    const k = f.dataset.id;
    busy(true);
    try{ await api('PUT', '/api/suivis/' + encodeURIComponent(k), { statut:$('#crst-' + k).value, cr:$('#crtx-' + k).value }); clearDirty(); const d = f.closest('details'); if(d){ d.open = false; if(d.dataset.k) TOGGLED.set(d.dataset.k, false); } await load(); toast('Rendez-vous mis à jour.'); }
    catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.id==='fContrib'){
    if(!writable()) return;
    busy(true);
    try{ await api('POST', '/api/contributions', { ev:f.dataset.ev, type:f.querySelector('input[name="ctype"]:checked').value, txt:$('#cTxt').value }); f.reset(); await load(); toast('Contribution publiée.'); }
    catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fEvent'){
    if(!writable()) return;
    if(!S.me){ toast('Créez votre profil avant de proposer un événement.'); S.afterLogin = '#evenements'; location.hash = '#inscription'; return; }
    const start = new Date($('#evStart').value);
    if(isNaN(start)){ toast("Indiquez la date et l'heure de début."); return; }
    busy(true);
    try{
      await api('POST', '/api/events', { titre:$('#evTitre').value, type:$('#evType').value, start:start.toISOString(), duree:+$('#evDuree').value, intervenants:$('#evInter').value, desc:$('#evDesc').value });
      f.reset(); await load(); toast("Événement envoyé pour validation. Vous le suivez dans « Mes événements proposés ».");
      const el = $('#proposer-ev'); if(el) el.scrollIntoView({behavior:'smooth'});
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.id==='fNews'){
    if(!writable()) return;
    const url = $('#nUrl').value.trim();
    if(!/^https?:\/\//i.test(url)){ toast("L'adresse doit commencer par https:// ou http://"); return; }
    busy(true);
    try{ await api('POST', '/api/links', { titre:$('#nTitre').value, url, cat:$('#nCat').value }); f.reset(); await load(); toast("Lien partagé dans le fil."); }
    catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fLogin'){
    busy(true);
    try{
      await api('POST', '/api/auth/login', { email:$('#lgMail').value, password:$('#lgPwd').value });
      await load(); toast('Bienvenue !');
      const next = S.afterLogin; S.afterLogin = null;
      location.hash = next && next !== '#connexion' ? next : (S.me ? '#activites' : '#inscription');
    }catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.id==='fForgot'){
    busy(true);
    try{ await api('POST', '/api/auth/forgot', { email:$('#fgMail').value }); $('#authOk').hidden = false; $('#authOk').textContent = "Si un compte existe avec cette adresse, un e-mail vient de lui être envoyé. Pensez à regarder dans les courriers indésirables."; }
    catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fReset'){
    const pwd = checkPwd(); if(!pwd) return;
    busy(true);
    try{ await api('POST', '/api/auth/reset', { token:f.dataset.token, password:pwd }); await load(); toast('Mot de passe enregistré. Vous êtes connecté.'); location.hash = '#compte'; }
    catch(err){ toast(errMsg(err)); busy(false); }
  }
  if(f.id==='fPwd'){
    const pwd = checkPwd(); if(!pwd) return;
    busy(true);
    try{ await api('POST', '/api/auth/password', { current:$('#cpOld').value, next:pwd }); f.reset(); updatePwd(); toast('Mot de passe changé.'); }
    catch(err){ toast(errMsg(err)); }
    busy(false);
  }
  if(f.id==='fDelAcc'){
    if(!confirmInline('delacc', 'Cliquez une seconde fois sur « Supprimer définitivement » pour confirmer.')) return;
    busy(true);
    try{ await api('DELETE', '/api/account', { password:$('#daPwd').value }); await load(); location.hash = '#accueil'; toast('Votre compte a été supprimé.'); }
    catch(err){ toast(errMsg(err)); busy(false); }
  }
});

/* ---------- Démarrage ---------- */
(async () => {
  try{
    const c = await api('GET', '/api/content');
    ({PROVINCES, DISPO, ROLES, FREQUENCES, PROFIL_TYPES, EVENT_TYPES, MEDIA, DOCS, DATA, CONTRIB_TYPES, NEWS_CATS} = c);
    CONFIG = { zoom: c.zoom, paymentLive: c.paymentLive, payments: c.payments || {}, mailConfigured: c.mailConfigured, contact: c.contact || '' };
  }catch(e){ ST.status = 'error'; }
  route();
  await load();
  // Actualisation régulière quand la page est visible
  setInterval(() => { if(document.visibilityState === 'visible' && !S.insTouched) load(); }, 30000);
  document.addEventListener('visibilitychange', () => { if(document.visibilityState === 'visible') load(); });
})();
