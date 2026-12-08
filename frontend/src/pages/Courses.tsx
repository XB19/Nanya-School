import { BookOpen, PlusCircle, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, qs } from '../api/client';
import type { CourseSummary, Level, StudentDashboard, Subject } from '../api/types';
import { useUser } from '../auth/AuthContext';
import CourseCard from '../components/CourseCard';
import { Card, Empty, ErrorBox, Loader, PageHeader } from '../components/ui';
import { useFetch } from '../utils/useFetch';

export default function Courses() {
  const user = useUser();
  const [params, setParams] = useSearchParams();
  const [levels, setLevels] = useState<Level[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [progress, setProgress] = useState<Map<number, number>>(new Map());
  const q = params.get('q') ?? '';
  const levelId = params.get('levelId') ?? (user.role === 'STUDENT' && !params.has('levelId') ? String(user.levelId ?? '') : '');
  const subjectId = params.get('subjectId') ?? '';
  const [search, setSearch] = useState(q);

  useEffect(() => {
    api.get<Level[]>('/api/levels').then(setLevels).catch(() => {});
    api.get<Subject[]>('/api/subjects').then(setSubjects).catch(() => {});
    if (user.role === 'STUDENT') {
      api.get<StudentDashboard>('/api/progress/me')
        .then((d) => setProgress(new Map(d.courses.map((c) => [c.courseId, c.percent])))).catch(() => {});
    }
  }, [user.role]);
  useEffect(() => setSearch(q), [q]);

  const { data, loading, error, reload } = useFetch(
    () => api.get<CourseSummary[]>(`/api/courses${qs({ levelId, subjectId, q })}`), [levelId, subjectId, q]);

  const update = (k: string, v: string) => {
    const next = new URLSearchParams(params);
    next.set(k, v);
    setParams(next);
  };

  const staff = user.role === 'TEACHER' || user.role === 'ADMIN';

  return (
    <>
      <PageHeader title="Catalogue des cours" subtitle="Cours, exercices et ressources du primaire au lycée."
        actions={staff && <Link to="/teaching/courses/new" className="btn btn-primary"><PlusCircle /> Nouveau cours</Link>} />

      <div className="filters mb-3">
        <form className="search" style={{ flex: '1 1 260px' }} onSubmit={(e) => { e.preventDefault(); update('q', search); }}>
          <Search size={18} />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Titre du cours…" />
        </form>
        <select className="select" value={levelId} onChange={(e) => update('levelId', e.target.value)}>
          <option value="">Tous les niveaux</option>
          {(['PRIMAIRE', 'COLLEGE', 'LYCEE'] as const).map((cy) => (
            <optgroup key={cy} label={cy === 'PRIMAIRE' ? 'Primaire' : cy === 'COLLEGE' ? 'Collège' : 'Lycée'}>
              {levels.filter((l) => l.cycle === cy).map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </optgroup>
          ))}
        </select>
        <select className="select" value={subjectId} onChange={(e) => update('subjectId', e.target.value)}>
          <option value="">Toutes les matières</option>
          {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </div>

      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? (
        <Card><Empty title="Aucun cours trouvé" icon={<BookOpen />}>Essayez un autre niveau ou une autre matière.</Empty></Card>
      ) : (
        <div className="grid grid-4">
          {data.map((c) => <CourseCard key={c.id} course={c} percent={progress.get(c.id)} showStatus={staff} />)}
        </div>
      )}
    </>
  );
}
