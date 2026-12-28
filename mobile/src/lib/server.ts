import Constants from 'expo-constants';
import { store } from './storage';

/**
 * Adresse du serveur, dans cet ordre :
 * 1. celle saisie dans l'application (« Adresse du serveur », utile pour le serveur local d'une école) ;
 * 2. EXPO_PUBLIC_API_URL (fichier .env ou eas.json), pour l'application distribuée ;
 * 3. pendant le développement : l'ordinateur qui a lancé `npm start`, port 8080.
 */
const KEY = 'nanya.server';
const trim = (u: string) => u.trim().replace(/\/+$/, '');

function defaultUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) return trim(process.env.EXPO_PUBLIC_API_URL);
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host || 'localhost'}:8080`;
}

let custom: string | null = null;
export const loadServer = async () => { custom = await store.get<string>(KEY); };
export const serverUrl = () => custom ?? defaultUrl();
export const isCustomServer = () => custom !== null;

export async function setServer(url: string | null) {
  custom = url ? trim(url) : null;
  if (custom) await store.set(KEY, custom); else await store.del(KEY);
}

/** Accepte « 192.168.1.20:8080 » comme « https://ecole.tg ». */
export function parseServer(text: string): string | null {
  const t = trim(text);
  const url = /^https?:\/\//i.test(t) ? t : `${/^(\d+\.|localhost)/.test(t) ? 'http' : 'https'}://${t}`;
  return /^https?:\/\/[a-z0-9.-]+(:\d+)?(\/[^\s?#]*)?$/i.test(url) ? url : null;
}

/** Adresse du site web, où se trouvent les schémas des leçons (/cours/...). */
export function siteUrl() {
  if (!custom && process.env.EXPO_PUBLIC_SITE_URL) return trim(process.env.EXPO_PUBLIC_SITE_URL);
  return serverUrl().replace(/:8080$/, ':5173');
}
