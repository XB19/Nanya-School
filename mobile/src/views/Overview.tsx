import { BookOpen, CircleCheck, ClipboardList, Clock } from 'lucide-react-native';
import { View } from 'react-native';
import { fmtScore, mention } from '../lib/format';
import type { CourseProgress, StudentDashboard } from '../lib/types';
import { Badge, Card, Empty, Item, Notice, ProgressBar, Row, Stats, T } from '../components/ui';

export function ProgressTracks({ courses, title = 'Mes parcours' }: { courses: CourseProgress[]; title?: string }) {
  return (
    <Card title={title}>
      {courses.length === 0 ? <Empty title="Aucun cours commencé" icon={BookOpen} /> : courses.map((c, i) => (
        <View key={c.courseId}>
          <Item first={i === 0} title={c.courseTitle} sub={`${c.subjectName} · ${c.completedLessons}/${c.totalLessons} leçons`} to={`/courses/${c.courseId}`}
            right={<T v="strong">{Math.round(c.percent)} %</T>} />
          <View style={{ paddingBottom: 13 }}><ProgressBar value={c.percent} green={c.percent >= 100} /></View>
        </View>
      ))}
    </Card>
  );
}

export function AverageCard({ average }: { average?: number | null }) {
  const m = mention(average);
  return (
    <Card title="Moyenne générale">
      <Row between>
        <T v="big">{fmtScore(average)}<T v="section" color="#6b7584"> /20</T></T>
        <Badge tone={m.tone} label={m.label} />
      </Row>
    </Card>
  );
}

/** Tableau de bord de progression, pour l'élève et pour le parent. */
export function Overview({ d }: { d: StudentDashboard }) {
  const h = Math.floor(d.totalTimeMinutes / 60);
  return (
    <>
      <Stats items={[
        { icon: BookOpen, value: d.enrolledCourses, label: 'cours suivis' },
        { icon: CircleCheck, value: d.lessonsCompleted, label: 'leçons terminées', tone: 'success' },
        { icon: ClipboardList, value: d.assessmentsTaken, label: 'évaluations corrigées', tone: 'cyan' },
        { icon: Clock, value: h > 0 ? `${h} h ${d.totalTimeMinutes % 60}` : `${d.totalTimeMinutes} min`, label: "temps d'étude", tone: 'warning' },
      ]} />
      {d.alerts.length > 0 && <Notice tone="warning">{d.alerts.join('\n')}</Notice>}
      <AverageCard average={d.currentTermAverage ?? d.assessmentsAverageOn20} />
      <ProgressTracks courses={d.courses} title="Progression par cours" />
      <Card title="Résultats par matière">
        {d.subjects.length === 0 ? <Empty title="Pas encore d'évaluation corrigée" /> : (
          <View style={{ gap: 14 }}>
            {d.subjects.map((x) => (
              <View key={x.subjectId} style={{ gap: 6 }}>
                <Row between><T v="item" style={{ flex: 1 }}>{x.subjectName}</T><T v="strong">{fmtScore(x.averageOn20)}/20</T></Row>
                <ProgressBar value={((x.averageOn20 ?? 0) / 20) * 100} green={(x.averageOn20 ?? 0) >= 10} />
              </View>
            ))}
          </View>
        )}
      </Card>
    </>
  );
}
