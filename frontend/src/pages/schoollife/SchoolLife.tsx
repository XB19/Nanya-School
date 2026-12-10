import { ClipboardCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { api } from '../../api/client';
import type { ScheduleSlot, StudentAttendance } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import AttendanceSummary from '../../components/AttendanceSummary';
import Timetable from '../../components/Timetable';
import { Card, ErrorBox, Loader, PageHeader } from '../../components/ui';
import { dayOfWeekOf, fmtIsoDay, fmtTime, isoDate } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

/** Vie scolaire : élève (emploi du temps + assiduité) ou enseignant (ses cours + appel du jour). */
export default function SchoolLife() {
  const user = useUser();
  const slots = useFetch(() => api.get<ScheduleSlot[]>('/api/timetable/me'));
  const attendance = useFetch(
    () => (user.role === 'STUDENT' ? api.get<StudentAttendance>(`/api/students/${user.id}/attendance`) : Promise.resolve(undefined)),
    [user.id],
  );
  const today = isoDate();
  const todays = (slots.data ?? []).filter((s) => s.dayOfWeek === dayOfWeekOf(today));

  if (slots.loading) return <Loader />;
  if (slots.error) return <ErrorBox message={slots.error} onRetry={slots.reload} />;

  if (user.role === 'STUDENT') {
    return (
      <>
        <PageHeader title="Vie scolaire" subtitle={`${user.schoolClassName ?? user.levelName ?? ''} · emploi du temps et assiduité`} />
        <Card title="Emploi du temps">
          <Timetable slots={slots.data ?? []} emptyText="Tu n'es pas encore affecté(e) à une classe" />
        </Card>
        <div className="mt-3">{attendance.data && <AttendanceSummary data={attendance.data} />}</div>
      </>
    );
  }

  return (
    <>
      <PageHeader title="Mes cours" subtitle="Votre emploi du temps et l'appel des cours du jour." />
      <Card title={`Aujourd'hui · ${fmtIsoDay(today)}`} className="mb-3">
        {todays.length === 0 ? <p className="muted">Aucun cours aujourd'hui.</p> : (
          <div className="stack">
            {todays.map((s) => (
              <div key={s.id} className="row between list-item" style={{ cursor: 'default' }}>
                <div>
                  <div className="list-title">{fmtTime(s.startTime)} – {fmtTime(s.endTime)} · {s.subjectName}</div>
                  <div className="list-sub">{s.schoolClassName}{s.room ? ` · ${s.room}` : ''}</div>
                </div>
                <Link className="btn btn-primary btn-sm" to={`/attendance/${s.id}?date=${today}`}><ClipboardCheck /> Faire l'appel</Link>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Card title="Emploi du temps de la semaine">
        <Timetable slots={slots.data ?? []} show="class" />
      </Card>
    </>
  );
}
