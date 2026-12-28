import { FileText } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '../lib/cache';
import { fmtDate, fmtScore, mention, termLabel } from '../lib/format';
import type { Grade, ReportCard, Term } from '../lib/types';
import { Badge, Card, Chips, Empty, ErrorBox, IconTile, Item, Loader, T } from '../components/ui';

/** Bulletins publiés et carnet de notes d'un élève. */
export function Grades({ gradesPath, cardsPath }: { gradesPath: string; cardsPath: string }) {
  const [term, setTerm] = useState<Term | ''>('');
  const grades = useApi<Grade[]>(gradesPath);
  const cards = useApi<ReportCard[]>(cardsPath);
  const shown = (grades.data ?? []).filter((g) => !term || g.term === term);
  const bySubject = new Map<string, { sum: number; coef: number }>();
  shown.forEach((g) => {
    const cur = bySubject.get(g.subjectName) ?? { sum: 0, coef: 0 };
    bySubject.set(g.subjectName, { sum: cur.sum + g.value * g.coefficient, coef: cur.coef + g.coefficient });
  });
  return (
    <>
      <Card title="Bulletins">
        {cards.loading ? <Loader /> : cards.error ? <ErrorBox message={cards.error} onRetry={cards.reload} /> : !cards.data?.length
          ? <Empty title="Aucun bulletin publié" icon={FileText}>Les bulletins apparaissent ici dès leur publication.</Empty>
          : cards.data.map((r, i) => (
            <Item key={r.id} first={i === 0} left={<IconTile icon={FileText} />} title={termLabel[r.term]} to={`/report-cards/${r.id}`}
              sub={`${r.academicYear}${r.rank ? ` · rang ${r.rank} / ${r.classSize}` : ''}`} right={<T v="strong">{fmtScore(r.generalAverage)}/20</T>} />
          ))}
      </Card>
      <Card title="Carnet de notes">
        <Chips value={term} onChange={(v) => setTerm(v as Term | '')}
          options={[{ value: '', label: "Toute l'année" }, ...(Object.keys(termLabel) as Term[]).map((t) => ({ value: t, label: termLabel[t] }))]} />
        {grades.loading ? <Loader /> : grades.error ? <View style={{ marginTop: 12 }}><ErrorBox message={grades.error} onRetry={grades.reload} /></View>
          : !shown.length ? <Empty title="Aucune note pour cette période" /> : (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 14 }}>
                {[...bySubject].map(([name, v]) => <Badge key={name} tone={mention(v.sum / v.coef).tone} label={`${name} : ${fmtScore(v.sum / v.coef)}`} />)}
              </View>
              {shown.map((g) => (
                <Item key={g.id} title={g.subjectName} sub={`${g.label} · ${fmtDate(g.date)} · coef. ${g.coefficient}${g.comment ? `\n${g.comment}` : ''}`}
                  right={<Badge tone={mention(g.value).tone} label={`${fmtScore(g.value)}/20`} />} to={g.submissionId ? `/submissions/${g.submissionId}` : undefined} />
              ))}
            </>
          )}
      </Card>
    </>
  );
}
