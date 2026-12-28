import { CircleCheck, ClipboardList, FilePen, Lock } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { TabPage } from '../../components/TabPage';
import { Badge, Card, Chips, Empty, ErrorBox, IconTile, Item, Loader } from '../../components/ui';
import { useUser } from '../../lib/auth';
import { useApi } from '../../lib/cache';
import { assessmentTypeLabel, fmtDateTime, fmtScore, mention } from '../../lib/format';
import type { AssessmentSummary, Submission } from '../../lib/types';

export default function Assessments() {
  const user = useUser();
  const list = useApi<AssessmentSummary[]>('/api/assessments');
  const subs = useApi<Submission[]>(`/api/students/${user.id}/submissions`);
  const [tab, setTab] = useState('todo');
  const reload = () => { list.reload(); subs.reload(); };
  const mine = subs.data ?? [];
  const count = (id: number) => mine.filter((x) => x.assessmentId === id).length;
  const isClosed = (a: AssessmentSummary) => !!a.dueAt && new Date(a.dueAt).getTime() < Date.now();
  const todo = (list.data ?? []).filter((a) => count(a.id) === 0 && !isClosed(a));
  const missed = (list.data ?? []).filter((a) => count(a.id) === 0 && isClosed(a));
  const retry = (a: AssessmentSummary) => count(a.id) > 0 && (!a.maxAttempts || count(a.id) < a.maxAttempts) && !isClosed(a);
  const again = (list.data ?? []).filter(retry);
  const error = list.error ?? subs.error;
  const row = (a: AssessmentSummary, i: number, right?: React.ReactNode) => {
    const closed = isClosed(a);
    const soon = !!a.availableFrom && new Date(a.availableFrom).getTime() > Date.now();
    return (
      <Item key={a.id} first={i === 0} title={a.title} to={closed || soon ? undefined : `/assessments/${a.id}`} left={<IconTile icon={closed || soon ? Lock : FilePen} tone={closed ? 'neutral' : 'info'} />}
        sub={`${a.subjectName} · ${assessmentTypeLabel[a.type]} · ${a.questionCount} questions${a.durationMinutes ? ` · ${a.durationMinutes} min` : ''}${soon ? `\nOuvre le ${fmtDateTime(a.availableFrom)}` : a.dueAt ? `\n${closed ? 'Était à rendre' : 'À rendre'} avant le ${fmtDateTime(a.dueAt)}` : ''}`}
        right={closed ? <Badge tone="neutral" label="Fermée" /> : right} />
    );
  };
  return (
    <TabPage title="Évaluations" subtitle="Quiz, tests et devoirs." onRefresh={reload} refreshing={list.refreshing}>
      <Chips value={tab} onChange={setTab} options={[{ value: 'todo', label: 'À faire', count: todo.length }, { value: 'done', label: 'Mes copies', count: mine.length }]} />
      {error ? <ErrorBox message={error} onRetry={reload} /> : list.loading || subs.loading ? <Loader /> : tab === 'todo' ? (
        <View style={{ gap: 16 }}>
          <Card>{todo.length === 0 ? <Empty title="Tout est fait !" icon={CircleCheck}>Aucune évaluation à faire pour le moment.</Empty> : todo.map((a, i) => row(a, i))}</Card>
          {again.length > 0 && <Card title="À refaire si tu veux">{again.map((a, i) => row(a, i, <Badge tone="cyan" label={a.maxAttempts ? `${a.maxAttempts - count(a.id)} essai(s)` : 'Refaire'} />))}</Card>}
          {missed.length > 0 && <Card title="Date dépassée">{missed.map((a, i) => row(a, i))}</Card>}
        </View>
      ) : (
        <Card>
          {mine.length === 0 ? <Empty title="Aucune copie rendue" icon={ClipboardList} /> : mine.map((x, i) => (
            <Item key={x.id} first={i === 0} to={`/submissions/${x.id}`} title={x.assessmentTitle} sub={`${x.subjectName} · rendue le ${fmtDateTime(x.submittedAt)}`}
              right={x.status === 'GRADED' ? <Badge tone={mention(x.scoreOn20).tone} label={`${fmtScore(x.scoreOn20)}/20`} /> : <Badge tone="cyan" label="En correction" />} />
          ))}
        </Card>
      )}
    </TabPage>
  );
}
