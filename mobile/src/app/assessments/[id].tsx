import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Circle, CircleDot, Send, Square, SquareCheck } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ask, Badge, Button, Card, ErrorBox, Input, Loader, Notice, Row, Screen, T } from '../../components/ui';
import { api, isOffline, messageOf } from '../../lib/api';
import { useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { assessmentTypeLabel, fmtDateTime, fmtScore } from '../../lib/format';
import { useUnread } from '../../lib/notifications';
import { store } from '../../lib/storage';
import type { AssessmentDetail, QuestionView, Submission } from '../../lib/types';
import { C } from '../../theme';

interface Answer { choiceIds: number[]; text: string }
interface Draft { startedAt: number; answers: Record<number, Answer> }
const NONE: Answer = { choiceIds: [], text: '' };

/** Passer une évaluation. Les réponses sont gardées sur le téléphone jusqu'à l'envoi. */
export default function AssessmentScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const user = useUser();
  const router = useRouter();
  const { refresh } = useUnread();
  const detail = useApi<AssessmentDetail>(`/api/assessments/${id}`);
  const subs = useApi<Submission[]>(`/api/students/${user.id}/submissions`);
  const key = `draft:${user.id}:${id}`;
  const [draft, setDraft] = useState<Draft | null>(null);
  const sent = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    store.get<Draft>(key).then((d) => {
      const v = d ?? { startedAt: Date.now(), answers: {} };
      setDraft(v);
      if (!d) store.set(key, v);
    });
  }, [key]);
  const update = useCallback((qid: number, a: Answer) => setDraft((d) => {
    if (!d || sent.current) return d;
    const v = { ...d, answers: { ...d.answers, [qid]: a } };
    store.set(key, v);
    return v;
  }), [key]);

  if (detail.error) return <Screen title="Évaluation"><ErrorBox message={detail.error} onRetry={detail.reload} /></Screen>;
  if (!detail.data || !draft) return <Screen title="Évaluation"><Loader /></Screen>;
  const { summary: a, questions, instructions } = detail.data;
  const mine = (subs.data ?? []).filter((x) => x.assessmentId === id);
  const left = a.maxAttempts ? a.maxAttempts - mine.length : null;
  const get = (q: number) => draft.answers[q] ?? NONE;
  const answered = questions.filter((q) => get(q.id).choiceIds.length > 0 || get(q.id).text.trim()).length;
  const student = user.role === 'STUDENT';

  const submit = async () => {
    const missing = questions.length - answered;
    if (!await ask('Rendre la copie ?', missing ? `${missing} question(s) sans réponse. Tu ne pourras plus modifier ta copie.` : 'Tu ne pourras plus modifier ta copie.', 'Rendre')) return;
    setBusy(true); setError(null);
    try {
      const sub = await api.post<Submission>(`/api/assessments/${id}/submissions`, {
        answers: questions.map((q) => ({ questionId: q.id, choiceIds: get(q.id).choiceIds, text: get(q.id).text || undefined })),
      });
      sent.current = true;
      await store.del(key);
      refresh();
      router.replace(`/submissions/${sub.id}` as Href);
    } catch (e) {
      setError(isOffline(e) ? 'Pas de connexion : ta copie n\'est pas confirmée. Tes réponses sont gardées sur ce téléphone. Quand Internet revient, regarde d\'abord dans « Mes copies » si elle est arrivée, sinon rends-la de nouveau.' : messageOf(e));
      setBusy(false);
    }
  };

  return (
    <Screen title={a.title} footer={student && (
      <View style={{ gap: 10 }}>
        {error && <ErrorBox message={error} />}
        <Row between>
          <View><T v="strong">{answered}/{questions.length} réponses</T>{a.durationMinutes ? <Countdown end={draft.startedAt + a.durationMinutes * 60_000} /> : null}</View>
          <Button label="Rendre ma copie" icon={Send} busy={busy} disabled={left === 0} onPress={submit} />
        </Row>
      </View>
    )}>
      <Card>
        <Row><Badge label={assessmentTypeLabel[a.type]} />{a.countsInGrades && <Badge tone="cyan" label={`Compte dans la moyenne (coef. ${a.coefficient})`} />}</Row>
        <T v="title" style={{ fontSize: 22, lineHeight: 29, marginTop: 10 }}>{a.title}</T>
        <T v="small">{[a.subjectName, `${questions.length} questions`, `${a.maxScore} points`, a.durationMinutes && `${a.durationMinutes} min`].filter(Boolean).join(' · ')}</T>
        {a.dueAt && <T v="small">À rendre avant le {fmtDateTime(a.dueAt)}</T>}
        {instructions ? <T style={{ marginTop: 8 }}>{instructions}</T> : null}
      </Card>
      {left === 0 ? <Notice tone="warning">Tu as utilisé tous tes essais pour cette évaluation.</Notice>
        : mine.length > 0 && <Notice>{`Dernière copie : ${mine[0].status === 'GRADED' ? `${fmtScore(mine[0].scoreOn20)}/20` : 'en correction'}.${left ? ` Il te reste ${left} essai(s).` : ''}`}</Notice>}
      {questions.map((q, i) => (
        <Card key={q.id}>
          <Row between><T v="strong">Question {i + 1}</T><T v="tiny">{q.points} pt{q.points > 1 ? 's' : ''}</T></Row>
          <T style={{ marginTop: 6, color: C.text }}>{q.text}</T>
          <QuestionInput q={q} value={get(q.id)} disabled={!student || left === 0 || busy} onChange={(v) => update(q.id, v)} />
        </Card>
      ))}
    </Screen>
  );
}

function Countdown({ end }: { end: number }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const s = Math.max(0, Math.round((end - now) / 1000));
  return <T v="small" color={s < 60 ? C.danger : C.muted}>{s === 0 ? 'Temps écoulé : rends ta copie' : `Temps restant : ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`}</T>;
}

function QuestionInput({ q, value, disabled, onChange }: { q: QuestionView; value: Answer; disabled: boolean; onChange: (v: Answer) => void }) {
  if (q.type === 'SHORT_ANSWER' || q.type === 'OPEN') {
    return <View style={{ marginTop: 10 }}><Input label="Ta réponse" multiline={q.type === 'OPEN'} editable={!disabled} value={value.text} onChangeText={(text) => onChange({ ...value, text })} /></View>;
  }
  const many = q.type === 'MULTIPLE_CHOICE';
  return (
    <View style={{ gap: 9, marginTop: 12 }}>
      {many && <T v="tiny">Plusieurs réponses possibles</T>}
      {q.choices.map((c) => {
        const on = value.choiceIds.includes(c.id);
        const Icon = many ? (on ? SquareCheck : Square) : on ? CircleDot : Circle;
        return (
          <Pressable key={c.id} disabled={disabled} accessibilityRole={many ? 'checkbox' : 'radio'} accessibilityState={{ checked: on, disabled }}
            onPress={() => onChange({ ...value, choiceIds: !many ? [c.id] : on ? value.choiceIds.filter((x) => x !== c.id) : [...value.choiceIds, c.id] })}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 11, padding: 13, borderRadius: 12, borderWidth: 1.5, borderColor: on ? C.primary : C.border, backgroundColor: on ? C.primary50 : C.panel }}>
            <Icon size={20} color={on ? C.primary : C.muted2} /><T style={{ flex: 1, color: C.text }}>{c.text}</T>
          </Pressable>
        );
      })}
    </View>
  );
}
