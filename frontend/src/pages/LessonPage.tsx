import { ArrowLeft, ArrowRight, Bot, CheckCircle2, Eye, Lightbulb } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api/client';
import type { CourseDetail, CourseProgress, Exercise, LessonDetail } from '../api/types';
import { useUser } from '../auth/AuthContext';
import { Badge, Card, ErrorBox, Loader, ProgressBar } from '../components/ui';
import { useFetch } from '../utils/useFetch';

const DIFF_TONE = { FACILE: 'success', MOYEN: 'warning', DIFFICILE: 'danger' } as const;

export default function LessonPage() {
  const { id } = useParams();
  const user = useUser();
  const navigate = useNavigate();
  const started = useRef(Date.now());
  const startedFor = useRef<string | null>(null);
  const [progress, setProgress] = useState<CourseProgress | null>(null);
  const [busy, setBusy] = useState(false);

  const { data, loading, error, reload } = useFetch(async () => {
    const lesson = await api.get<LessonDetail>(`/api/lessons/${id}`);
    const course = await api.get<CourseDetail>(`/api/courses/${lesson.courseId}`);
    return { lesson, course };
  }, [id]);

  // Signale l'ouverture de la leçon (élève) et récupère la progression du cours
  useEffect(() => {
    started.current = Date.now();
    if (user.role === 'STUDENT' && id && startedFor.current !== id) {
      startedFor.current = id;
      api.post<CourseProgress>(`/api/lessons/${id}/start`).then(setProgress).catch(() => {});
    }
  }, [id, user.role]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;
  const { lesson, course } = data;
  const idx = course.lessons.findIndex((l) => l.id === lesson.id);
  const prev = course.lessons[idx - 1];
  const next = course.lessons[idx + 1];
  const isDone = progress?.completedLessonIds.includes(lesson.id);

  const complete = async () => {
    setBusy(true);
    try {
      const seconds = Math.round((Date.now() - started.current) / 1000);
      setProgress(await api.post<CourseProgress>(`/api/lessons/${lesson.id}/complete`, { timeSpentSeconds: seconds }));
      started.current = Date.now();
      if (next) navigate(`/lessons/${next.id}`);
    } finally { setBusy(false); }
  };

  return (
    <>
      <Link to={`/courses/${lesson.courseId}`} className="link row mb-2"><ArrowLeft size={16} /> {lesson.courseTitle}</Link>
      <div className="grid grid-main-r">
        <div className="stack" style={{ gap: 22 }}>
          <Card>
            <div className="eyebrow">Leçon {idx + 1} / {course.lessons.length}</div>
            <h1 className="page-title mt-1" style={{ fontSize: 28 }}>{lesson.title}</h1>
            {lesson.summary && <p className="page-sub">{lesson.summary}</p>}
            {lesson.videoUrl && (
              <a href={lesson.videoUrl} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm mt-2">Voir la vidéo</a>
            )}
            <div className="markdown mt-3">
              {lesson.content ? <ReactMarkdown>{lesson.content}</ReactMarkdown> : <p className="muted">Contenu à venir.</p>}
            </div>
          </Card>

          {lesson.exercises.length > 0 && (
            <Card title="Exercices d'entraînement">
              <div className="stack">
                {lesson.exercises.map((ex, i) => <ExerciseBlock key={ex.id} exercise={ex} index={i + 1} canAskTutor={user.role === 'STUDENT'} />)}
              </div>
            </Card>
          )}

          <div className="row between">
            {prev ? <Link to={`/lessons/${prev.id}`} className="btn btn-outline"><ArrowLeft /> Précédente</Link> : <span />}
            {user.role === 'STUDENT' ? (
              <button className="btn btn-success" disabled={busy} onClick={complete}>
                <CheckCircle2 /> {isDone ? (next ? 'Leçon suivante' : 'Terminé') : next ? 'Terminer et continuer' : 'Terminer la leçon'}
              </button>
            ) : next && <Link to={`/lessons/${next.id}`} className="btn btn-primary">Suivante <ArrowRight /></Link>}
          </div>
        </div>

        <div className="stack" style={{ gap: 22 }}>
          {progress && (
            <Card title="Progression du cours">
              <div className="row between small"><span>{progress.completedLessons}/{progress.totalLessons} leçons</span><strong>{Math.round(progress.percent)}%</strong></div>
              <div className="mt-1"><ProgressBar value={progress.percent} green={progress.percent >= 100} /></div>
            </Card>
          )}
          <Card title="Sommaire">
            {course.lessons.map((l, i) => (
              <Link key={l.id} to={`/lessons/${l.id}`} className={`lesson-nav-item ${l.id === lesson.id ? 'active' : ''}`}>
                <span className={`lesson-num ${progress?.completedLessonIds.includes(l.id) ? 'done' : l.id === lesson.id ? 'current' : ''}`}>{i + 1}</span>
                <span className="small strong">{l.title}</span>
              </Link>
            ))}
          </Card>
          {user.role === 'STUDENT' && (
            <Card>
              <div className="row"><div className="list-icon cyan"><Bot /></div><strong>Besoin d'aide ?</strong></div>
              <p className="small muted mt-2">Pose ta question au tuteur sur cette leçon.</p>
              <Link to={`/tutor?lessonId=${lesson.id}`} className="btn btn-outline btn-block mt-2">Demander au tuteur</Link>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}

function ExerciseBlock({ exercise, index, canAskTutor }: { exercise: Exercise; index: number; canAskTutor: boolean }) {
  const [hint, setHint] = useState(false);
  const [solution, setSolution] = useState<string | null>(exercise.solution ?? null);
  const [shown, setShown] = useState(false);

  const reveal = async () => {
    if (!solution) {
      const full = await api.get<Exercise>(`/api/exercises/${exercise.id}/solution`);
      setSolution(full.solution ?? 'Pas de solution fournie.');
    }
    setShown(true);
  };

  return (
    <div className="question">
      <div className="row between">
        <strong>Exercice {index} · {exercise.title}</strong>
        <Badge tone={DIFF_TONE[exercise.difficulty]}>{exercise.difficulty.toLowerCase()}</Badge>
      </div>
      <div className="markdown mt-2"><ReactMarkdown>{exercise.statement}</ReactMarkdown></div>
      <div className="row wrap mt-2">
        {exercise.hint && <button className="btn btn-ghost btn-sm" onClick={() => setHint(!hint)}><Lightbulb /> Indice</button>}
        <button className="btn btn-ghost btn-sm" onClick={reveal}><Eye /> Voir la solution</button>
        {canAskTutor && <Link to={`/tutor?exerciseId=${exercise.id}`} className="btn btn-ghost btn-sm"><Bot /> Aide du tuteur</Link>}
      </div>
      {hint && exercise.hint && <div className="alert info mt-2"><Lightbulb /><div>{exercise.hint}</div></div>}
      {shown && solution && <div className="alert success mt-2"><CheckCircle2 /><div><ReactMarkdown>{solution}</ReactMarkdown></div></div>}
    </div>
  );
}
