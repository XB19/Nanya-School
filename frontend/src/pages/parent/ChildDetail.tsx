import { ArrowLeft, CheckCircle2, ClipboardList } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { ScheduleSlot, StudentAttendance, StudentDashboard, Submission } from '../../api/types';
import AttendanceSummary from '../../components/AttendanceSummary';
import GradesView from '../../components/GradesView';
import Timetable from '../../components/Timetable';
import { StudentFees } from '../Fees';
import StudentOverview from '../../components/StudentOverview';
import { Avatar, Badge, Card, Empty, ErrorBox, Loader } from '../../components/ui';
import { fmtDateTime, fmtScore } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

export default function ChildDetail() {
  const { id } = useParams();
  const [tab, setTab] = useState<'progress' | 'grades' | 'assessments' | 'school' | 'fees'>('progress');
  const dash = useFetch(() => api.get<StudentDashboard>(`/api/parent/children/${id}/progress`), [id]);
  const subs = useFetch(() => api.get<Submission[]>(`/api/parent/children/${id}/submissions`), [id]);

  if (dash.loading) return <Loader />;
  if (dash.error || !dash.data) return <ErrorBox message={dash.error ?? 'Erreur'} onRetry={dash.reload} />;
  const s = dash.data.student;

  return (
    <>
      <Link to="/children" className="link row mb-2"><ArrowLeft size={16} /> Mes enfants</Link>
      <div className="page-head">
        <div className="row" style={{ gap: 16 }}>
          <Avatar first={s.firstName} last={s.lastName} size="lg" />
          <div>
            <h1 className="page-title" style={{ fontSize: 30 }}>{s.firstName} {s.lastName}</h1>
            <p className="page-sub">{s.schoolClassName ?? s.levelName ?? 'Niveau non défini'}</p>
          </div>
        </div>
        <div className="tabs">
          <button className={`tab ${tab === 'progress' ? 'active' : ''}`} onClick={() => setTab('progress')}>Progression</button>
          <button className={`tab ${tab === 'grades' ? 'active' : ''}`} onClick={() => setTab('grades')}>Notes & bulletins</button>
          <button className={`tab ${tab === 'assessments' ? 'active' : ''}`} onClick={() => setTab('assessments')}>Évaluations</button>
          <button className={`tab ${tab === 'school' ? 'active' : ''}`} onClick={() => setTab('school')}>Vie scolaire</button>
          <button className={`tab ${tab === 'fees' ? 'active' : ''}`} onClick={() => setTab('fees')}>Scolarité</button>
        </div>
      </div>

      {tab === 'progress' && <StudentOverview d={dash.data} gradesLink="#" />}
      {tab === 'grades' && (
        <GradesView studentId={s.id} gradesPath={`/api/parent/children/${s.id}/grades`} reportCardsPath={`/api/parent/children/${s.id}/report-cards`} />
      )}
      {tab === 'school' && <ChildSchoolLife studentId={s.id} />}
      {tab === 'fees' && <StudentFees studentId={s.id} />}
      {tab === 'assessments' && (
        <Card title="Évaluations passées">
          {subs.loading ? <Loader /> : !subs.data?.length ? <Empty title="Aucune évaluation passée" icon={<ClipboardList />} /> : (
            subs.data.map((x) => (
              <Link key={x.id} to={`/submissions/${x.id}`} className="list-item">
                <div className={`list-icon ${x.status === 'GRADED' ? 'green' : 'cyan'}`}>{x.status === 'GRADED' ? <CheckCircle2 /> : <ClipboardList />}</div>
                <div style={{ flex: 1 }}>
                  <div className="list-title">{x.assessmentTitle}</div>
                  <div className="list-sub">{x.subjectName} · {fmtDateTime(x.submittedAt)}</div>
                </div>
                {x.status === 'GRADED' ? <Badge tone="success">{fmtScore(x.scoreOn20)}/20</Badge> : <Badge tone="cyan">En correction</Badge>}
              </Link>
            ))
          )}
        </Card>
      )}
    </>
  );
}

function ChildSchoolLife({ studentId }: { studentId: number }) {
  const slots = useFetch(() => api.get<ScheduleSlot[]>(`/api/students/${studentId}/timetable`), [studentId]);
  const att = useFetch(() => api.get<StudentAttendance>(`/api/students/${studentId}/attendance`), [studentId]);
  return (
    <>
      <Card title="Emploi du temps">
        {slots.loading ? <Loader /> : <Timetable slots={slots.data ?? []} emptyText="Pas encore affecté(e) à une classe" />}
      </Card>
      <div className="mt-3">{att.loading ? <Loader /> : att.data && <AttendanceSummary data={att.data} />}</div>
    </>
  );
}
