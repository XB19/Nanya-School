import {
  AlertTriangle, BookOpen, CalendarClock, CheckCircle2, ClipboardCheck, ClipboardList, FilePen, FileSignature,
  GraduationCap, Landmark, PlusCircle, Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { api, qs } from '../api/client';
import type {
  AssessmentSummary, CourseSummary, StudentDashboard, Submission, User,
} from '../api/types';
import { useUser } from '../auth/AuthContext';
import Announcements from '../components/Announcements';
import AverageCard from '../components/AverageCard';
import CourseCard from '../components/CourseCard';
import ProgressTracks from '../components/ProgressTracks';
import { Avatar, Badge, Card, Empty, ErrorBox, Loader, ProgressBar, StatCard } from '../components/ui';
import FinanceDashboard from './finance/FinanceDashboard';
import PlatformSchools from './platform/PlatformSchools';
import { assessmentTypeLabel, fmtDateTime, fmtScore, mention } from '../utils/format';
import { useFetch } from '../utils/useFetch';

export default function Home() {
  const user = useUser();
  if (user.role === 'STUDENT') return <StudentHome user={user} />;
  if (user.role === 'PARENT') return <ParentHome user={user} />;
  if (user.role === 'ACCOUNTANT') return <AccountantHome user={user} />;
  if (user.role === 'SUPER_ADMIN') return <PlatformSchools />;
  return <StaffHome user={user} />;
}

function Welcome({ user, subtitle, action }: { user: User; subtitle: string; action?: { to: string; label: string } }) {
  return (
    <div className="page-head">
      <div>
        <h1 className="page-title">Bon retour, {user.firstName} !</h1>
        <p className="page-sub">{subtitle}</p>
      </div>
      {action && <Link to={action.to} className="link">{action.label}</Link>}
    </div>
  );
}

/* ====================== Élève ====================== */
function StudentHome({ user }: { user: User }) {
  const { data, loading, error, reload } = useFetch(async () => {
    const [dashboard, courses, assessments, submissions] = await Promise.all([
      api.get<StudentDashboard>('/api/progress/me'),
      api.get<CourseSummary[]>(`/api/courses${qs({ levelId: user.levelId })}`),
      api.get<AssessmentSummary[]>('/api/assessments'),
      api.get<Submission[]>(`/api/students/${user.id}/submissions`),
    ]);
    return { dashboard, courses, assessments, submissions };
  }, [user.id]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const { dashboard, courses, assessments, submissions } = data;
  const progressById = new Map(dashboard.courses.map((c) => [c.courseId, c.percent]));
  // Les cours commencés d'abord, puis le reste du niveau
  const featured = [...courses].sort((a, b) => (progressById.has(b.id) ? 1 : 0) - (progressById.has(a.id) ? 1 : 0)).slice(0, 4);
  const submittedIds = new Set(submissions.map((s) => s.assessmentId));
  const lastSubmission = new Map(submissions.map((s) => [s.assessmentId, s]));

  return (
    <>
      <Welcome user={user} subtitle="Un petit progrès chaque jour. Ton prochain chapitre commence ici."
        action={{ to: '/courses', label: 'Parcourir les cours' }} />

      {featured.length === 0 ? (
        <Card><Empty title="Aucun cours pour ton niveau pour l'instant" icon={<BookOpen />} /></Card>
      ) : (
        <div className="grid grid-4">
          {featured.map((c) => <CourseCard key={c.id} course={c} percent={progressById.get(c.id)} />)}
        </div>
      )}

      {dashboard.alerts.length > 0 && (
        <div className="alert warning mt-3"><AlertTriangle /><div>{dashboard.alerts.join(' · ')}</div></div>
      )}

      <div className="grid grid-main mt-3">
        <ProgressTracks courses={dashboard.courses} />
        <Announcements />
      </div>

      <div className="grid grid-main-r mt-3">
        <Card title="Évaluations à venir" action={<Link to="/assessments" className="link small">Voir tout</Link>}>
          {assessments.length === 0 ? <Empty title="Aucune évaluation pour le moment" /> : (
            <div className="grid grid-2" style={{ rowGap: 6 }}>
              {assessments.slice(0, 4).map((a) => {
                const done = submittedIds.has(a.id);
                const sub = lastSubmission.get(a.id);
                const late = a.dueAt && new Date(a.dueAt).getTime() - Date.now() < 2 * 86400_000;
                return (
                  <Link key={a.id} to={done && sub ? `/submissions/${sub.id}` : `/assessments/${a.id}`} className="list-item" style={{ borderTop: 0 }}>
                    <div className={`list-icon plain`} style={{ color: done ? 'var(--green)' : late ? 'var(--warning)' : 'var(--primary)' }}>
                      {done ? <CheckCircle2 /> : late ? <AlertTriangle /> : <FilePen />}
                    </div>
                    <div>
                      <div className="tiny muted">{a.subjectName} · {assessmentTypeLabel[a.type]}</div>
                      <div className="list-title">{a.title}</div>
                      <div className="list-sub">
                        {done ? (sub?.status === 'GRADED' ? `Corrigé : ${fmtScore(sub.scoreOn20)}/20` : 'Rendu, en correction')
                          : a.dueAt ? `À rendre : ${fmtDateTime(a.dueAt)}` : `${a.questionCount} questions`}
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
        <AverageCard average={dashboard.currentTermAverage ?? dashboard.assessmentsAverageOn20} />
      </div>
    </>
  );
}

/* ====================== Parent ====================== */
function ParentHome({ user }: { user: User }) {
  const { data, loading, error, reload } = useFetch(() => api.get<StudentDashboard[]>('/api/parent/overview'));
  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Bonjour, {user.firstName} !</h1>
          <p className="page-sub">Suivez la scolarité de vos enfants en un coup d'œil.</p>
        </div>
        <Link to="/children" className="link">Voir le détail</Link>
      </div>

      {data.length === 0 ? (
        <Card>
          <Empty title="Aucun enfant rattaché" icon={<Users />}>
            Contactez l'établissement pour rattacher le compte de votre enfant au vôtre.
          </Empty>
        </Card>
      ) : (
        <div className="grid grid-2">
          {data.map((d) => {
            const avg = d.currentTermAverage ?? d.assessmentsAverageOn20;
            const m = mention(avg);
            return (
              <Link key={d.student.id} to={`/children/${d.student.id}`} className="card" style={{ display: 'block' }}>
                <div className="row between">
                  <div className="row">
                    <Avatar first={d.student.firstName} last={d.student.lastName} size="lg" />
                    <div>
                      <div className="section-title">{d.student.firstName} {d.student.lastName}</div>
                      <div className="muted small">{d.student.levelName ?? 'Niveau non défini'}</div>
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div className="big-number" style={{ fontSize: 38 }}>{fmtScore(avg)}<small> /20</small></div>
                    <Badge tone={m.tone}>{m.label}</Badge>
                  </div>
                </div>
                <div className="grid grid-3 mt-3" style={{ gap: 12 }}>
                  <div><div className="strong">{d.enrolledCourses}</div><div className="tiny muted">cours suivis</div></div>
                  <div><div className="strong">{d.lessonsCompleted}</div><div className="tiny muted">leçons terminées</div></div>
                  <div><div className="strong">{d.assessmentsTaken}</div><div className="tiny muted">évaluations</div></div>
                </div>
                {d.alerts.length > 0 && <div className="alert warning mt-2"><AlertTriangle /><div>{d.alerts[0]}</div></div>}
              </Link>
            );
          })}
        </div>
      )}

      <div className="grid grid-main mt-3">
        <Card title="Progression des cours">
          {data.flatMap((d) => d.courses.map((c) => ({ ...c, child: d.student.firstName }))).length === 0 ? (
            <Empty title="Aucun cours commencé" />
          ) : (
            <div className="stack">
              {data.flatMap((d) => d.courses.map((c) => (
                <div key={`${d.student.id}-${c.courseId}`}>
                  <div className="row between small"><span><strong>{d.student.firstName}</strong> · {c.courseTitle}</span><span className="strong">{Math.round(c.percent)}%</span></div>
                  <div className="mt-1"><ProgressBar value={c.percent} green={c.percent >= 100} /></div>
                </div>
              )))}
            </div>
          )}
        </Card>
        <Announcements />
      </div>
    </>
  );
}

/* ====================== Service financier ====================== */
function AccountantHome({ user }: { user: User }) {
  return (
    <>
      <Welcome user={user} subtitle="Encaissements, vérifications bancaires et arriérés du mois." action={{ to: '/finance?tab=payments', label: 'Voir les paiements' }} />
      <FinanceDashboard />
    </>
  );
}

/* ====================== Enseignant / Admin ====================== */
function StaffHome({ user }: { user: User }) {
  const { data, loading, error, reload } = useFetch(async () => {
    const [courses, pending, users] = await Promise.all([
      api.get<CourseSummary[]>('/api/courses'),
      user.role === 'TEACHER' ? api.get<Submission[]>('/api/submissions/pending') : Promise.resolve([] as Submission[]),
      api.get<User[]>('/api/users'),
    ]);
    return { courses, pending, users };
  }, [user.id]);

  if (loading) return <Loader />;
  if (error || !data) return <ErrorBox message={error ?? 'Erreur'} onRetry={reload} />;

  const mine = user.role === 'ADMIN' ? data.courses : data.courses.filter((c) => c.teacherId === user.id);
  const count = (r: string) => data.users.filter((u) => u.role === r).length;

  return (
    <>
      <Welcome user={user} subtitle={user.role === 'ADMIN' ? "Vue d'ensemble de l'établissement." : 'Vos cours, vos élèves et les copies à corriger.'}
        action={{ to: '/teaching/courses', label: 'Gérer les cours' }} />

      <div className="grid grid-4">
        <StatCard icon={<BookOpen />} value={mine.length} label={user.role === 'ADMIN' ? 'cours au total' : 'cours créés'} />
        <StatCard icon={<GraduationCap />} value={count('STUDENT')} label="élèves" tone="cyan" />
        {user.role === 'TEACHER'
          ? <StatCard icon={<ClipboardCheck />} value={data.pending.length} label="copies à corriger" tone="warning" />
          : <StatCard icon={<Users />} value={count('TEACHER')} label="enseignants" tone="warning" />}
        <StatCard icon={<Users />} value={count('PARENT')} label="parents" tone="green" />
      </div>

      {user.role === 'ADMIN' && (
        <div className="grid grid-3 mt-3">
          <Link to="/admin/school" className="card flat shortcut"><div className="list-icon"><CalendarClock /></div><div><div className="list-title">Vie scolaire</div><div className="list-sub">Cours du jour, appels, absences, emplois du temps</div></div></Link>
          <Link to="/admissions" className="card flat shortcut"><div className="list-icon cyan"><FileSignature /></div><div><div className="list-title">Inscriptions</div><div className="list-sub">Dossiers en ligne, pièces, admissions</div></div></Link>
          <Link to="/finance" className="card flat shortcut"><div className="list-icon green"><Landmark /></div><div><div className="list-title">Finances</div><div className="list-sub">Paiements, rapprochement bancaire, arriérés</div></div></Link>
        </div>
      )}

      <div className="card-head mt-4">
        <h2 className="section-title">{user.role === 'ADMIN' ? 'Cours récents' : 'Mes cours'}</h2>
        <Link to="/teaching/courses/new" className="btn btn-primary btn-sm"><PlusCircle /> Nouveau cours</Link>
      </div>
      {mine.length === 0 ? <Card><Empty title="Aucun cours créé" icon={<BookOpen />} /></Card> : (
        <div className="grid grid-4">{mine.slice(0, 4).map((c) => <CourseCard key={c.id} course={c} showStatus />)}</div>
      )}

      <div className="grid grid-main mt-3">
        <Card title="Copies à corriger" action={<Link to="/teaching/corrections" className="link small">Tout voir</Link>}>
          {data.pending.length === 0 ? <Empty title="Aucune copie en attente" icon={<CheckCircle2 />} /> : (
            data.pending.slice(0, 5).map((s) => (
              <Link key={s.id} to={`/submissions/${s.id}`} className="list-item">
                <div className="list-icon warning"><ClipboardList /></div>
                <div style={{ flex: 1 }}>
                  <div className="list-title">{s.assessmentTitle}</div>
                  <div className="list-sub">{s.studentName} · rendu le {fmtDateTime(s.submittedAt)}</div>
                </div>
                <Badge tone="warning">À corriger</Badge>
              </Link>
            ))
          )}
        </Card>
        <Announcements />
      </div>
    </>
  );
}
