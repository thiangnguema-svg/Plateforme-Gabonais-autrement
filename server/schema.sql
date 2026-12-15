-- Schéma de la base Gabonais Autrement (PostgreSQL)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'membre',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE TABLE IF NOT EXISTS photos (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Profil public (carte des compétences)
CREATE TABLE IF NOT EXISTS profiles (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  nom TEXT NOT NULL,
  metier TEXT NOT NULL DEFAULT '',
  skills JSONB NOT NULL DEFAULT '[]',
  province TEXT NOT NULL DEFAULT '',
  ville TEXT NOT NULL DEFAULT '',
  pays TEXT NOT NULL DEFAULT '',
  dispo JSONB NOT NULL DEFAULT '[]',
  visible BOOLEAN NOT NULL DEFAULT true,
  partage BOOLEAN NOT NULL DEFAULT false,
  photo_id TEXT,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Coordonnées privées (visibles des administrateurs, et des membres si partage = true)
CREATE TABLE IF NOT EXISTS contacts (
  user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  email TEXT NOT NULL DEFAULT '',
  tel TEXT NOT NULL DEFAULT '',
  quartier TEXT NOT NULL DEFAULT '',
  gps_lat DOUBLE PRECISION,
  gps_lng DOUBLE PRECISION,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS projects (
  id TEXT PRIMARY KEY,
  data JSONB NOT NULL,
  base_collecte BIGINT NOT NULL DEFAULT 0,
  base_donateurs INTEGER NOT NULL DEFAULT 0,
  submission_id TEXT,
  position INTEGER NOT NULL DEFAULT 1000,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS submissions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  titre TEXT NOT NULL,
  cat TEXT NOT NULL DEFAULT '',
  province TEXT NOT NULL DEFAULT '',
  montant BIGINT NOT NULL DEFAULT 0,
  descr TEXT NOT NULL DEFAULT '',
  skills JSONB NOT NULL DEFAULT '[]',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS engagements (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  besoin TEXT NOT NULL DEFAULT '',
  format TEXT NOT NULL DEFAULT '',
  dispo TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS contributions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  type TEXT NOT NULL,
  txt TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS votes (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  contribution_id TEXT NOT NULL REFERENCES contributions(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, contribution_id)
);
CREATE TABLE IF NOT EXISTS links (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  cat TEXT NOT NULL DEFAULT '',
  titre TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS event_registrations (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  event_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, event_id)
);
-- Décision de modération en cours pour chaque élément (clé type:id)
CREATE TABLE IF NOT EXISTS moderation (
  key TEXT PRIMARY KEY,
  type TEXT NOT NULL,
  statut TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  admin_id TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Journal complet des décisions (y compris les annulations)
CREATE TABLE IF NOT EXISTS moderation_log (
  id BIGSERIAL PRIMARY KEY,
  key TEXT NOT NULL,
  statut TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  admin_id TEXT,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  amount BIGINT NOT NULL,
  method TEXT NOT NULL,
  anonymous BOOLEAN NOT NULL DEFAULT false,
  donor_email TEXT NOT NULL DEFAULT '',
  donor_phone TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'demo',
  provider TEXT NOT NULL DEFAULT 'demo',
  provider_ref TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  paid_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS donations_project ON donations(project_id, status);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
-- Événements (proposés par les membres ou par l'équipe) ; publiés après validation (clé de modération event:<id>)
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  titre TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT '',
  descr TEXT NOT NULL DEFAULT '',
  intervenants TEXT NOT NULL DEFAULT '',
  starts_at TIMESTAMPTZ NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 90,
  seed BOOLEAN NOT NULL DEFAULT false,
  exemple BOOLEAN NOT NULL DEFAULT false,
  data JSONB NOT NULL DEFAULT '{}',
  lien TEXT NOT NULL DEFAULT '',
  zoom_meeting_id TEXT,
  zoom_join_url TEXT,
  zoom_start_url TEXT,
  zoom_password TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Chaque clic sur « Rejoindre » (demande de connexion)
CREATE TABLE IF NOT EXISTS event_joins (
  id BIGSERIAL PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  event_id TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Participants réellement connectés, signalés par Zoom
CREATE TABLE IF NOT EXISTS zoom_participants (
  id BIGSERIAL PRIMARY KEY,
  event_id TEXT NOT NULL,
  participant_uuid TEXT NOT NULL DEFAULT '',
  user_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  joined_at TIMESTAMPTZ,
  left_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS event_joins_ev ON event_joins(event_id);
CREATE INDEX IF NOT EXISTS zoom_participants_ev ON zoom_participants(event_id);
-- Type de profil : porteur de projet ou bénéficiaire, accompagnateur, ou les deux
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS profil_type TEXT NOT NULL DEFAULT '';
-- Rôles attribués par l'administration sur un projet (mentor, personne ressource, donateur, bénéficiaire, porteur)
CREATE TABLE IF NOT EXISTS project_roles (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  mission TEXT NOT NULL DEFAULT '',
  beneficiary_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  frequence TEXT NOT NULL DEFAULT 'aucune',
  montant BIGINT NOT NULL DEFAULT 0,
  debut TEXT NOT NULL,
  fin TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'actif',
  engagement_id TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Rendez-vous de suivi (entretiens de mentorat, points d'étape) et leurs comptes rendus
CREATE TABLE IF NOT EXISTS suivis (
  id TEXT PRIMARY KEY,
  role_id TEXT NOT NULL REFERENCES project_roles(id) ON DELETE CASCADE,
  starts_at TIMESTAMPTZ NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 60,
  format TEXT NOT NULL DEFAULT '',
  objet TEXT NOT NULL DEFAULT '',
  lien TEXT NOT NULL DEFAULT '',
  statut TEXT NOT NULL DEFAULT 'prevu',
  compte_rendu TEXT NOT NULL DEFAULT '',
  created_by TEXT,
  maj_par TEXT,
  confirme_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_roles_user ON project_roles(user_id);
CREATE INDEX IF NOT EXISTS project_roles_benef ON project_roles(beneficiary_id);
CREATE INDEX IF NOT EXISTS suivis_role ON suivis(role_id);
-- Documents d'un projet (pièces jointes du porteur, réponses aux demandes de compléments, documents de l'équipe)
-- Publics dès que le projet est publié ; avant, visibles du porteur et des administrateurs.
CREATE TABLE IF NOT EXISTS project_docs (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  submission_id TEXT,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  titre TEXT NOT NULL DEFAULT '',
  nom TEXT NOT NULL,
  mime TEXT NOT NULL,
  taille INTEGER NOT NULL,
  data BYTEA NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS project_docs_project ON project_docs(project_id);
-- Réponses écrites du porteur aux demandes de compléments
CREATE TABLE IF NOT EXISTS submission_responses (
  id TEXT PRIMARY KEY,
  submission_id TEXT NOT NULL REFERENCES submissions(id) ON DELETE CASCADE,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  texte TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- Votes de la communauté sur une sélection de projets
CREATE TABLE IF NOT EXISTS scrutins (
  id TEXT PRIMARY KEY,
  titre TEXT NOT NULL,
  descr TEXT NOT NULL DEFAULT '',
  projets JSONB NOT NULL DEFAULT '[]',
  ouverture TIMESTAMPTZ NOT NULL,
  cloture TIMESTAMPTZ NOT NULL,
  anciens_seulement BOOLEAN NOT NULL DEFAULT true,
  gagnant TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS scrutin_votes (
  scrutin_id TEXT NOT NULL REFERENCES scrutins(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id TEXT NOT NULL,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (scrutin_id, user_id)
);
-- Abonnements : un membre suit les activités d'un autre membre
CREATE TABLE IF NOT EXISTS follows (
  follower_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  followed_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (follower_id, followed_id)
);
CREATE INDEX IF NOT EXISTS follows_followed ON follows(followed_id);
-- Comptes fictifs de démonstration (supprimables d'un coup depuis l'administration)
ALTER TABLE users ADD COLUMN IF NOT EXISTS demo BOOLEAN NOT NULL DEFAULT false;
-- Image d'illustration d'un projet (miniature des cartes et bandeau de la fiche), choisie par le porteur ou l'équipe
CREATE TABLE IF NOT EXISTS project_images (
  project_id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
  mime TEXT NOT NULL,
  data BYTEA NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
