import type { Level } from '../api/types';

const SERIES: Record<string, string[]> = { '2ND': ['A4', 'CD'], '1ER': ['A4', 'C', 'D'], TLE: ['A4', 'C', 'D'] };

/** Séries proposées pour un niveau (vide avant le lycée). Même liste que Series.java côté serveur. */
export const seriesOf = (levels: Level[], levelId?: number | string) =>
  SERIES[levels.find((l) => String(l.id) === String(levelId))?.code ?? ''] ?? [];
