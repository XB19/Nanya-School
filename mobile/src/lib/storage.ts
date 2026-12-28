import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Petites données sensibles (jeton) : coffre du téléphone, ou stockage du navigateur en version web. */
export const secure = {
  get: async (k: string) => {
    try { return Platform.OS === 'web' ? localStorage.getItem(k) : await SecureStore.getItemAsync(k); } catch { return null; }
  },
  set: async (k: string, v: string) => {
    if (Platform.OS === 'web') localStorage.setItem(k, v); else await SecureStore.setItemAsync(k, v);
  },
  del: async (k: string) => {
    try { if (Platform.OS === 'web') localStorage.removeItem(k); else await SecureStore.deleteItemAsync(k); } catch { /* déjà vide */ }
  },
};

export const store = {
  get: async <T>(k: string): Promise<T | null> => {
    try { const v = await AsyncStorage.getItem(k); return v ? (JSON.parse(v) as T) : null; } catch { return null; }
  },
  /** Renvoie faux si la mémoire du téléphone est pleine. */
  set: async (k: string, v: unknown) => {
    try { await AsyncStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; }
  },
  del: async (k: string) => { try { await AsyncStorage.removeItem(k); } catch { /* déjà vide */ } },
  /** Efface tout ce qui commence par l'un de ces préfixes. */
  clear: async (...prefixes: string[]) => {
    try {
      const keys = await AsyncStorage.getAllKeys();
      await AsyncStorage.multiRemove(keys.filter((k) => prefixes.some((p) => k.startsWith(p))));
    } catch { /* rien à effacer */ }
  },
};
