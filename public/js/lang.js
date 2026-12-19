import { storage } from './storage.js';

const LANG_KEY = 'lang';
const DEFAULT_LANG = 'en'; // le site s'affiche en anglais par défaut

export function getLang() {
  return storage.get(LANG_KEY) || DEFAULT_LANG;
}

/** Change la langue et recharge la page pour que tout le contenu suive. */
export function setLang(lang) {
  storage.set(LANG_KEY, lang);
  location.reload();
}

export function toggleLang() {
  setLang(getLang() === 'en' ? 'fr' : 'en');
}
