import { useEffect, useState } from 'react';
import { api } from '../api/client';

interface Currency { code: string; label: string }
let cache: Currency[] | null = null;

/** Choix de la monnaie des frais de scolarité parmi la liste prise en charge par la plateforme. */
export default function CurrencySelect({ value, onChange }: { value: string; onChange: (code: string) => void }) {
  const [list, setList] = useState<Currency[]>(cache ?? []);
  useEffect(() => {
    if (cache) return;
    api.get<Currency[]>('/api/public/currencies').then((l) => { cache = l; setList(l); }).catch(() => {});
  }, []);
  const known = list.some((c) => c.code === value);
  return (
    <select className="select" value={value} onChange={(e) => onChange(e.target.value)}>
      {!known && value && <option value={value}>{value}</option>}
      {list.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.label}</option>)}
    </select>
  );
}
