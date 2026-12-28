import { Platform } from 'react-native';
import { siteUrl } from './server';
import { store } from './storage';

const ready = new Map<string, string>();
const isSvg = (src: string) => /\.svg($|\?)/i.test(src);
export const absolute = (src: string) => (src.startsWith('/') ? siteUrl() + src : src);
export const imagesOf = (markdown: string) =>
  [...markdown.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)].map((m) => m[1]).filter(isSvg);

/** Schéma d'une leçon : lu une fois sur le site, puis gardé sur le téléphone. */
export async function loadSvg(src: string): Promise<string> {
  const known = ready.get(src) ?? await store.get<string>(`svg:${src}`);
  if (known) { ready.set(src, known); return known; }
  const res = await fetch(absolute(src));
  const xml = await res.text();
  if (!res.ok || !xml.includes('<svg')) throw new Error('Schéma indisponible');
  // « Arial, sans-serif » n'existe pas sur téléphone : on laisse la police du système.
  const clean = Platform.OS === 'web' ? xml : xml.replace(/ font-family="[^"]*"/g, '');
  ready.set(src, clean);
  await store.set(`svg:${src}`, clean);
  return clean;
}

/** Largeur / hauteur du dessin. */
export function ratioOf(xml: string) {
  const box = xml.match(/viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
  return box ? Number(box[1]) / Number(box[2]) : 1.6;
}
