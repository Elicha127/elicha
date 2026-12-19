// Enrobage de localStorage : certains navigateurs le bloquent (mode privé, cookies désactivés).
// On échoue silencieusement plutôt que de casser la page.

export const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // stockage indisponible : le réglage ne sera simplement pas mémorisé
    }
  },
};
