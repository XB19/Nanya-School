import { useLocalSearchParams } from 'expo-router';
import { Printer } from 'lucide-react-native';
import { View } from 'react-native';
import { Badge, Button, Card, ErrorBox, Item, Loader, Notice, Row, Screen, T } from '../../components/ui';
import { useApi } from '../../lib/cache';
import { fmtDate, fmtScore, mention, termLabel } from '../../lib/format';
import { esc, printPage } from '../../lib/print';
import type { ReportCard } from '../../lib/types';
import { C } from '../../theme';

export default function ReportCardScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: r, error, reload, refreshing } = useApi<ReportCard>(`/api/report-cards/${id}`);
  if (error) return <Screen title="Bulletin"><ErrorBox message={error} onRetry={reload} /></Screen>;
  if (!r) return <Screen title="Bulletin"><Loader /></Screen>;
  const m = mention(r.generalAverage);
  const print = () => printPage('Bulletin scolaire', `<h1>Bulletin · ${esc(termLabel[r.term])}</h1><p>${esc(r.studentName)} · ${esc(r.levelName)} · ${esc(r.academicYear)}</p>
    <div class="big">${esc(fmtScore(r.generalAverage))} / 20</div>${r.rank ? `<p>Rang : ${esc(r.rank)} / ${esc(r.classSize)}</p>` : ''}
    <table><tr><th>Matière</th><th>Coef.</th><th>Moyenne</th><th>Min / Max</th><th>Appréciation</th></tr>${r.entries.map((e) => `<tr><td>${esc(e.subjectName)}</td><td>${esc(e.coefficient)}</td><td>${esc(fmtScore(e.average))}</td><td>${esc(fmtScore(e.minAverageInLevel))} / ${esc(fmtScore(e.maxAverageInLevel))}</td><td>${esc(e.appreciation)}</td></tr>`).join('')}</table>
    ${r.generalAppreciation ? `<p><b>Appréciation générale :</b> ${esc(r.generalAppreciation)}</p>` : ''}`).catch(() => {});
  return (
    <Screen title="Bulletin" onRefresh={reload} refreshing={refreshing}>
      <Card>
        <T v="eyebrow">Bulletin scolaire · {r.academicYear}</T>
        <T v="title" style={{ fontSize: 23 }}>{termLabel[r.term]}</T>
        <T v="small">{[r.studentName, r.levelName].filter(Boolean).join(' · ')}</T>
        <T v="big" style={{ marginTop: 8 }}>{fmtScore(r.generalAverage)}<T v="section" color={C.muted}> /20</T></T>
        <Row><Badge tone={m.tone} label={m.label} />{r.rank && <Badge label={`Rang : ${r.rank} / ${r.classSize}`} />}</Row>
      </Card>
      <Card title="Matières">
        {r.entries.map((e, i) => (
          <Item key={e.id} first={i === 0} title={e.subjectName} right={<Badge tone={mention(e.average).tone} label={`${fmtScore(e.average)}/20`} />}
            sub={`Coef. ${e.coefficient} · ${e.gradeCount} note(s) · classe : ${fmtScore(e.minAverageInLevel)} à ${fmtScore(e.maxAverageInLevel)}${e.appreciation ? `\n${e.appreciation}` : ''}`} />
        ))}
      </Card>
      {r.generalAppreciation && <Notice title="Appréciation générale">{r.generalAppreciation}</Notice>}
      <View style={{ gap: 8 }}>
        <Button label="Imprimer ou enregistrer en PDF" kind="outline" icon={Printer} onPress={print} />
        {r.publishedAt && <T v="tiny" style={{ textAlign: 'center' }}>Publié le {fmtDate(r.publishedAt)}</T>}
      </View>
    </Screen>
  );
}
