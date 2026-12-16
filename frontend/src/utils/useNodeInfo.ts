import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { NodeInfo } from '../api/types';

let cached: Promise<NodeInfo> | null = null;

/** Ce serveur est-il la plateforme en ligne ou le serveur local d'une école ? (chargé une seule fois) */
export function useNodeInfo(): NodeInfo | null {
  const [info, setInfo] = useState<NodeInfo | null>(null);
  useEffect(() => {
    cached ??= api.get<NodeInfo>('/api/public/node').catch(() => {
      cached = null;
      return { mode: 'CLOUD', nodeId: 0 } as NodeInfo;
    });
    let alive = true;
    cached.then((i) => { if (alive) setInfo(i); });
    return () => { alive = false; };
  }, []);
  return info;
}
