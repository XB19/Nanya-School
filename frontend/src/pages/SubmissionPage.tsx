import { ArrowLeft, CheckCircle2, Save, XCircle } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { Submission } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { Badge, Card, ErrorBox, Loader } from '../components/ui';
import { fmtDateTime, fmtScore, mention } from '../utils/format';
import { useFetch } from '../utils/useFetch';

/** Copie d'un élève : résultat détaillé, et correction des questions ouvertes pour l'enseignant. */
export default function SubmissionPage() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const staff = user.role === 'TEACHER' || user.role === 'ADMIN';
  const [points, setPoints] = useState<Record<number, string>>({});
  const [comments, setComments] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const { data: s, loading, error, reload, setData } = useFetch(() => api.get<Submission>(`/api/submissions/${id}`), [id]);
  if (loading) return <Loader />;
  if (error || !s) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const m = mention(s.status === 'GRADED' ? s.scoreOn20 : null);

  const save = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const answers = Object.entries(points).filter(([, v]) => v !== '')
        .map(([answerId, v]) => ({ answerId: Number(answerId), points: Number(v.replace(',', '.')), comment: comments[Number(answerId)] }));
      const updated = await api.patch<Submission>(`/api/submissions/${s.id}/grade`, { answers, feedback: feedback ?? s.teacherFeedback });
      setData(updated);
      setPoints({});
      setMsg({ tone: 'success', text: updated.status === 'GRADED' ? 'Copie corrigée. L\'élève et ses parents ont été notifiés.' : 'Correction enregistrée.' });
    } catch (e) {
      setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' });
    } finally { setBusy(false); }
  };

  return (
    <>
      <button className="link row mb-2" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Retour</button>
      <div className="grid grid-main-r">
        <div>
          <Card>
            <div className="small muted">{s.subjectName} · tentative n°{s.attemptNumber} · rendue le {fmtDateTime(s.submittedAt)}</div>
            <h1 className="page-title mt-1" style={{ fontSize: 28 }}>{s.assessmentTitle}</h1>
            {staff && <p className="muted">Copie de <strong>{s.studentName}</strong></p>}
          </Card>

          <div className="mt-3">
            {s.answers?.map((a, i) => {
              const pending = a.pointsAwarded === null || a.pointsAwarded === undefined;
              return (
                <div key={a.id} className="question">
                  <div className="row between">
                    <strong>Question {i + 1}</strong>
                    {pending ? <Badge tone="warning">À corriger</Badge>
                      : a.correct ? <Badge tone="success"><CheckCircle2 size={13} /> {fmtScore(a.pointsAwarded)}/{a.maxPoints}</Badge>
                        : <Badge tone="danger"><XCircle size={13} /> {fmtScore(a.pointsAwarded)}/{a.maxPoints}</Badge>}
                  </div>
                  <p className="mt-1">{a.questionText}</p>
                  <div className="alert info mt-2" style={{ background: 'var(--soft)', color: 'var(--text-2)' }}>
                    <div>
                      <div className="tiny muted">Réponse donnée</div>
                      {a.text || (a.choiceTexts?.length ? a.choiceTexts.join(', ') : <em>Pas de réponse</em>)}
                    </div>
                  </div>
                  {a.explanation && !pending && <div className="alert success mt-2">{a.explanation}</div>}
                  {a.comment && <div className="alert info mt-2">Commentaire : {a.comment}</div>}
                  {staff && (a.questionType === 'OPEN' || a.questionType === 'SHORT_ANSWER') && (
                    <div className="form-grid mt-2">
                      <input className="input" placeholder={`Points (sur ${a.maxPoints})`} inputMode="decimal"
                        value={points[a.id] ?? ''} onChange={(e) => setPoints({ ...points, [a.id]: e.target.value })} />
                      <input className="input" placeholder="Commentaire (facultatif)"
                        value={comments[a.id] ?? ''} onChange={(e) => setComments({ ...comments, [a.id]: e.target.value })} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="stack" style={{ gap: 22, position: 'sticky', top: 20, alignSelf: 'start' }}>
          <Card title="Résultat">
            {s.status === 'GRADED' ? (
              <>
                <div className="big-number">{fmtScore(s.scoreOn20)}<small> /20</small></div>
                <div className="small muted mt-1">{fmtScore(s.score)} / {s.maxScore} points</div>
                <div className="mt-2"><Badge tone={m.tone} className="pill-lg">{m.label}</Badge></div>
              </>
            ) : (
              <>
                <Badge tone="cyan" className="pill-lg">En cours de correction</Badge>
                <p className="small muted mt-2">Score provisoire : {fmtScore(s.score)} / {s.maxScore} points. Les questions ouvertes sont corrigées par l'enseignant.</p>
              </>
            )}
            {s.teacherFeedback && <div className="alert info mt-3">{s.teacherFeedback}</div>}
          </Card>
          {staff && (
            <Card title="Correction">
              <textarea className="textarea" placeholder="Appréciation générale…" value={feedback ?? s.teacherFeedback ?? ''}
                onChange={(e) => setFeedback(e.target.value)} />
              {msg && <div className={`alert ${msg.tone} mt-2`}>{msg.text}</div>}
              <button className="btn btn-primary btn-block mt-2" disabled={busy} onClick={save}><Save /> Enregistrer la correction</button>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
