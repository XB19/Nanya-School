import { ChevronRight, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { StudentDashboard } from '../../api/types';
import { Avatar, Badge, Card, Empty, ErrorBox, Loader, PageHeader, ProgressBar } from '../../components/ui';
import { fmtScore, mention } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

export default function Children() {
  const { data, loading, error, reload } = useFetch(() => api.get<StudentDashboard[]>('/api/parent/overview'));
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  return (
    <>
      <PageHeader title="Mes enfants" subtitle="Progression, notes et bulletins de chacun de vos enfants." />
      {data.length === 0 ? (
        <Card><Empty title="Aucun enfant rattaché" icon={<Users />}>Contactez l'établissement pour rattacher vos enfants.</Empty></Card>
      ) : (
        <div className="stack">
          {data.map((d) => {
            const avg = d.currentTermAverage ?? d.assessmentsAverageOn20;
            const overall = d.courses.length ? d.courses.reduce((s, c) => s + c.percent, 0) / d.courses.length : 0;
            return (
              <Link key={d.student.id} to={`/children/${d.student.id}`} className="card row" style={{ gap: 20 }}>
                <Avatar first={d.student.firstName} last={d.student.lastName} size="lg" />
                <div style={{ flex: 1 }}>
                  <div className="section-title">{d.student.firstName} {d.student.lastName}</div>
                  <div className="small muted">{d.student.levelName ?? 'Niveau non défini'} · {d.enrolledCourses} cours suivis</div>
                  <div className="row mt-2" style={{ maxWidth: 380 }}>
                    <div style={{ flex: 1 }}><ProgressBar value={overall} /></div><span className="tiny strong">{Math.round(overall)}%</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="big-number" style={{ fontSize: 34 }}>{fmtScore(avg)}<small> /20</small></div>
                  <Badge tone={mention(avg).tone}>{mention(avg).label}</Badge>
                </div>
                <ChevronRight className="muted" />
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
