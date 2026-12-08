import { CheckCircle2, ClipboardList, FilePen, PlusCircle } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api/client';
import type { AssessmentSummary, Submission } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader } from '../components/ui';
import { assessmentTypeLabel, fmtDateTime, fmtScore, termLabel } from '../utils/format';
import { useFetch } from '../utils/useFetch';

export default function Assessments() {
  const user = useUser();
  const staff = user.role !== 'STUDENT';
  const [tab, setTab] = useState<'todo' | 'done' | 'all'>(staff ? 'all' : 'todo');

  const { data, loading, error, reload } = useFetch(async () => {
    const assessments = await api.get<AssessmentSummary[]>('/api/assessments');
    const submissions = staff ? [] : await api.get<Submission[]>(`/api/students/${user.id}/submissions`);
    return { assessments, submissions };
  }, [user.id]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const lastSub = new Map<number, Submission>();
  data.submissions.forEach((s) => { if (!lastSub.has(s.assessmentId)) lastSub.set(s.assessmentId, s); });
  const list = data.assessments.filter((a) =>
    tab === 'all' ? true : tab === 'done' ? lastSub.has(a.id) : !lastSub.has(a.id));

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

      <Card>
        {list.length === 0 ? <Empty title="Aucune évaluation" icon={<ClipboardList />} /> : (
          <table className="table">
            <thead>
              <tr><th>Évaluation</th><th>Matière</th><th>Type</th><th>Échéance</th><th>{staff ? 'Statut' : 'Résultat'}</th><th /></tr>
            </thead>
            <tbody>
              {list.map((a) => {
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
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
