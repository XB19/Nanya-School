import { CalendarClock, CalendarX, ClipboardCheck, PlusCircle, School, ShieldCheck, UserX, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, qs } from '../../api/client';
import type { AttendanceEntry, AttendanceStatus, DayOverviewRow, Role, SchoolClass } from '../../api/types';
import { Badge, Card, Empty, ErrorBox, Loader, PageHeader, StatCard } from '../../components/ui';
import { attendanceLabel, attendanceTone, fmtDate, fmtIsoDay, fmtTime, isoDate } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';
import { ClassModal } from './ClassDetail';

type Tab = 'day' | 'classes' | 'absences';

/** Administration de la vie scolaire : suivi journalier, classes, absences. */
export default function SchoolAdmin() {
  const [params, setParams] = useSearchParams();
  const tab = (params.get('tab') as Tab) ?? 'day';
  const setTab = (t: Tab) => setParams({ tab: t }, { replace: true });
  return (
    <>
      <PageHeader title="Vie scolaire" subtitle="Cours du jour, appels, présence des enseignants, classes et absences."
        actions={<div className="tabs">
          <button className={`tab ${tab === 'day' ? 'active' : ''}`} onClick={() => setTab('day')}>Suivi du jour</button>
          <button className={`tab ${tab === 'classes' ? 'active' : ''}`} onClick={() => setTab('classes')}>Classes & emplois du temps</button>
          <button className={`tab ${tab === 'absences' ? 'active' : ''}`} onClick={() => setTab('absences')}>Absences</button>
        </div>} />
      {tab === 'day' && <DayTab />}
      {tab === 'classes' && <ClassesTab />}
      {tab === 'absences' && <AbsencesTab />}
    </>
  );
}

