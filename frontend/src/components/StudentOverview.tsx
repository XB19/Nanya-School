import { AlertTriangle, BookOpen, CheckCircle2, ClipboardList, Clock } from 'lucide-react';
import type { StudentDashboard } from '../api/types';
import { fmtScore } from '../utils/format';
import AverageCard from './AverageCard';
import ProgressTracks from './ProgressTracks';
import { Card, Empty, ProgressBar, StatCard } from './ui';

/** Tableau de bord de progression, partagé entre l'élève et l'espace parent. */
export default function StudentOverview({ d, gradesLink }: { d: StudentDashboard; gradesLink: string }) {
  const hours = Math.floor(d.totalTimeMinutes / 60);
  return (
    <>
      <div className="grid grid-4">
        <StatCard icon={<BookOpen />} value={d.enrolledCourses} label="cours suivis" />
        <StatCard icon={<CheckCircle2 />} value={d.lessonsCompleted} label="leçons terminées" tone="green" />
        <StatCard icon={<ClipboardList />} value={d.assessmentsTaken} label="évaluations corrigées" tone="cyan" />
        <StatCard icon={<Clock />} value={hours > 0 ? `${hours} h ${d.totalTimeMinutes % 60}` : `${d.totalTimeMinutes} min`} label="temps d'étude" tone="warning" />
      </div>

      {d.alerts.length > 0 && (
        <div className="alert warning mt-3"><AlertTriangle /><div>{d.alerts.map((a) => <div key={a}>{a}</div>)}</div></div>
      )}

      <div className="grid grid-main mt-3">
        <ProgressTracks courses={d.courses} title="Progression par cours" showDate={false} />
        <AverageCard average={d.currentTermAverage ?? d.assessmentsAverageOn20} link={gradesLink} />
      </div>

      <Card title="Résultats par matière" className="mt-3">
        {d.subjects.length === 0 ? <Empty title="Pas encore d'évaluation corrigée" /> : (
          <div className="stack">
            {d.subjects.map((s) => (
              <div key={s.subjectId} className="row" style={{ gap: 16 }}>
                <div style={{ width: 220 }} className="strong">{s.subjectName}</div>
                <div style={{ flex: 1 }}><ProgressBar value={((s.averageOn20 ?? 0) / 20) * 100} green={(s.averageOn20 ?? 0) >= 10} /></div>
                <div style={{ width: 110, textAlign: 'right' }}>
                  <strong>{fmtScore(s.averageOn20)}/20</strong>
                  <div className="tiny muted">{s.assessmentsTaken} éval.</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </>
  );
}
