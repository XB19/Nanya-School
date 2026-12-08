import { ArrowLeft, Printer } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { ReportCard } from '../api/types';
import { Badge, Card, ErrorBox, Loader } from '../components/ui';
import { fmtDate, fmtScore, mention, termLabel } from '../utils/format';
import { useFetch } from '../utils/useFetch';

export default function ReportCardPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: r, loading, error, reload } = useFetch(() => api.get<ReportCard>(`/api/report-cards/${id}`), [id]);
  if (loading) return <Loader />;
  if (error || !r) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const m = mention(r.generalAverage);
  const totalCoef = r.entries.reduce((s, e) => s + e.coefficient, 0);

  return (
    <>
      <div className="row between mb-2">
        <button className="link row" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Retour</button>
        <button className="btn btn-outline btn-sm" onClick={() => window.print()}><Printer /> Imprimer</button>
      </div>
      <Card>
        <div className="row between wrap">
          <div className="row">
            <img src="/logo.jpeg" alt="" style={{ width: 56, height: 56, objectFit: 'contain' }} />
            <div>
              <div className="eyebrow">Bulletin scolaire · {r.academicYear}</div>
              <h1 className="page-title" style={{ fontSize: 26 }}>{termLabel[r.term]}</h1>
              <div className="muted">{r.studentName} · {r.levelName ?? ''}</div>
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="big-number" style={{ fontSize: 48 }}>{fmtScore(r.generalAverage)}<small> /20</small></div>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <Badge tone={m.tone}>{m.label}</Badge>
              {r.rank && <Badge tone="info">Rang : {r.rank} / {r.classSize}</Badge>}
            </div>
          </div>
        </div>

        <table className="table mt-3">
          <thead>
            <tr><th>Matière</th><th className="num">Coef.</th><th className="num">Moyenne</th><th className="num">Min / Max niveau</th><th>Appréciation</th></tr>
          </thead>
          <tbody>
            {r.entries.map((e) => (
              <tr key={e.id}>
                <td className="strong">{e.subjectName}<div className="tiny muted">{e.gradeCount} note(s)</div></td>
                <td className="num">{e.coefficient}</td>
                <td className="num"><Badge tone={mention(e.average).tone}>{fmtScore(e.average)}</Badge></td>
                <td className="num small muted">{fmtScore(e.minAverageInLevel)} / {fmtScore(e.maxAverageInLevel)}</td>
                <td className="small">{e.appreciation ?? '—'}</td>
              </tr>
            ))}
            <tr>
              <td className="strong">Moyenne générale</td><td className="num">{totalCoef}</td>
              <td className="num strong">{fmtScore(r.generalAverage)}</td><td /><td />
            </tr>
          </tbody>
        </table>

        {r.generalAppreciation && (
          <div className="alert info mt-3"><div><strong>Appréciation générale : </strong>{r.generalAppreciation}</div></div>
        )}
        {r.publishedAt && <p className="tiny muted mt-2">Publié le {fmtDate(r.publishedAt)}</p>}
      </Card>
    </>
  );
}
