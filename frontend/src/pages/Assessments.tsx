import { CheckCircle2, ClipboardList, FilePen, PlusCircle } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AssessmentSummary, Level, Submission } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { FilterSelect, FilterTabs, SearchBox } from '../components/Filters';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader } from '../components/ui';
import { assessmentTypeLabel, fmtDateTime, fmtScore, termLabel } from '../utils/format';
import { groupBy, options, useUrlFilters } from '../utils/filters';
import { matches } from '../utils/search';
import { useFetch } from '../utils/useFetch';

export default function Assessments() {
  const user = useUser();
  const staff = user.role !== 'STUDENT';
  const [tab, setTab] = useState<'todo' | 'done' | 'all'>(staff ? 'all' : 'todo');
  const { filters: f, set, clear, active } = useUrlFilters(['statut', 'classe', 'matiere', 'q'] as const);

  const { data, loading, error, reload } = useFetch(async () => {
    const assessments = await api.get<AssessmentSummary[]>('/api/assessments');
    const submissions = staff ? [] : await api.get<Submission[]>(`/api/students/${user.id}/submissions`);
    const levels = await api.get<Level[]>('/api/levels').catch(() => [] as Level[]);
    return { assessments, submissions, rank: new Map(levels.map((l) => [l.name, l.position])) };
  }, [user.id]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const lastSub = new Map<number, Submission>();
  data.submissions.forEach((s) => { if (!lastSub.has(s.assessmentId)) lastSub.set(s.assessmentId, s); });
  const inTab = data.assessments.filter((a) =>
    tab === 'all' ? true : tab === 'done' ? lastSub.has(a.id) : !lastSub.has(a.id));
  const level = (a: AssessmentSummary) => a.levelName;
  const levelRank = (a: AssessmentSummary) => data.rank.get(a.levelName) ?? 0;
  const subject = (a: AssessmentSummary) => a.subjectName;
  const keep = (skip?: 'statut' | 'classe' | 'matiere') => inTab.filter((a) =>
    matches(`${a.title} ${a.courseTitle} ${a.subjectName} ${a.levelName}`, f.q)
    && (skip === 'statut' || !f.statut || a.published === (f.statut === 'publiees'))
    && (skip === 'classe' || !f.classe || level(a) === f.classe)
    && (skip === 'matiere' || !f.matiere || subject(a) === f.matiere));
  const list = keep();
  const byStatus = keep('statut');
  const groups = groupBy(list, level, levelRank);
  const severalLevels = new Set(data.assessments.map(level)).size > 1;

  return (
    <>
      <PageHeader title="Évaluations et tests"
        subtitle={staff ? 'Créez des quiz, tests et devoirs, corrigés automatiquement.' : 'Entraîne-toi et passe tes évaluations.'}
        actions={staff
          ? <Link to="/teaching/assessments/new" className="btn btn-primary"><PlusCircle /> Nouvelle évaluation</Link>
          : (
            <div className="tabs">
              <button className={`tab ${tab === 'todo' ? 'active' : ''}`} onClick={() => setTab('todo')}>À faire</button>
              <button className={`tab ${tab === 'done' ? 'active' : ''}`} onClick={() => setTab('done')}>Rendues</button>
              <button className={`tab ${tab === 'all' ? 'active' : ''}`} onClick={() => setTab('all')}>Toutes</button>
            </div>
          )} />

      {data.assessments.length > 0 && (
        <div className="filter-bar mb-3">
          {staff && <FilterTabs label="Statut" value={f.statut} onChange={(v) => set('statut', v)} options={[
            { value: '', label: 'Toutes', count: byStatus.length },
            { value: 'publiees', label: 'Publiées', count: byStatus.filter((a) => a.published).length },
            { value: 'brouillons', label: 'Brouillons', count: byStatus.filter((a) => !a.published).length },
          ]} />}
          {severalLevels && <FilterTabs label="Classe" value={f.classe} onChange={(v) => set('classe', v)}
            options={[{ value: '', label: 'Toutes les classes' }, ...options(data.assessments, keep('classe'), level, levelRank)]} />}
          <div className="filters">
            <SearchBox value={f.q} onChange={(v) => set('q', v)} placeholder="Chercher une évaluation…" />
            <FilterSelect label="Toutes les matières" value={f.matiere} onChange={(v) => set('matiere', v)}
              options={options(data.assessments, keep('matiere'), subject, () => 0)} />
            {active && <button className="link small" onClick={clear}>Tout afficher</button>}
          </div>
        </div>
      )}

      <Card>
        {list.length === 0 ? <Empty title={active ? 'Aucune évaluation ne correspond' : 'Aucune évaluation'} icon={<ClipboardList />} /> : (
          <table className="table">
            <thead>
              <tr><th>Évaluation</th><th>Matière</th><th>Type</th><th>Échéance</th><th>{staff ? 'Statut' : 'Résultat'}</th><th /></tr>
            </thead>
            <tbody>
              {groups.map((g) => (
                <Fragment key={g.name}>
                {groups.length > 1 && <tr className="group-row"><th colSpan={6} scope="colgroup">{g.name} <span>{g.items.length}</span></th></tr>}
                {g.items.map((a) => {
                const s = lastSub.get(a.id);
                return (
                  <tr key={a.id}>
                    <td>
                      <div className="strong">{a.title}</div>
                      <div className="tiny muted">{a.courseTitle} · {a.questionCount} questions{a.countsInGrades && a.term ? ` · ${termLabel[a.term]}` : ''}</div>
                    </td>
                    <td>{a.subjectName}<div className="tiny muted">{a.levelName}</div></td>
                    <td><Badge tone="info">{assessmentTypeLabel[a.type]}</Badge></td>
                    <td className="small">{a.dueAt ? fmtDateTime(a.dueAt) : '—'}</td>
                    <td>
                      {staff ? (a.published ? <Badge tone="success">Publiée</Badge> : <Badge tone="neutral">Brouillon</Badge>)
                        : !s ? <Badge tone="warning">À faire</Badge>
                          : s.status === 'GRADED' ? <Badge tone="success"><CheckCircle2 size={13} /> {fmtScore(s.scoreOn20)}/20</Badge>
                            : <Badge tone="cyan">En correction</Badge>}
                    </td>
                    <td className="num">
                      {s ? <Link className="btn btn-outline btn-sm" to={`/submissions/${s.id}`}>Voir ma copie</Link>
                        : <Link className="btn btn-primary btn-sm" to={`/assessments/${a.id}`}>{staff ? 'Ouvrir' : <><FilePen /> Commencer</>}</Link>}
                    </td>
                  </tr>
                );
                })}
                </Fragment>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
