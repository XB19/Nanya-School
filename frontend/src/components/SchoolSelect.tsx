import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { PublicSchool } from '../api/types';

/** Choix de l'établissement sur les pages publiques (inscription, création de compte, suivi de dossier). */
export default function SchoolSelect({ value, onChange, required = true }: {
  value: string; onChange: (code: string) => void; required?: boolean;
}) {
  const [schools, setSchools] = useState<PublicSchool[]>([]);
  useEffect(() => {
    api.get<PublicSchool[]>('/api/public/schools').then((list) => {
      setSchools(list);
      // Une seule école ouverte : elle est choisie d'office.
      if (!value && list.length === 1) onChange(list[0].code);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <select className="select" required={required} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Choisir l'établissement…</option>
      {schools.map((s) => <option key={s.code} value={s.code}>{s.name}{s.city ? ` · ${s.city}` : ''}</option>)}
    </select>
  );
}
