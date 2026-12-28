import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { api, isOffline, messageOf } from './api';
import { store } from './storage';

/**
 * Copie des dernières données reçues, rangée par utilisateur : l'écran s'affiche tout de suite,
 * même sans Internet, puis se met à jour avec le serveur.
 */
let owner = 0;
export const setCacheOwner = (userId: number | null) => { owner = userId ?? 0; };
const key = (path: string) => `cache:${owner}:${path}`;
export const cache = {
  get: <T>(path: string) => store.get<T>(key(path)),
  set: (path: string, v: unknown) => store.set(key(path), v),
  del: (path: string) => store.del(key(path)),
};

/** Va chercher et garde une copie ; sans réponse du serveur, rend la copie. */
export async function getCached<T>(path: string): Promise<T> {
  try {
    const v = await api.get<T>(path);
    await cache.set(path, v);
    return v;
  } catch (e) {
    const old = isOffline(e) ? await cache.get<T>(path) : null;
    if (old !== null) return old;
    throw e;
  }
}

export interface Loaded<T> {
  data: T | null; loading: boolean; refreshing: boolean; error: string | null;
  reload: () => Promise<void>; setData: (v: T) => void;
}

/** Données d'un écran, relues à chaque retour sur l'écran ou dans l'application. */
export function useApi<T>(path: string | null): Loaded<T> {
  const [state, setState] = useState<{ path: string | null; data: T | null; error: string | null; busy: boolean }>(
    { path: null, data: null, error: null, busy: true });
  const [refreshing, setRefreshing] = useState(false);
  const run = useRef(0);
  const asked = useRef<string | null>(null);

  const load = useCallback(async () => {
    if (!path) return;
    asked.current = path;
    const id = ++run.current;
    const mine = () => id === run.current;
    let fresh = false;
    const old = cache.get<T>(path).then((v) => {
      if (v !== null && !fresh && mine()) setState((s) => (s.path === path && s.data ? s : { path, data: v, error: null, busy: true }));
      return v;
    });
    try {
      const v = await api.get<T>(path);
      fresh = true;
      if (!mine()) return;
      setState({ path, data: v, error: null, busy: false });
      await cache.set(path, v);
    } catch (e) {
      const v = await old;
      if (!mine()) return;
      if (isOffline(e) && v !== null) { setState({ path, data: v, error: null, busy: false }); return; }
      if (!isOffline(e)) await cache.del(path);
      setState({
        path, data: null, busy: false,
        error: isOffline(e) ? "Pas de connexion, et cette page n'a pas encore été enregistrée sur ce téléphone." : messageOf(e),
      });
    }
  }, [path]);

  useFocusEffect(useCallback(() => {
    load();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') load(); });
    return () => sub.remove();
  }, [load]));
  useEffect(() => () => { run.current++; }, []);
  // Filet de sécurité : sur le web, juste après la connexion, l'écran peut s'afficher sans recevoir le « focus ».
  useEffect(() => {
    const t = setTimeout(() => { if (path && asked.current !== path) load(); }, 100);
    return () => clearTimeout(t);
  }, [path, load]);

  const reload = useCallback(async () => {
    setRefreshing(true);
    try { await load(); } finally { setRefreshing(false); }
  }, [load]);
  const setData = useCallback((v: T) => {
    if (!path) return;
    run.current++;
    setState({ path, data: v, error: null, busy: false });
    cache.set(path, v);
  }, [path]);

  const current = state.path === path;
  const data = current ? state.data : null;
  const error = current ? state.error : null;
  return { data, error, loading: path !== null && !data && !error, refreshing, reload, setData };
}
