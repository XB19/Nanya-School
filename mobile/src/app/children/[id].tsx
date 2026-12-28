import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Avatar, Badge, Card, Chips, Empty, ErrorBox, Item, Loader, Row, Screen, T } from '../../components/ui';
import { useApi } from '../../lib/cache';
import { fmtDateTime, fmtScore, mention } from '../../lib/format';
import { classOf } from '../../lib/search';
import type { StudentDashboard, Submission, User } from '../../lib/types';
import { Fees, useAccount } from '../../views/Fees';
import { Grades } from '../../views/Grades';
import { Overview } from '../../views/Overview';
import { SchoolLife } from '../../views/SchoolLife';

const TABS = [['progress', 'Progression'], ['grades', 'Notes et bulletins'], ['assessments', 'Évaluations'], ['life', 'Vie scolaire'], ['fees', 'Scolarité']];

export default function ChildScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id);
  const [tab, setTab] = useState('progress');
  const children = useApi<User[]>('/api/parent/children');
  const child = children.data?.find((c) => c.id === id);
  const base = `/api/parent/children/${id}`;
  if (children.error) return <Screen title="Mon enfant"><ErrorBox message={children.error} onRetry={children.reload} /></Screen>;
  if (!children.data) return <Screen title="Mon enfant"><Loader /></Screen>;
  if (!child) return <Screen title="Mon enfant"><ErrorBox message="Cet élève n'est pas rattaché à votre compte." /></Screen>;
  return (
    <Screen title={`${child.firstName} ${child.lastName}`}>
      <Row><Avatar first={child.firstName} last={child.lastName} size={54} /><View style={{ flex: 1 }}><T v="section">{child.firstName} {child.lastName}</T><T v="small">{child.schoolClassName ?? (classOf(child) || 'Classe non renseignée')}</T></View></Row>
      <Chips value={tab} onChange={setTab} options={TABS.map(([value, label]) => ({ value, label }))} />
      {tab === 'progress' && <Progress path={`${base}/progress`} />}
      {tab === 'grades' && <Grades gradesPath={`${base}/grades`} cardsPath={`${base}/report-cards`} />}
      {tab === 'assessments' && <Copies path={`${base}/submissions`} />}
      {tab === 'life' && <SchoolLife studentId={id} timetablePath={`/api/students/${id}/timetable`} emptyText={`${child.firstName} n'est pas encore affecté(e) à une classe`} />}
      {tab === 'fees' && <ChildFees id={id} />}
    </Screen>
  );
}

function Progress({ path }: { path: string }) {
  const { data, error, reload } = useApi<StudentDashboard>(path);
  return error ? <ErrorBox message={error} onRetry={reload} /> : data ? <Overview d={data} /> : <Loader />;
}
function ChildFees({ id }: { id: number }) { return <Fees account={useAccount(id)} />; }
function Copies({ path }: { path: string }) {
  const { data, error, reload } = useApi<Submission[]>(path);
  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Loader />;
  return (
    <Card title="Copies rendues">
      {data.length === 0 ? <Empty title="Aucune copie rendue" /> : data.map((x, i) => (
        <Item key={x.id} first={i === 0} to={`/submissions/${x.id}`} title={x.assessmentTitle} sub={`${x.subjectName} · ${fmtDateTime(x.submittedAt)}`}
          right={x.status === 'GRADED' ? <Badge tone={mention(x.scoreOn20).tone} label={`${fmtScore(x.scoreOn20)}/20`} /> : <Badge tone="cyan" label="En correction" />} />
      ))}
    </Card>
  );
}
