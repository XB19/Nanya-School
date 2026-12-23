import { CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { AssessmentSummary, Level, Submission } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { Badge, Card, Empty, Loader, PageHeader } from '../../components/ui';
import { fmtDateTime, fmtScore } from '../../utils/format';
import { groupBy } from '../../utils/filters';
import { useFetch } from '../../utils/useFetch';

export default function Corrections() {
  const user = useUser();
  const [assessmentId, setAssessmentId] = useState('');
  const pending = useFetch(() => (user.role === 'TEACHER' ? api.get<Submission[]>('/api/submissions/pending') : Promise.resolve([])), []);
  const assessments = useFetch(() => api.get<AssessmentSummary[]>('/api/assessments'), []);
  const levels = useFetch(() => api.get<Level[]>('/api/levels'), []);
  const copies = useFetch(() => (assessmentId ? api.get<Submission[]>(`/api/assessments/${assessmentId}/submissions`) : Promise.resolve([])), [assessmentId]);

  return (
    <>
      <PageHeader title="Corrections" subtitle="Corrigez les questions ouvertes et consultez toutes les copies." />
      {user.role === 'TEACHER' && (
        <Card title="Copies à corriger" className="mb-3">
          {pending.loading ? <Loader /> : !pending.data?.length ? <Empty title="Tout est corrigé !" icon={<CheckCircle2 />} /> : (
            <SubmissionTable rows={pending.data} />
          )}
        </Card>
      )}
      <Card title="Copies par évaluation" action={
        <select className="select" style={{ width: 'auto', minWidth: 260 }} value={assessmentId} onChange={(e) => setAssessmentId(e.target.value)}>
          <option value="">Choisir une évaluation…</option>
          {groupBy(assessments.data ?? [], (a) => a.levelName, (a) => levels.data?.find((l) => l.name === a.levelName)?.position ?? 0).map((g) => (
            <optgroup key={g.name} label={g.name}>{g.items.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}</optgroup>
          ))}
        </select>
      }>
        {!assessmentId ? <Empty title="Sélectionnez une évaluation" icon={<ClipboardCheck />} />
          : copies.loading ? <Loader /> : !copies.data?.length ? <Empty title="Aucune copie rendue" /> : <SubmissionTable rows={copies.data} />}
      </Card>
    </>
  );
}

function SubmissionTable({ rows }: { rows: Submission[] }) {
  return (
    <table className="table">
      <thead><tr><th>Élève</th><th>Évaluation</th><th>Rendue le</th><th>Statut</th><th className="num">Note</th><th /></tr></thead>
      <tbody>
        {rows.map((s) => (
          <tr key={s.id}>
            <td className="strong">{s.studentName}</td>
            <td>{s.assessmentTitle}<div className="tiny muted">{s.subjectName} · tentative {s.attemptNumber}</div></td>
            <td className="small">{fmtDateTime(s.submittedAt)}</td>
            <td>{s.status === 'GRADED' ? <Badge tone="success">Corrigée</Badge> : <Badge tone="warning">À corriger</Badge>}</td>
            <td className="num strong">{s.status === 'GRADED' ? `${fmtScore(s.scoreOn20)}/20` : '—'}</td>
            <td className="num"><Link to={`/submissions/${s.id}`} className="btn btn-outline btn-sm">{s.status === 'GRADED' ? 'Voir' : 'Corriger'}</Link></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
