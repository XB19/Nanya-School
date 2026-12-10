import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { FinanceSettings } from '../api/types';

let cache: FinanceSettings | null = null;

/** Paramètres financiers (devise…), chargés une seule fois. */
export function useFinanceSettings() {
  const [settings, setSettings] = useState<FinanceSettings>(cache ?? { currency: 'FCFA', gatewayName: 'Aucune', gatewayAvailable: false });
  useEffect(() => {
    if (cache) return;
    api.get<FinanceSettings>('/api/finance/settings').then((s) => { cache = s; setSettings(s); }).catch(() => {});
  }, []);
  return settings;
}
