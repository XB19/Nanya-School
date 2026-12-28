import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { CircleCheck, CirclePlay, Download, ExternalLink, FileText, ListChecks } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { SubjectCover } from '../../components/CourseCard';
import { Button, Card, Empty, ErrorBox, IconTile, Item, Loader, Notice, ProgressBar, Row, Screen, T } from '../../components/ui';
import { messageOf } from '../../lib/api';
import { useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { downloadCourse, downloadedAt } from '../../lib/download';
import { assessmentTypeLabel, fmtDate } from '../../lib/format';
import { progressPath } from '../../lib/outbox';
import { absolute } from '../../lib/svg';
import type { AssessmentSummary, CourseDetail, CourseProgress } from '../../lib/types';
import { C, F } from '../../theme';

export default function CourseScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const user = useUser();
  const student = user.role === 'STUDENT';
  const router = useRouter();
  const course = useApi<CourseDetail>(`/api/courses/${id}`);
  const assessments = useApi<AssessmentSummary[]>(`/api/assessments?courseId=${id}`);
  const progress = useApi<CourseProgress>(student ? progressPath(user.id, id) : null);
  const reload = () => { course.reload(); assessments.reload(); progress.reload(); };

  if (course.error) return <Screen title="Cours"><ErrorBox message={course.error} onRetry={reload} /></Screen>;
  if (!course.data) return <Screen title="Cours"><Loader /></Screen>;
  const { course: c, lessons, resources } = course.data;
  const p = progress.data;
  const done = new Set(p?.completedLessonIds);
  const next = lessons.find((l) => !done.has(l.id)) ?? lessons[0];

  return (
    <Screen title={c.title} onRefresh={reload} refreshing={course.refreshing}>
      <View style={{ backgroundColor: C.panel, borderRadius: 20, borderWidth: 1, borderColor: C.border, overflow: 'hidden' }}>
        <SubjectCover subject={c.subject} tag={`${c.subject.name} · ${c.level.name}${c.series ? ` ${c.series}` : ''}`} height={130} imageUrl={c.coverImageUrl} />
        <View style={{ padding: 18, gap: 6 }}>
          <T v="title" style={{ fontSize: 22, lineHeight: 29 }}>{c.title}</T>
          {c.description ? <T v="small">{c.description}</T> : null}
          <T v="tiny">{c.teacherName ? `Par ${c.teacherName} · ` : ''}{lessons.length} leçons</T>
          {p && (
            <View style={{ marginTop: 8, gap: 6 }}>
              <Row between><T v="small">{p.completedLessons}/{p.totalLessons} leçons terminées</T><T v="strong">{Math.round(p.percent)} %</T></Row>
              <ProgressBar value={p.percent} green={p.percent >= 100} />
            </View>
          )}
          {next && (
            <Button style={{ marginTop: 10 }} icon={CirclePlay} onPress={() => router.push(`/lessons/${next.id}` as Href)}
              label={!student ? 'Lire le cours' : !p?.completedLessons ? 'Commencer' : p.percent >= 100 ? 'Revoir le cours' : 'Continuer'} />
          )}
        </View>
      </View>
      {lessons.length > 0 && <SaveCourse id={id} />}
      <Card title="Programme du cours">
        {lessons.length === 0 ? <Empty title="Aucune leçon pour l'instant" /> : lessons.map((l, i) => {
          const ok = done.has(l.id);
          return (
            <Item key={l.id} first={i === 0} to={`/lessons/${l.id}`} title={l.title} sub={[l.durationMinutes ? `${l.durationMinutes} min` : '', l.summary].filter(Boolean).join(' · ')}
              left={<View accessibilityLabel={ok ? 'Terminée' : undefined} style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: ok ? C.green50 : C.primary50 }}>
                {ok ? <CircleCheck size={18} color={C.green600} /> : <Text style={{ fontFamily: F.bold, fontSize: 13, color: C.primary }}>{i + 1}</Text>}
              </View>} />
          );
        })}
      </Card>
      {!!assessments.data?.length && student && (
        <Card title="Évaluations">
          {assessments.data.map((a, i) => <Item key={a.id} first={i === 0} left={<IconTile icon={ListChecks} />} title={a.title} to={`/assessments/${a.id}`} sub={`${assessmentTypeLabel[a.type]} · ${a.questionCount} questions${a.durationMinutes ? ` · ${a.durationMinutes} min` : ''}`} />)}
        </Card>
      )}
      {resources.length > 0 && (
        <Card title="Ressources">
          {resources.map((r, i) => <Item key={r.id} first={i === 0} left={<IconTile icon={FileText} tone="cyan" />} title={r.title} sub={r.description ?? r.type} right={<ExternalLink size={17} color={C.muted} />}
            onPress={() => { const url = absolute(r.url); if (/^https?:/.test(url)) Linking.openURL(url).catch(() => {}); }} />)}
        </Card>
      )}
    </Screen>
  );
}

/** Enregistrer le cours pour le lire sans Internet. */
function SaveCourse({ id }: { id: number }) {
  const [date, setDate] = useState<string | null>(null);
  const [step, setStep] = useState<[number, number] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { downloadedAt(id).then(setDate); }, [id]);
  const save = async () => {
    setError(null); setStep([0, 1]);
    try { await downloadCourse(id, (a, b) => setStep([a, b])); setDate(new Date().toISOString()); } catch (e) { setError(messageOf(e)); } finally { setStep(null); }
  };
  return (
    <View style={{ gap: 10 }}>
      {error && <ErrorBox message={error} />}
      {date && !step && <Notice tone="success">{`Enregistré le ${fmtDate(date)} : ce cours se lit sans Internet.`}</Notice>}
      <Button kind="outline" icon={Download} busy={!!step} onPress={save}
        label={step ? `Enregistrement… ${step[0]}/${step[1]}` : date ? 'Mettre à jour la copie' : 'Enregistrer sur le téléphone'} />
    </View>
  );
}
