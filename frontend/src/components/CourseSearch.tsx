import { BookOpen, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, qs } from '../api/client';
import type { CourseSummary } from '../api/types';
import { searchCourses } from '../utils/search';

const MAX = 8;

/** Recherche de cours de la barre du haut : les résultats s'affichent pendant la frappe. */
export default function CourseSearch() {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [courses, setCourses] = useState<CourseSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); input.current?.focus(); }
    };
    const onDown = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener('keydown', onKey);
    window.addEventListener('mousedown', onDown);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('mousedown', onDown); };
  }, []);

  // La liste est relue à chaque clic dans le champ, puis triée sur place : aucune attente entre deux lettres.
  const load = () => {
    setFailed(false);
    api.get<CourseSummary[]>('/api/courses').then(setCourses).catch(() => setFailed(true));
  };

  const query = q.trim();
  const found = query && courses ? searchCourses(courses, query) : [];
  const close = () => { setOpen(false); setQ(''); };
  // levelId vide : tous les niveaux, comme dans la liste ci-dessous.
  const all = `/courses?levelId=&${qs({ q: query }).replace(/^\?/, '')}`;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate(query ? all : '/courses');
    close();
  };

  return (
    <div className="course-search" ref={box}
      onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}
      onBlur={(e) => { if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <form className="search" role="search" onSubmit={submit}>
        <Search size={18} />
        <input ref={input} value={q} aria-label="Rechercher un cours" placeholder="Rechercher un cours…" autoComplete="off"
          onFocus={() => { load(); setOpen(true); }} onChange={(e) => { setQ(e.target.value); setOpen(true); }} />
        <kbd>Ctrl K</kbd>
      </form>
      {open && query && (
        <div className="dropdown" aria-live="polite">
          {found.slice(0, MAX).map((c) => (
            <Link key={c.id} to={`/courses/${c.id}`} className="dropdown-item" onClick={close}>
              <BookOpen />
              <span><strong>{c.title}</strong><span className="tiny muted">{c.subject.name} · {c.level.name}</span></span>
            </Link>
          ))}
          {found.length > MAX && <Link to={all} className="dropdown-item link" onClick={close}>Voir les {found.length} résultats</Link>}
          {!found.length && (
            <p className="small muted">{courses ? `Aucun cours pour « ${query} ».` : failed ? 'Recherche impossible pour le moment.' : 'Recherche…'}</p>
          )}
        </div>
      )}
    </div>
  );
}
