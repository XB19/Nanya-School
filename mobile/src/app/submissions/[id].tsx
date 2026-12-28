import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';
import { Badge, Card, ErrorBox, Loader, Notice, Row, Screen, T } from '../../components/ui';
import { useApi } from '../../lib/cache';
import { fmtDateTime, fmtScore, mention } from '../../lib/format';
import type { Submission } from '../../lib/types';
import { C } from '../../theme';

export default function SubmissionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: x, error, reload, refreshing } = useApi<Submission>(`/api/submissions/${id}`);
  if (error) return <Screen title="Copie"><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!x) return <Screen title="Copie"><Loader /></Screen>;
  const graded = x.status === 'GRADED';
  const m = mention(graded ? x.scoreOn20 : null);
  return (
    <Screen title={x.assessmentTitle} onRefresh={reload} refreshing={refreshing}>
      <Card>
        <T v="small">{x.subjectName} · essai n° {x.attemptNumber} · rendue le {fmtDateTime(x.submittedAt)}</T>
        <T v="section" style={{ marginTop: 2 }}>{x.assessmentTitle}</T>
        {graded ? (
          <><Row between style={{ marginTop: 10 }}><T v="big">{fmtScore(x.scoreOn20)}<T v="section" color={C.muted}> /20</T></T><Badge tone={m.tone} label={m.label} /></Row><T v="small">{fmtScore(x.score)} / {fmtScore(x.maxScore)} points</T></>
        ) : (
          <View style={{ marginTop: 10, gap: 8 }}><Badge tone="cyan" label="En cours de correction" /><T v="small">Score provisoire : {fmtScore(x.score)} / {fmtScore(x.maxScore)} points. Les questions ouvertes sont corrigées par l'enseignant.</T></View>
        )}
        {x.teacherFeedback && <View style={{ marginTop: 12 }}><Notice title="Appréciation">{x.teacherFeedback}</Notice></View>}
      </Card>
      {x.answers?.map((a, i) => {
        const wait = a.pointsAwarded === null || a.pointsAwarded === undefined;
        return (
          <Card key={a.id}>
            <Row between><T v="strong">Question {i + 1}</T>{wait ? <Badge tone="warning" label="À corriger" /> : <Badge tone={a.correct ? 'success' : a.pointsAwarded! > 0 ? 'warning' : 'danger'} label={`${fmtScore(a.pointsAwarded)}/${fmtScore(a.maxPoints)}`} />}</Row>
            <T style={{ marginTop: 6, color: C.text }}>{a.questionText}</T>
            <View style={{ backgroundColor: C.soft, borderRadius: 12, padding: 12, marginTop: 10 }}>
              <T v="tiny">Réponse donnée</T><T>{a.text || (a.choiceTexts?.length ? a.choiceTexts.join(', ') : 'Pas de réponse')}</T>
            </View>
            {a.explanation && !wait && <View style={{ marginTop: 10 }}><Notice tone="success">{a.explanation}</Notice></View>}
            {a.comment && <View style={{ marginTop: 10 }}><Notice title="Commentaire">{a.comment}</Notice></View>}
          </Card>
        );
      })}
    </Screen>
  );
}
