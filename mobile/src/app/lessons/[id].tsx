import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { ArrowLeft, ArrowRight, Bot, CircleCheck, CirclePlay, Eye, Lightbulb } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Linking, View } from 'react-native';
import { Markdown } from '../../components/Markdown';
import { Badge, Button, Card, ErrorBox, Loader, Notice, ProgressBar, Row, Screen, T } from '../../components/ui';
import { api, messageOf } from '../../lib/api';
import { useUser } from '../../lib/auth';
import { cache, getCached, useApi } from '../../lib/cache';
import { completeLesson, flush, progressPath } from '../../lib/outbox';
import type { CourseDetail, CourseProgress, Exercise, LessonDetail } from '../../lib/types';
import { C, TONES } from '../../theme';

const LEVEL = { FACILE: ['success', 'Facile'], MOYEN: ['warning', 'Moyen'], DIFFICILE: ['danger', 'Difficile'] } as const;

export default function LessonScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const user = useUser();
  const student = user.role === 'STUDENT';
  const router = useRouter();
  const lesson = useApi<LessonDetail>(`/api/lessons/${id}`);
  const courseId = lesson.data?.courseId;
  const course = useApi<CourseDetail>(courseId ? `/api/courses/${courseId}` : null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const started = useRef(Date.now());

  // Signale l'ouverture de la leçon et récupère la progression (celle du téléphone d'abord).
  useEffect(() => {
    if (!student || !courseId) return;
    let live = true;
    started.current = Date.now();
    const path = progressPath(user.id, courseId);
    (async () => {
      const known = await cache.get<CourseProgress>(path);
      if (live && known) setProgress(known);
      await flush(user.id);
      try {
        const p = await api.post<CourseProgress>(`/api/lessons/${id}/start`);
        await cache.set(path, p);
        if (live) setProgress(p);
      } catch { /* hors connexion : la leçon se lit quand même */ }
    })();
    return () => { live = false; };
  }, [id, courseId, student, user.id]);

  if (lesson.error) return <Screen title="Leçon"><ErrorBox message={lesson.error} onRetry={lesson.reload} /></Screen>;
  if (!lesson.data) return <Screen title="Leçon"><Loader /></Screen>;
  const l = lesson.data;
  const lessons = course.data?.lessons ?? [];
  const idx = lessons.findIndex((x) => x.id === id);
  const prev = lessons[idx - 1];
  const next = idx >= 0 ? lessons[idx + 1] : undefined;
  const isDone = !!progress?.completedLessonIds.includes(id);
  const go = (to: number) => router.replace(`/lessons/${to}` as Href);

  const complete = async () => {
    setBusy(true); setError(null);
    try {
      const before = progress ?? { courseId: l.courseId, courseTitle: l.courseTitle, subjectName: '', totalLessons: lessons.length, completedLessons: 0, percent: 0, completedLessonIds: [] };
      setProgress(await completeLesson(user.id, id, Math.round((Date.now() - started.current) / 1000), before));
      started.current = Date.now();
      if (next) go(next.id); else if (router.canGoBack()) router.back();
    } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };

  return (
    <Screen key={id} title={l.courseTitle} onRefresh={lesson.reload} refreshing={lesson.refreshing} footer={
      <Row>
        {prev && <Button label="" hint="Leçon précédente" icon={ArrowLeft} kind="outline" onPress={() => go(prev.id)} style={{ paddingHorizontal: 14 }} />}
        {student ? <Button style={{ flex: 1 }} kind="success" icon={CircleCheck} busy={busy} onPress={complete} label={isDone ? (next ? 'Leçon suivante' : 'Terminé') : next ? 'Terminer et continuer' : 'Terminer la leçon'} />
          : next ? <Button style={{ flex: 1 }} icon={ArrowRight} label="Leçon suivante" onPress={() => go(next.id)} /> : <Button style={{ flex: 1 }} kind="outline" label="Retour au cours" onPress={() => router.back()} />}
      </Row>
    }>
      {error && <ErrorBox message={error} />}
      <Card>
        {idx >= 0 && <Row between><T v="eyebrow">Leçon {idx + 1} / {lessons.length}</T>{isDone && <Badge tone="success" label="Terminée" />}</Row>}
        <T v="title" style={{ fontSize: 23, lineHeight: 30, marginTop: 2 }}>{l.title}</T>
        {l.summary ? <T color={C.muted} style={{ marginTop: 4 }}>{l.summary}</T> : null}
        {progress && <View style={{ marginTop: 12 }}><ProgressBar value={progress.percent} green={progress.percent >= 100} /></View>}
        {l.videoUrl && /^https?:/.test(l.videoUrl) && <Button label="Voir la vidéo" kind="outline" small icon={CirclePlay} style={{ marginTop: 14, alignSelf: 'flex-start' }} onPress={() => Linking.openURL(l.videoUrl!).catch(() => {})} />}
        <View style={{ marginTop: 18 }}>{l.content ? <Markdown>{l.content}</Markdown> : <T v="small">Contenu à venir.</T>}</View>
      </Card>
      {l.exercises.length > 0 && <T v="section" style={{ marginTop: 6 }}>Exercices d'entraînement</T>}
      {l.exercises.map((ex, i) => <ExerciseCard key={ex.id} ex={ex} n={i + 1} tutor={student} />)}
      {student && (
        <Card blue>
          <T v="item">Besoin d'aide ?</T>
          <T v="small" style={{ marginBottom: 12 }}>Pose ta question au tuteur sur cette leçon.</T>
          <Button label="Demander au tuteur" kind="outline" icon={Bot} onPress={() => router.push(`/tutor?lessonId=${id}` as Href)} />
        </Card>
      )}
    </Screen>
  );
}

function ExerciseCard({ ex, n, tutor }: { ex: Exercise; n: number; tutor: boolean }) {
  const router = useRouter();
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const reveal = async () => {
    if (solution !== null) { setSolution(null); return; }
    setBusy(true); setError(null);
    try { setSolution((ex.solution ?? (await getCached<Exercise>(`/api/exercises/${ex.id}/solution`)).solution) || 'Pas de solution fournie.'); } catch (e) { setError(messageOf(e)); } finally { setBusy(false); }
  };
  return (
    <Card>
      <Row between style={{ alignItems: 'flex-start' }}><T v="item" style={{ flex: 1 }}>Exercice {n} · {ex.title}</T><Badge tone={LEVEL[ex.difficulty][0]} label={LEVEL[ex.difficulty][1]} /></Row>
      <View style={{ marginTop: 10 }}><Markdown>{ex.statement}</Markdown></View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 14 }}>
        {ex.hint && <Button small kind="ghost" icon={Lightbulb} label={hint ? "Cacher l'indice" : 'Indice'} onPress={() => setHint(!hint)} />}
        <Button small kind="ghost" icon={Eye} busy={busy} label={solution !== null ? 'Cacher la solution' : 'Voir la solution'} onPress={reveal} />
        {tutor && <Button small kind="ghost" icon={Bot} label="Aide du tuteur" onPress={() => router.push(`/tutor?exerciseId=${ex.id}` as Href)} />}
      </View>
      {hint && ex.hint && <View style={{ marginTop: 12 }}><Notice><Markdown color={C.primary} size={14.5}>{ex.hint}</Markdown></Notice></View>}
      {solution !== null && <View style={{ marginTop: 12, backgroundColor: TONES.success.bg, borderRadius: 14, padding: 14 }}><Markdown size={14.5}>{solution}</Markdown></View>}
      {error && <View style={{ marginTop: 12 }}><ErrorBox message={error} /></View>}
    </Card>
  );
}
