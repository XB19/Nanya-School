import { FileText } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api/client';
import type { Grade, ReportCard, Term } from '../api/types';
import { fmtDate, fmtScore, mention, termLabel } from '../utils/format';
import { useFetch } from '../utils/useFetch';
import { Badge, Card, Empty, ErrorBox, Loader } from './ui';

/** Carnet de notes + bulletins publiés d'un élève (élève ou parent). */
export default function GradesView({ studentId, gradesPath, reportCardsPath }: {
  studentId: number; gradesPath: string; reportCardsPath: string;
}) {
  const [term, setTerm] = useState<Term | ''>('');
  const grades = useFetch(() => api.get<Grade[]>(`${gradesPath}${qs({ term })}`), [studentId, term]);
  const cards = useFetch(() => api.get<ReportCard[]>(reportCardsPath), [studentId]);

  // Moyennes par matière calculées à partir des notes affichées
  const bySubject = new Map<string, { sum: number; coef: number }>();
  grades.data?.forEach((g) => {
    const cur = bySubject.get(g.subjectName) ?? { sum: 0, coef: 0 };
    bySubject.set(g.subjectName, { sum: cur.sum + g.value * g.coefficient, coef: cur.coef + g.coefficient });
  });

  return (
    <div className="grid grid-main-r">
      <Card title="Carnet de notes" action={
        <select className="select" style={{ width: 'auto' }} value={term} onChange={(e) => setTerm(e.target.value as Term | '')}>
          <option value="">Toute l'année</option>
          {(Object.keys(termLabel) as Term[]).map((t) => <option key={t} value={t}>{termLabel[t]}</option>)}
        </select>
      }>
        {grades.loading ? <Loader /> : grades.error ? <ErrorBox message={grades.error} /> : !grades.data?.length ? (
          <Empty title="Aucune note pour cette période" />
        ) : (
          <>
            <div className="row wrap mb-3">
              {[...bySubject.entries()].map(([name, v]) => {
                const avg = v.sum / v.coef;
                return <Badge key={name} tone={mention(avg).tone}>{name} : {fmtScore(avg)}</Badge>;
              })}
            </div>
            <table className="table">
              <thead><tr><th>Date</th><th>Matière</th><th>Intitulé</th><th className="num">Coef.</th><th className="num">Note</th></tr></thead>
              <tbody>
                {grades.data.map((g) => (
                  <tr key={g.id}>
                    <td className="small muted">{fmtDate(g.date)}</td>
                    <td className="strong">{g.subjectName}</td>
                    <td>{g.label}{g.comment && <div className="tiny muted">{g.comment}</div>}</td>
                    <td className="num">{g.coefficient}</td>
                    <td className="num"><Badge tone={mention(g.value).tone}>{fmtScore(g.value)}/20</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </Card>

      <Card title="Bulletins">
        {cards.loading ? <Loader /> : !cards.data?.length ? (
          <Empty title="Aucun bulletin publié" icon={<FileText />}>Les bulletins apparaissent ici dès leur publication.</Empty>
        ) : (
          cards.data.map((r) => (
            <Link key={r.id} to={`/report-cards/${r.id}`} className="list-item">
              <div className="list-icon"><FileText /></div>
              <div style={{ flex: 1 }}>
                <div className="list-title blue">{termLabel[r.term]}</div>
                <div className="list-sub">{r.academicYear}{r.rank ? ` · ${r.rank}e / ${r.classSize}` : ''}</div>
              </div>
              <strong>{fmtScore(r.generalAverage)}/20</strong>
            </Link>
          ))
        )}
      </Card>
    </div>
  );
}
