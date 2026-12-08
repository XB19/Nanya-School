import {
  ArrowLeft, CheckCircle2, Clock, ExternalLink, FileText, Film, Image, Link2, ListChecks, Music, Pencil, PlayCircle,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { AssessmentSummary, CourseDetail as Detail, CourseProgress, ResourceType } from '../api/types';
import { useUser } from '../auth/AuthContext';
import SubjectCover from '../components/SubjectCover';
import { Badge, Card, Empty, ErrorBox, Loader, ProgressBar } from '../components/ui';
import { assessmentTypeLabel } from '../utils/format';
import { useFetch } from '../utils/useFetch';

const RES_ICON: Record<ResourceType, ReactNode> = {
  PDF: <FileText />, DOCUMENT: <FileText />, VIDEO: <Film />, AUDIO: <Music />, IMAGE: <Image />, LINK: <Link2 />,
};

export default function CourseDetail() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload, setData } = useFetch(async () => {
    const detail = await api.get<Detail>(`/api/courses/${id}`);
    const assessments = await api.get<AssessmentSummary[]>(`/api/assessments?courseId=${id}`).catch(() => []);
    let progress: CourseProgress | null = null;
    if (user.role === 'STUDENT') {
      progress = await api.get<CourseProgress>(`/api/students/${user.id}/courses/${id}/progress`).catch(() => null);
    }
    return { detail, assessments, progress };
  }, [id]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const { detail, assessments, progress } = data;
  const c = detail.course;
  const done = new Set(progress?.completedLessonIds ?? []);
  const next = detail.lessons.find((l) => !done.has(l.id)) ?? detail.lessons[0];
  const canEdit = user.role === 'ADMIN' || (user.role === 'TEACHER' && c.teacherId === user.id);

  const enroll = async () => {
    setBusy(true);
    try {
      const p = await api.post<CourseProgress>(`/api/courses/${id}/enroll`);
      setData({ ...data, progress: p });
    } finally { setBusy(false); }
  };

  return (
    <>
      <button className="link row mb-2" onClick={() => navigate(-1)}><ArrowLeft size={16} /> Retour</button>
      <div className="grid grid-main-r">
        <div className="stack" style={{ gap: 22 }}>
          <div className="course-card" style={{ cursor: 'default' }}>
            <SubjectCover subject={c.subject} tag={`${c.subject.name} · ${c.level.name}`} tall imageUrl={c.coverImageUrl} />
            <div className="body" style={{ padding: 22 }}>
              <div className="row between wrap">
                <h1 className="page-title" style={{ fontSize: 28 }}>{c.title}</h1>
                {canEdit && <Link to={`/teaching/courses/${c.id}`} className="btn btn-outline btn-sm"><Pencil /> Modifier</Link>}
              </div>
              {c.description && <p className="muted">{c.description}</p>}
              <div className="row wrap small muted mt-1">
                {c.teacherName && <span>Par {c.teacherName}</span>}
                <span>· {detail.lessons.length} leçons</span>
                {!c.published && <Badge tone="neutral">Brouillon</Badge>}
              </div>
            </div>
          </div>

          <Card title="Programme du cours">
            {detail.lessons.length === 0 ? <Empty title="Aucune leçon pour l'instant" /> : (
              detail.lessons.map((l, i) => {
                const isDone = done.has(l.id);
                return (
                  <Link key={l.id} to={`/lessons/${l.id}`} className="lesson-nav-item">
                    <span className={`lesson-num ${isDone ? 'done' : next?.id === l.id && progress ? 'current' : ''}`}>
                      {isDone ? <CheckCircle2 size={16} /> : i + 1}
                    </span>
                    <div style={{ flex: 1 }}>
                      <div className="strong">{l.title}</div>
                      {l.summary && <div className="small muted">{l.summary}</div>}
                    </div>
                    {l.durationMinutes && <span className="small muted row"><Clock size={14} />{l.durationMinutes} min</span>}
                  </Link>
                );
              })
            )}
          </Card>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          {user.role === 'STUDENT' && (
            <Card title="Ma progression">
              {progress ? (
                <>
                  <div className="row between"><span className="big-number" style={{ fontSize: 40 }}>{Math.round(progress.percent)}%</span>
                    <span className="small muted">{progress.completedLessons}/{progress.totalLessons} leçons</span></div>
                  <div className="mt-2"><ProgressBar value={progress.percent} green={progress.percent >= 100} large /></div>
                  {next && (
                    <Link to={`/lessons/${next.id}`} className="btn btn-primary btn-block mt-3">
                      <PlayCircle /> {progress.completedLessons === 0 ? 'Commencer' : progress.percent >= 100 ? 'Revoir le cours' : 'Continuer'}
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <p className="muted">Inscris-toi pour suivre ta progression dans ce cours.</p>
                  <button className="btn btn-primary btn-block mt-3" disabled={busy} onClick={enroll}><PlayCircle /> S'inscrire au cours</button>
                </>
              )}
            </Card>
          )}

          <Card title="Évaluations">
            {assessments.length === 0 ? <Empty title="Aucune évaluation" icon={<ListChecks />} /> : (
              assessments.map((a) => (
                <Link key={a.id} to={`/assessments/${a.id}`} className="list-item">
                  <div className="list-icon"><ListChecks /></div>
                  <div style={{ flex: 1 }}>
                    <div className="list-title">{a.title}</div>
                    <div className="list-sub">{assessmentTypeLabel[a.type]} · {a.questionCount} questions{a.durationMinutes ? ` · ${a.durationMinutes} min` : ''}</div>
                  </div>
                  {!a.published && <Badge tone="neutral">Brouillon</Badge>}
                </Link>
              ))
            )}
          </Card>

          <Card title="Ressources">
            {detail.resources.length === 0 ? <Empty title="Aucune ressource" /> : (
              detail.resources.map((r) => (
                <a key={r.id} href={r.url} target="_blank" rel="noreferrer" className="list-item">
                  <div className="list-icon cyan">{RES_ICON[r.type]}</div>
                  <div style={{ flex: 1 }}>
                    <div className="list-title">{r.title}</div>
                    <div className="list-sub">{r.description ?? r.type}</div>
                  </div>
                  <ExternalLink size={16} className="muted" />
                </a>
              ))
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
