import { useSyncExternalStore } from 'react';
import { serverUrl } from './server';
import type { ApiError } from './types';

let token: string | null = null;
export const setToken = (t: string | null) => { token = t; };

/** Appelé quand le serveur répond 401 (session de 24 h terminée). */
let onUnauthorized: () => void = () => {};
export const setUnauthorizedHandler = (fn: () => void) => { onUnauthorized = fn; };

/** Le serveur a-t-il répondu au dernier appel ? Affiche ou retire le bandeau « hors connexion ». */
let online = true;
const listeners = new Set<() => void>();
function setOnline(v: boolean) {
  if (v === online) return;
  online = v;
  listeners.forEach((l) => l());
}
export const useOnline = () => useSyncExternalStore(
  (l) => { listeners.add(l); return () => listeners.delete(l); }, () => online, () => true);

export class HttpError extends Error implements ApiError {
  constructor(public status: number, message: string, public fieldErrors?: Record<string, string>) { super(message); }
}
/** Pas de réponse du serveur : on garde ce que le téléphone a déjà. */
export const isOffline = (e: unknown) => e instanceof HttpError && (e.status === 0 || e.status >= 502);
export const messageOf = (e: unknown, fallback = 'Une erreur est survenue') => (e instanceof Error ? e.message : fallback);

async function request<T>(method: string, path: string, body?: unknown, timeout = 20_000): Promise<T> {
  const headers: Record<string, string> = {};
  const sent = token;
  if (sent) headers.Authorization = `Bearer ${sent}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';

  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), timeout);
  let status: number;
  let text: string;
  try {
    const res = await fetch(serverUrl() + path, {
      method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal: abort.signal,
    });
    status = res.status;
    text = status === 204 ? '' : await res.text();
  } catch {
    setOnline(false);
    throw new HttpError(0, 'Impossible de joindre le serveur. Vérifie ta connexion Internet.');
  } finally { clearTimeout(timer); }
  setOnline(status < 502);

  let data: any;
  try { data = text ? JSON.parse(text) : undefined; } catch { /* réponse qui n'est pas du JSON */ }
  if (status >= 200 && status < 300) {
    if (text && data === undefined) throw new HttpError(500, "Cette adresse ne répond pas comme un serveur NANYA SCHOOL.");
    return data as T;
  }
  // Une réponse tardive d'une ancienne session ne doit pas fermer la nouvelle.
  if (status === 401 && sent && sent === token) onUnauthorized();
  const message = status === 401 && !sent ? 'Email ou mot de passe incorrect' : data?.message ?? `Erreur ${status}`;
  throw new HttpError(status, message, data?.fieldErrors);
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown, timeout?: number) => request<T>('POST', path, body, timeout),
  put: <T>(path: string, body?: unknown) => request<T>('PUT', path, body),
  patch: <T>(path: string, body?: unknown) => request<T>('PATCH', path, body),
  del: (path: string) => request<void>('DELETE', path),
};
