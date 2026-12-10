import { CalendarCheck, CalendarX, Clock, ShieldCheck } from 'lucide-react';
import type { StudentAttendance } from '../api/types';
import { attendanceLabel, attendanceTone, fmtDate, fmtTime } from '../utils/format';
import { Badge, Card, Empty, StatCard } from './ui';

/** Assiduité d'un élève : taux de présence, compteurs et liste des absences / retards. */
export default function AttendanceSummary({ data }: { data: StudentAttendance }) {
  return (
    <>
      <div className="grid grid-4">
        <StatCard icon={<CalendarCheck />} value={`${data.attendanceRate.toLocaleString('fr-FR')} %`} label="taux de présence" tone="green" />
        <StatCard icon={<CalendarX />} value={data.absences} label="absences non justifiées" tone="danger" />
        <StatCard icon={<ShieldCheck />} value={data.excused} label="absences justifiées" tone="cyan" />
        <StatCard icon={<Clock />} value={data.lates} label="retards" tone="warning" />
      </div>
      <Card title="Absences et retards" className="mt-3">
        {data.incidents.length === 0 ? <Empty title="Aucune absence ni retard" icon={<CalendarCheck />}>Bravo pour l'assiduité !</Empty> : (
          <table className="table">
            <thead><tr><th>Date</th><th>Cours</th><th>Horaire</th><th>Statut</th><th>Commentaire</th></tr></thead>
            <tbody>
              {data.incidents.map((i) => (
                <tr key={i.id}>
                  <td className="strong">{fmtDate(i.date)}</td>
                  <td>{i.subjectName}</td>
                  <td className="muted">{fmtTime(i.startTime)} – {fmtTime(i.endTime)}</td>
                  <td><Badge tone={attendanceTone[i.status]}>{attendanceLabel[i.status]}</Badge></td>
                  <td className="muted">{i.comment ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
