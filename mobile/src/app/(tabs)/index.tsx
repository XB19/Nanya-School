import { useRouter, type Href } from 'expo-router';
import { BookOpen, CircleCheck, FilePen, TriangleAlert, Users } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { CourseCard } from '../../components/CourseCard';
import { TabPage } from '../../components/TabPage';
import { Avatar, Badge, Card, Empty, ErrorBox, IconTile, Item, Link, Loader, Notice, Row, T } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { assessmentTypeLabel, fmtDateTime, fmtScore, mention } from '../../lib/format';
import { classOf, isFor } from '../../lib/search';
import type { AssessmentSummary, CourseSummary, StudentDashboard, Submission } from '../../lib/types';
import { Announcements } from '../../views/Announcements';
import { AverageCard, ProgressTracks } from '../../views/Overview';

export default function Home() {
  return useUser().role === 'PARENT' ? <ParentHome /> : <StudentHome />;
}

function StudentHome() {
  const user = useUser();
  const router = useRouter();
  const dash = useApi<StudentDashboard>('/api/progress/me');
  const courses = useApi<CourseSummary[]>('/api/courses');
  const assessments = useApi<AssessmentSummary[]>('/api/assessments');
  const subs = useApi<Submission[]>(`/api/students/${user.id}/submissions`);
  const reload = () => { dash.reload(); courses.reload(); assessments.reload(); subs.reload(); };

  const percent = new Map(dash.data?.courses.map((c) => [c.courseId, c.percent]));
  const mine = (courses.data ?? []).filter((c) => isFor(c, user));
  const started = (c: CourseSummary) => (percent.has(c.id) ? (percent.get(c.id)! >= 100 ? 1 : 2) : 0);
  const featured = [...mine].sort((a, b) => started(b) - started(a)).slice(0, 6);
  const last = new Map([...(subs.data ?? [])].reverse().map((x) => [x.assessmentId, x]));
  const todo = (assessments.data ?? []).filter((a) => last.has(a.id) || !a.dueAt || new Date(a.dueAt).getTime() > Date.now()).sort((a, b) => Number(last.has(a.id)) - Number(last.has(b.id))).slice(0, 4);

  return (
    <TabPage title={`Bon retour, ${user.firstName} !`} subtitle="Un petit progrès chaque jour." onRefresh={reload} refreshing={dash.refreshing}>
      {dash.error && <ErrorBox message={dash.error} onRetry={reload} />}
      <Row between><T v="section">{classOf(user) ? `Mes cours de ${classOf(user)}` : 'Mes cours'}</T><Link label="Tout voir" onPress={() => router.push('/cours' as Href)} /></Row>
      {courses.loading ? <Loader /> : featured.length === 0 ? <Card><Empty title="Aucun cours pour ton niveau pour l'instant" icon={BookOpen} /></Card> : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: 16 }}>
          {featured.map((c) => <CourseCard key={c.id} course={c} percent={percent.get(c.id)} width={222} />)}
        </ScrollView>
      )}
      {!!dash.data?.alerts.length && <Notice tone="warning">{dash.data.alerts.join('\n')}</Notice>}
      <Card title="Évaluations à venir" action={<Link label="Tout voir" onPress={() => router.push('/evaluations' as Href)} />}>
        {assessments.loading ? <Loader /> : todo.length === 0 ? <Empty title="Aucune évaluation pour le moment" /> : todo.map((a, i) => {
          const sub = last.get(a.id);
          const late = !sub && a.dueAt && new Date(a.dueAt).getTime() - Date.now() < 2 * 86400_000;
          return (
            <Item key={a.id} first={i === 0} to={sub ? `/submissions/${sub.id}` : `/assessments/${a.id}`} title={a.title}
              left={<IconTile icon={sub ? CircleCheck : late ? TriangleAlert : FilePen} tone={sub ? 'success' : late ? 'warning' : 'info'} />}
              sub={`${a.subjectName} · ${assessmentTypeLabel[a.type]}\n${sub ? (sub.status === 'GRADED' ? `Corrigé : ${fmtScore(sub.scoreOn20)}/20` : 'Rendu, en correction') : a.dueAt ? `À rendre : ${fmtDateTime(a.dueAt)}` : `${a.questionCount} questions`}`} />
          );
        })}
      </Card>
      {dash.data && <AverageCard average={dash.data.currentTermAverage ?? dash.data.assessmentsAverageOn20} />}
      {dash.data && <ProgressTracks courses={dash.data.courses.slice(0, 4)} />}
      <Announcements />
    </TabPage>
  );
}

function ParentHome() {
  const user = useUser();
  const router = useRouter();
  const { data, loading, error, reload, refreshing } = useApi<StudentDashboard[]>('/api/parent/overview');
  return (
    <TabPage title={`Bonjour, ${user.firstName} !`} subtitle="Suivez la scolarité de vos enfants en un coup d'œil." onRefresh={reload} refreshing={refreshing}>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? <NoChild /> : data.map((d) => {
        const avg = d.currentTermAverage ?? d.assessmentsAverageOn20;
        const m = mention(avg);
        return (
          <Pressable key={d.student.id} onPress={() => router.push(`/children/${d.student.id}` as Href)} accessibilityRole="button">
            <Card>
              <Row>
                <Avatar first={d.student.firstName} last={d.student.lastName} size={52} />
                <View style={{ flex: 1 }}><T v="section">{d.student.firstName} {d.student.lastName}</T><T v="small">{classOf(d.student) || 'Classe non renseignée'}</T></View>
              </Row>
              <Row between style={{ marginTop: 12 }}><T v="big">{fmtScore(avg)}<T v="section" color="#6b7584"> /20</T></T><Badge tone={m.tone} label={m.label} /></Row>
              <Row style={{ marginTop: 8 }}>
                {([[d.enrolledCourses, 'cours suivis'], [d.lessonsCompleted, 'leçons terminées'], [d.assessmentsTaken, 'évaluations']] as const).map(([n, l]) => (
                  <View key={l} style={{ flex: 1 }}><T v="strong">{n}</T><T v="tiny">{l}</T></View>
                ))}
              </Row>
              {d.alerts.length > 0 && <View style={{ marginTop: 12 }}><Notice tone="warning">{d.alerts[0]}</Notice></View>}
              <T v="small" color="#1d4e89" style={{ marginTop: 12 }}>Voir le détail</T>
            </Card>
          </Pressable>
        );
      })}
      <Announcements />
    </TabPage>
  );
}

export const NoChild = () => (
  <Card><Empty title="Aucun enfant rattaché" icon={Users}>Contactez l'établissement pour rattacher le compte de votre enfant au vôtre.</Empty></Card>
);
