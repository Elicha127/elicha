// Petits utilitaires partagés : réponses JSON, hachage, signature de session, limites de débit.

const enc = new TextEncoder();

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });

const hex = buf => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');

export async function sha256(text) {
  return hex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
}

/** IP → identifiant de visiteur : l'adresse n'est jamais stockée en clair. */
export async function visitorId(ip, salt) {
  return (await sha256((salt || 'change-me') + ip)).slice(0, 16);
}

/** Comparaison à temps constant (on compare les empreintes, donc toujours la même longueur). */
export async function safeEqual(a, b) {
  const [ha, hb] = await Promise.all([sha256(String(a)), sha256(String(b))]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}

async function hmac(secret, message) {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, enc.encode(message)));
}

/** Jeton de session signé : "expiration.signature". Rien n'est stocké côté serveur. */
export async function signSession(secret, ttlMs) {
  const exp = String(Date.now() + ttlMs);
  return `${exp}.${await hmac(secret, exp)}`;
}

export async function verifySession(secret, token) {
  if (!secret || !token) return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmac(secret, exp));
}

export function readCookie(request, name) {
  const match = (request.headers.get('Cookie') || '').match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : '';
}

// ── Limites de débit (stockées dans D1, donc partagées entre toutes les instances) ──

/** Enregistre un appel et renvoie true si la clé dépasse `max` appels sur `windowMs`. */
export async function isRateLimited(db, key, max, windowMs) {
  const now = Date.now();
  const [, count] = await db.batch([
    db.prepare('INSERT INTO rate (k, t) VALUES (?, ?)').bind(key, now),
    db.prepare('SELECT COUNT(*) AS c FROM rate WHERE k = ? AND t > ?').bind(key, now - windowMs),
  ]);
  if (Math.random() < 0.02) await db.prepare('DELETE FROM rate WHERE t < ?').bind(now - 86_400_000).run();
  return count.results[0].c > max;
}

export async function countRecent(db, key, windowMs) {
  const row = await db.prepare('SELECT COUNT(*) AS c FROM rate WHERE k = ? AND t > ?').bind(key, Date.now() - windowMs).first();
  return row?.c || 0;
}

export const clearKey = (db, key) => db.prepare('DELETE FROM rate WHERE k = ?').bind(key).run();

// ── Schéma de la base ────────────────────────────────────────
// Les tables sont créées automatiquement au premier appel (CREATE ... IF NOT EXISTS ne touche pas aux données).
// schema.sql contient la même chose, pour qui préfère l'exécuter à la main.
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS events (
    id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, v TEXT NOT NULL, type TEXT NOT NULL,
    path TEXT, ref TEXT, lang TEXT, w INTEGER, meta TEXT, dev TEXT,
    country TEXT, cc TEXT, city TEXT, lat REAL, lon REAL, d TEXT, net TEXT, src TEXT)`,
  'CREATE INDEX IF NOT EXISTS events_t ON events (t)',
  `CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER NOT NULL, n TEXT, e TEXT, ty TEXT, b TEXT, m TEXT, mail TEXT)`,
  'CREATE TABLE IF NOT EXISTS rate (k TEXT NOT NULL, t INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS rate_k_t ON rate (k, t)',
];

let schemaReady = null;
export function ensureSchema(db) {
  schemaReady ||= db
    .batch(SCHEMA.map(sql => db.prepare(sql)))
    // base créée avant l'ajout de la colonne « mail » : on l'ajoute (l'erreur « existe déjà » est ignorée)
    .then(() => db.prepare('ALTER TABLE messages ADD COLUMN mail TEXT').run().catch(() => {}))
    // suivi par appareil : mêmes ajouts pour la table des visites, sans toucher à l'historique
    .then(async () => {
      for (const column of ['d', 'net', 'src']) {
        await db.prepare(`ALTER TABLE events ADD COLUMN ${column} TEXT`).run().catch(() => {});
      }
    })
    .catch(error => {
    schemaReady = null; // on réessaiera à la prochaine requête
    throw error;
  });
  return schemaReady;
}