function DayTab() {
  const [date, setDate] = useState(isoDate());
  const { data, loading, error, reload } = useFetch(() => api.get<DayOverviewRow[]>(`/api/attendance/day?date=${date}`), [date]);
  const [busy, setBusy] = useState<number | null>(null);

  const markTeacher = async (r: DayOverviewRow, status: AttendanceStatus) => {
    setBusy(r.slot.id);
    try { await api.post('/api/attendance/teacher', { slotId: r.slot.id, date, status }); await reload(); } finally { setBusy(null); }
  };

  const rows = data ?? [];
  const taken = rows.filter((r) => r.rollTaken).length;
  const absents = rows.reduce((n, r) => n + r.absentCount, 0);
  const teachersAbsent = rows.filter((r) => r.teacherStatus === 'ABSENT').length;
  const future = date > isoDate();

  return (
    <>
      <div className="filters mb-3">
        <input className="input" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        <span className="muted">{fmtIsoDay(date)}</span>
      </div>
      <div className="grid grid-4 mb-3">
        <StatCard icon={<CalendarClock />} value={rows.length} label="cours programmés" />
        <StatCard icon={<ClipboardCheck />} value={`${taken}/${rows.length}`} label="appels faits" tone="green" />
        <StatCard icon={<UserX />} value={absents} label="absences d'élèves" tone="danger" />
        <StatCard icon={<CalendarX />} value={teachersAbsent} label="enseignants absents" tone="warning" />
      </div>
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : rows.length === 0 ? <Empty title="Aucun cours ce jour-là" icon={<CalendarClock />} /> : (
          <table className="table">
            <thead><tr><th>Horaire</th><th>Classe</th><th>Cours</th><th>Enseignant</th><th>Appel</th><th /></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.slot.id}>
                  <td className="strong">{fmtTime(r.slot.startTime)} – {fmtTime(r.slot.endTime)}</td>
                  <td>{r.slot.schoolClassName}<div className="tiny muted">{r.slot.room}</div></td>
                  <td>{r.slot.subjectName}</td>
                  <td>
                    <div>{r.slot.teacherName ?? <span className="muted">Non affecté</span>}</div>
                    {r.slot.teacherId && (
                      <div className="row mt-1" style={{ gap: 6 }}>
                        {r.teacherStatus ? <Badge tone={attendanceTone[r.teacherStatus]}>{attendanceLabel[r.teacherStatus]}</Badge> : <Badge tone="neutral">Non pointé</Badge>}
                        {!future && r.teacherStatus !== 'ABSENT' && <button className="link tiny" disabled={busy === r.slot.id} onClick={() => markTeacher(r, 'ABSENT')}>Signaler absent</button>}
                        {!future && r.teacherStatus !== 'PRESENT' && <button className="link tiny" disabled={busy === r.slot.id} onClick={() => markTeacher(r, 'PRESENT')}>Présent</button>}
                      </div>
                    )}
                  </td>
                  <td>
                    {r.rollTaken ? (
                      <div className="row wrap" style={{ gap: 6 }}>
                        <Badge tone="success">Fait</Badge>
                        {r.absentCount > 0 && <Badge tone="danger">{r.absentCount} absent(s)</Badge>}
                        {r.lateCount > 0 && <Badge tone="warning">{r.lateCount} retard(s)</Badge>}
                      </div>
                    ) : <Badge tone={future ? 'neutral' : 'warning'}>{future ? 'À venir' : 'À faire'}</Badge>}
                    <div className="tiny muted mt-1">{r.studentCount} élève(s)</div>
                  </td>
                  <td className="num">{!future && <Link className="btn btn-outline btn-sm" to={`/attendance/${r.slot.id}?date=${date}`}><ClipboardCheck /> Appel</Link>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}

function ClassesTab() {
  const { data, loading, error, reload } = useFetch(() => api.get<SchoolClass[]>('/api/classes'));
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  return (
    <>
      <div className="row between mb-3">
        <span className="muted">{data?.length ?? 0} classe(s) cette année</span>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><PlusCircle /> Nouvelle classe</button>
      </div>
      {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? <Card><Empty title="Aucune classe" icon={<School />}>Créez les classes de l'année puis leur emploi du temps.</Empty></Card> : (
        <div className="grid grid-3">
          {data.map((c) => (
            <button key={c.id} className="card class-card" onClick={() => navigate(`/admin/classes/${c.id}`)}>
              <div className="row between"><span className="section-title blue">{c.name}</span><Badge tone="info">{c.levelName}</Badge></div>
              <div className="small muted mt-1">{c.mainTeacherName ? `Prof. principal : ${c.mainTeacherName}` : 'Pas de professeur principal'}{c.room ? ` · ${c.room}` : ''}</div>
              <div className="row mt-2" style={{ gap: 16 }}>
                <span className="row small" style={{ gap: 6 }}><Users size={15} /> {c.studentCount}{c.capacity ? ` / ${c.capacity}` : ''} élèves</span>
                <span className="row small" style={{ gap: 6 }}><CalendarClock size={15} /> {c.slotCount} cours / semaine</span>
              </div>
            </button>
          ))}
        </div>
      )}
      {creating && <ClassModal onClose={() => setCreating(false)} onSaved={(c) => navigate(`/admin/classes/${c.id}`)} />}
    </>
  );
}

function AbsencesTab() {
  const [range, setRange] = useState({ from: isoDate(new Date(Date.now() - 30 * 86_400_000)), to: isoDate() });
  const [role, setRole] = useState<Role | ''>('STUDENT');
  const { data, loading, error, reload, setData } = useFetch(
    () => api.get<AttendanceEntry[]>(`/api/attendance/incidents${qs({ ...range, role })}`), [range.from, range.to, role]);
  const excuse = async (e: AttendanceEntry) => {
    const comment = window.prompt('Motif de la justification (certificat médical…)', '') ?? undefined;
    if (comment === undefined) return;
    const updated = await api.patch<AttendanceEntry>(`/api/attendance/${e.id}/excuse`, { comment });
    setData(data?.map((x) => (x.id === e.id ? updated : x)));
  };
  return (
    <>
      <div className="filters mb-3">
        <div className="tabs">
          <button className={`tab ${role === 'STUDENT' ? 'active' : ''}`} onClick={() => setRole('STUDENT')}>Élèves</button>
          <button className={`tab ${role === 'TEACHER' ? 'active' : ''}`} onClick={() => setRole('TEACHER')}>Enseignants</button>
        </div>
        <span className="small muted">Du</span><input className="input" type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} />
        <span className="small muted">au</span><input className="input" type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} />
      </div>
      <Card>
        {loading ? <Loader /> : error ? <ErrorBox message={error} onRetry={reload} /> : !data?.length ? <Empty title="Aucune absence ni retard sur la période" icon={<ShieldCheck />} /> : (
          <table className="table">
            <thead><tr><th>Date</th><th>{role === 'TEACHER' ? 'Enseignant' : 'Élève'}</th><th>Classe</th><th>Cours</th><th>Statut</th><th>Commentaire</th><th /></tr></thead>
            <tbody>
              {data.map((e) => (
                <tr key={e.id}>
                  <td className="strong">{fmtDate(e.date)}<div className="tiny muted">{fmtTime(e.startTime)} – {fmtTime(e.endTime)}</div></td>
                  <td>{e.personName}</td>
                  <td>{e.schoolClassName}</td>
                  <td>{e.subjectName}</td>
                  <td><Badge tone={attendanceTone[e.status]}>{attendanceLabel[e.status]}</Badge></td>
                  <td className="muted small">{e.comment ?? '—'}</td>
                  <td className="num">{e.status === 'ABSENT' && <button className="btn btn-ghost btn-sm" onClick={() => excuse(e)}><ShieldCheck /> Justifier</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
