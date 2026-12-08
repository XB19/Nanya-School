import { Eye, EyeOff, Pencil, PlusCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { CourseSummary } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader } from '../../components/ui';
import { useFetch } from '../../utils/useFetch';

export default function ManageCourses() {
  const user = useUser();
  const { data, loading, error, reload, setData } = useFetch(() => api.get<CourseSummary[]>('/api/courses'));
  const mine = (data ?? []).filter((c) => user.role === 'ADMIN' || c.teacherId === user.id);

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
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : mine.length === 0 ? (
          <Empty title="Aucun cours">Créez votre premier cours pour commencer.</Empty>
        ) : (
          <table className="table">
            <thead><tr><th>Cours</th><th>Matière</th><th>Niveau</th><th className="num">Leçons</th><th>Statut</th><th /></tr></thead>
            <tbody>
              {mine.map((c) => (
                <tr key={c.id}>
                  <td><Link to={`/courses/${c.id}`} className="strong">{c.title}</Link>{user.role === 'ADMIN' && <div className="tiny muted">{c.teacherName}</div>}</td>
                  <td>{c.subject.name}</td>
                  <td>{c.level.name}</td>
                  <td className="num">{c.lessonCount}</td>
                  <td>{c.published ? <Badge tone="success">Publié</Badge> : <Badge tone="neutral">Brouillon</Badge>}</td>
                  <td className="num">
                    <div className="row" style={{ justifyContent: 'flex-end' }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => toggle(c)}>{c.published ? <><EyeOff /> Dépublier</> : <><Eye /> Publier</>}</button>
                      <Link to={`/teaching/courses/${c.id}`} className="btn btn-outline btn-sm"><Pencil /> Modifier</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
