import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Option } from '../components/Filters';

/** Filtres gardés dans l'adresse : on les retrouve en revenant sur la page. */
export function useUrlFilters<K extends string>(keys: readonly K[]) {
  const [params, setParams] = useSearchParams();
  const read = () => Object.fromEntries(keys.map((k) => [k, params.get(k) ?? ''])) as Record<K, string>;
  const [filters, setFilters] = useState(read);
  const written = useRef(JSON.stringify(filters));
  const url = JSON.stringify(read());

  useEffect(() => {
    if (url !== written.current) { written.current = url; setFilters(JSON.parse(url)); }
  }, [url]);
  useEffect(() => {
    const now = JSON.stringify(filters);
    if (now === written.current) return;
    const t = window.setTimeout(() => {
      written.current = now;
      setParams(Object.entries<string>(filters).filter(([, v]) => v), { replace: true });
    }, 250);
    return () => window.clearTimeout(t);
  }, [filters, setParams]);

  const set = (k: K, v: string) => setFilters((f) => ({ ...f, [k]: v }));
  const clear = () => setFilters(Object.fromEntries(keys.map((k) => [k, ''])) as Record<K, string>);
  return { filters, set, clear, active: Object.values<string>(filters).some(Boolean) };
}

/** Range les éléments par groupe, dans l'ordre donné par `rank`. */
export function groupBy<T>(items: T[], name: (x: T) => string, rank: (x: T) => number) {
  const groups = new Map<string, { name: string; rank: number; items: T[] }>();
  items.forEach((x) => {
    const n = name(x);
    if (!groups.has(n)) groups.set(n, { name: n, rank: rank(x), items: [] });
    groups.get(n)!.items.push(x);
  });
  return [...groups.values()].sort((a, b) => a.rank - b.rank);
}

/** Choix possibles d'un filtre avec leur nombre. Un choix vide reste affiché (0) : les boutons ne bougent pas. */
export function options<T>(all: T[], visible: T[], name: (x: T) => string, rank: (x: T) => number): Option[] {
  const count = new Map<string, number>();
  visible.forEach((x) => count.set(name(x), (count.get(name(x)) ?? 0) + 1));
  return groupBy(all, name, rank).map((g) => ({ value: g.name, label: g.name, count: count.get(g.name) ?? 0 }));
}
