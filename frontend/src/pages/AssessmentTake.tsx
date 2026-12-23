import { ArrowLeft, Clock, Eye, EyeOff, Send, Timer } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { AssessmentDetail, AssessmentSummary, Submission } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { refreshNotificationBadge } from '../utils/useNotifications';
import QuestionInput, { type AnswerState } from '../components/QuestionInput';
import { Badge, Card, ErrorBox, Loader } from '../components/ui';
import { assessmentTypeLabel, fmtDateTime, fmtScore } from '../utils/format';
import { useFetch } from '../utils/useFetch';

export default function AssessmentTake() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const staff = user.role !== 'STUDENT';
  const [answers, setAnswers] = useState<Record<number, AnswerState>>({});
  const [busy, setBusy] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const detail = await api.get<AssessmentDetail>(`/api/assessments/${id}`);
    const subs = staff ? [] : (await api.get<Submission[]>(`/api/students/${user.id}/submissions`))
      .filter((s) => s.assessmentId === Number(id));
    return { detail, subs };
  }, [id]);

  useEffect(() => {
    if (!data || staff || !data.detail.summary.durationMinutes) return;
    setSecondsLeft(data.detail.summary.durationMinutes * 60);
    const t = window.setInterval(() => setSecondsLeft((s) => (s === null || s <= 0 ? s : s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [data, staff]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const { detail, subs } = data;
  const a = detail.summary;
  const attemptsLeft = a.maxAttempts ? a.maxAttempts - subs.length : null;
  const get = (qid: number) => answers[qid] ?? { choiceIds: [], text: '' };
  const answered = detail.questions.filter((q) => get(q.id).choiceIds.length > 0 || get(q.id).text.trim()).length;

  const submit = async () => {
    if (answered < detail.questions.length && !window.confirm('Certaines questions sont sans réponse. Rendre quand même ?')) return;
    setBusy(true);
    setSubmitError(null);
    try {
      const sub = await api.post<Submission>(`/api/assessments/${a.id}/submissions`, {
        answers: detail.questions.map((q) => ({ questionId: q.id, choiceIds: get(q.id).choiceIds, text: get(q.id).text || undefined })),
      });
      refreshNotificationBadge();
      navigate(`/submissions/${sub.id}`);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Envoi impossible');
    } finally { setBusy(false); }
  };

  const togglePublish = async () => {
    const s = await api.patch<AssessmentSummary>(`/api/assessments/${a.id}/published?value=${!a.published}`);
    setData({ ...data, detail: { ...detail, summary: s } });
  };

  return (
    <>
      <Link to="/assessments" className="link row mb-2"><ArrowLeft size={16} /> Évaluations</Link>
      <div className="grid grid-main-r">
        <div>
          <Card>
            <div className="row wrap"><Badge tone="info">{assessmentTypeLabel[a.type]}</Badge><span className="small muted">{a.subjectName} · {a.courseTitle}</span></div>
            <h1 className="page-title mt-1" style={{ fontSize: 28 }}>{a.title}</h1>
            {detail.instructions && <p className="muted mt-1">{detail.instructions}</p>}
          </Card>

          <div className="mt-3">
            {detail.questions.map((q, i) => (
              <div key={q.id} className="question">
                <div className="row between">
                  <strong>Question {i + 1}</strong>
                  <span className="tiny muted">{q.points} pt{q.points > 1 ? 's' : ''}</span>
                </div>
                <p className="mt-1">{q.text}</p>
                <QuestionInput q={q} value={get(q.id)} reveal={staff}
                  onChange={(v) => setAnswers({ ...answers, [q.id]: v })} />
                {staff && q.expectedAnswer && <div className="alert success mt-2">Réponse attendue : {q.expectedAnswer}</div>}
                {staff && q.explanation && <div className="alert info mt-2">{q.explanation}</div>}
              </div>
            ))}
          </div>
        </div>

        <div className="stack" style={{ gap: 22, position: 'sticky', top: 20, alignSelf: 'start' }}>
          <Card title="Informations">
            <div className="stack small">
              <div className="row between"><span className="muted">Questions</span><strong>{detail.questions.length}</strong></div>
              <div className="row between"><span className="muted">Barème</span><strong>{a.maxScore} pts</strong></div>
              {a.durationMinutes && <div className="row between"><span className="muted row"><Clock size={14} /> Durée</span><strong>{a.durationMinutes} min</strong></div>}
              {a.dueAt && <div className="row between"><span className="muted">Échéance</span><strong>{fmtDateTime(a.dueAt)}</strong></div>}
              {attemptsLeft !== null && !staff && <div className="row between"><span className="muted">Tentatives restantes</span><strong>{attemptsLeft}</strong></div>}
              {a.countsInGrades && <Badge tone="cyan">Compte dans la moyenne (coef. {a.coefficient})</Badge>}
            </div>
          </Card>

          {staff ? (
            <Card title="Gestion">
              <div className="stack">
                <button className="btn btn-outline btn-block" onClick={togglePublish}>
                  {a.published ? <><EyeOff /> Dépublier</> : <><Eye /> Publier</>}
                </button>
                <Link to="/teaching/corrections" className="btn btn-ghost btn-block">Voir les copies</Link>
              </div>
            </Card>
          ) : (
            <Card>
              {secondsLeft !== null && (
                <div className={`alert ${secondsLeft < 60 ? 'error' : 'info'} mb-2`}>
                  <Timer /><div>Temps restant : <strong>{Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}</strong></div>
                </div>
              )}
              <div className="small muted">{answered}/{detail.questions.length} réponses</div>
              {subs.length > 0 && (
                <div className="small mt-1">Dernière note : <strong>{subs[0].status === 'GRADED' ? `${fmtScore(subs[0].scoreOn20)}/20` : 'en correction'}</strong></div>
              )}
              {submitError && <div className="mt-2"><ErrorBox message={submitError} /></div>}
              <button className="btn btn-primary btn-block mt-2" disabled={busy || attemptsLeft === 0} onClick={submit}>
                <Send /> {busy ? 'Envoi…' : 'Rendre ma copie'}
              </button>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
