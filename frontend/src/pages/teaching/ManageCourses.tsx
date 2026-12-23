import { BookOpen, Eye, EyeOff, Pencil, PlusCircle } from 'lucide-react';
import { Fragment } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { api } from '../../api/client';
import type { CourseSummary } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { FilterSelect, FilterTabs, SearchBox } from '../../components/Filters';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader } from '../../components/ui';
import { groupBy, options, useUrlFilters } from '../../utils/filters';
import { searchCourses } from '../../utils/search';
import { useFetch } from '../../utils/useFetch';

const level = (c: CourseSummary) => c.level.name;
const levelRank = (c: CourseSummary) => c.level.position;
const subject = (c: CourseSummary) => c.subject.name;

export default function ManageCourses() {
  const user = useUser();
  const { search } = useLocation();
  const { data, loading, error, reload, setData } = useFetch(() => api.get<CourseSummary[]>('/api/courses'));
  const { filters: f, set, clear, active } = useUrlFilters(['statut', 'classe', 'matiere', 'q'] as const);
  const mine = (data ?? []).filter((c) => user.role === 'ADMIN' || c.teacherId === user.id);

  // Chaque compteur tient compte des autres filtres : il annonce ce que l'on verra en cliquant.
  const found = searchCourses(mine, f.q);
  const keep = (skip?: 'statut' | 'classe' | 'matiere') => found.filter((c) =>
    (skip === 'statut' || !f.statut || c.published === (f.statut === 'publies'))
    && (skip === 'classe' || !f.classe || level(c) === f.classe)
    && (skip === 'matiere' || !f.matiere || subject(c) === f.matiere));
  const list = keep();
  const byStatus = keep('statut');
  const byLevel = keep('classe');

  const toggle = async (c: CourseSummary) => {
    const updated = await api.patch<CourseSummary>(`/api/courses/${c.id}/published?value=${!c.published}`);
    setData(data?.map((x) => (x.id === c.id ? updated : x)));
  };

  return (
    <>
      <PageHeader title="Gérer les cours" subtitle="Créez vos cours, leçons, exercices et ressources."
        actions={<>
          <Link to="/teaching/assessments/new" className="btn btn-outline"><PlusCircle /> Nouvelle évaluation</Link>
          <Link to="/teaching/courses/new" className="btn btn-primary"><PlusCircle /> Nouveau cours</Link>
        </>} />
      {mine.length > 0 && (
        <div className="filter-bar mb-3">
          <FilterTabs label="Statut" value={f.statut} onChange={(v) => set('statut', v)} options={[
            { value: '', label: 'Tous', count: byStatus.length },
            { value: 'publies', label: 'Publiés', count: byStatus.filter((c) => c.published).length },
            { value: 'brouillons', label: 'Brouillons', count: byStatus.filter((c) => !c.published).length },
          ]} />
          <FilterTabs label="Classe" value={f.classe} onChange={(v) => set('classe', v)}
            options={[{ value: '', label: 'Toutes les classes' }, ...options(mine, byLevel, level, levelRank)]} />
          <div className="filters">
            <SearchBox value={f.q} onChange={(v) => set('q', v)} placeholder="Chercher un cours…" />
            <FilterSelect label="Toutes les matières" value={f.matiere} onChange={(v) => set('matiere', v)}
              options={options(mine, keep('matiere'), subject, () => 0)} />
            {active && <button className="link small" onClick={clear}>Tout afficher</button>}
          </div>
        </div>
      )}
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : mine.length === 0 ? (
          <Empty title="Aucun cours">Créez votre premier cours pour commencer.</Empty>
        ) : list.length === 0 ? (
          <Empty title="Aucun cours ne correspond" icon={<BookOpen />}><button className="link" onClick={clear}>Afficher tous les cours</button></Empty>
        ) : (
          <div className="table-scroll">
            <table className="table">
              <thead><tr><th>Cours</th><th>Matière</th><th className="num">Leçons</th><th>Statut</th><th /></tr></thead>
              <tbody>
                {groupBy(list, level, levelRank).map((g) => (
                  <Fragment key={g.name}>
                    <tr className="group-row"><th colSpan={5} scope="colgroup">{g.name} <span>{g.items.length} cours</span></th></tr>
                    {g.items.map((c) => (
                      <tr key={c.id}>
                        <td><Link to={`/courses/${c.id}`} className="strong">{c.title}</Link>{user.role === 'ADMIN' && <div className="tiny muted">{c.teacherName}</div>}</td>
                        <td>{c.subject.name}</td>
                        <td className="num">{c.lessonCount}</td>
                        <td>{c.published ? <Badge tone="success">Publié</Badge> : <Badge tone="neutral">Brouillon</Badge>}</td>
                        <td className="num">
                          <div className="row" style={{ justifyContent: 'flex-end' }}>
                            <button className="btn btn-ghost btn-sm" onClick={() => toggle(c)}>{c.published ? <><EyeOff /> Dépublier</> : <><Eye /> Publier</>}</button>
                            <Link to={`/teaching/courses/${c.id}`} state={{ filters: search }} className="btn btn-outline btn-sm"><Pencil /> Modifier</Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
