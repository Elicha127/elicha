// Envoie un événement au serveur sans bloquer la navigation (sendBeacon).
// Utilisé pour les pages vues, les clics sur les projets, le chat, etc.

export function track(type, meta = '') {
  const payload = {
    type,
    meta,
    path: location.pathname,
    ref: document.referrer,
    lang: navigator.language,
    w: innerWidth,
  };
  try {
    navigator.sendBeacon('/api/track', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
  } catch {
    // navigateur trop ancien ou requête bloquée : on abandonne silencieusement
  }
}
