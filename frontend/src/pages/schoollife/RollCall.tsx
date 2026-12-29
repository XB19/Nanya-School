import { ArrowLeft, Check, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../api/client';
import type { AttendanceSheet, AttendanceStatus } from '../../api/types';
import { useUser } from '../../auth/AuthContext';
import { Avatar, Badge, Card, Empty, ErrorBox, Loader, PageHeader, Table } from '../../components/ui';
import { attendanceLabel, attendanceTone, fmtIsoDay, fmtTime, isoDate } from '../../utils/format';
import { useFetch } from '../../utils/useFetch';

const CHOICES: AttendanceStatus[] = ['PRESENT', 'ABSENT', 'RETARD', 'EXCUSE'];

/** Feuille d'appel d'un cours : tous présents par défaut, on signale absents et retards. */
export default function RollCall() {
  const { slotId } = useParams();
  const [params] = useSearchParams();
  const date = params.get('date') ?? isoDate();
  const user = useUser();
  const sheet = useFetch(() => api.get<AttendanceSheet>(`/api/attendance/sheet?slotId=${slotId}&date=${date}`), [slotId, date]);
  const [marks, setMarks] = useState<Record<number, { status: AttendanceStatus; comment: string }>>({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (!sheet.data) return;
    const m: typeof marks = {};
    sheet.data.entries.forEach((e) => { m[e.studentId] = { status: e.status ?? 'PRESENT', comment: e.comment ?? '' }; });
    setMarks(m);
  }, [sheet.data]);

  if (sheet.loading) return <Loader />;
  if (sheet.error || !sheet.data) return <ErrorBox message={sheet.error ?? 'Erreur'} onRetry={sheet.reload} />;
  const s = sheet.data;

  const save = async () => {
    setSaving(true); setMsg(null);
    try {
      const updated = await api.post<AttendanceSheet>('/api/attendance/sheet', {
        slotId: s.slot.id, date, entries: s.entries.map((e) => ({ studentId: e.studentId, status: marks[e.studentId]?.status ?? 'PRESENT', comment: marks[e.studentId]?.comment || undefined })),
      });
      sheet.setData(updated);
      setMsg({ tone: 'success', text: 'Appel enregistré. Les familles des élèves absents ou en retard sont notifiées.' });
    } catch (e) { setMsg({ tone: 'error', text: e instanceof Error ? e.message : 'Erreur' }); } finally { setSaving(false); }
  };

  const counts = CHOICES.map((c) => [c, Object.values(marks).filter((m) => m.status === c).length] as const);

  return (
    <>
      <Link to={user.role === 'ADMIN' ? '/admin/school' : '/school-life'} className="link row mb-2"><ArrowLeft size={16} /> Retour</Link>
      <PageHeader title={`Appel · ${s.slot.subjectName}`}
        subtitle={`${s.slot.schoolClassName} · ${fmtIsoDay(date)} · ${fmtTime(s.slot.startTime)} – ${fmtTime(s.slot.endTime)}${s.slot.teacherName ? ` · ${s.slot.teacherName}` : ''}`}
        actions={<>
          {s.taken ? <Badge tone="success"><Check size={13} /> Appel déjà fait</Badge> : <Badge tone="warning">Appel à faire</Badge>}
          <button className="btn btn-primary" disabled={saving || !s.entries.length} onClick={save}><Save /> Enregistrer l'appel</button>
        </>} />
      {msg && <div className={`alert ${msg.tone} mb-3`}>{msg.text}</div>}
      <div className="row wrap mb-3">{counts.map(([c, n]) => <Badge key={c} tone={attendanceTone[c]}>{attendanceLabel[c]} : {n}</Badge>)}</div>
      <Card>
        {s.entries.length === 0 ? <Empty title="Aucun élève dans cette classe" /> : (
          <Table>
            <thead><tr><th>Élève</th><th>Présence</th><th>Commentaire</th></tr></thead>
            <tbody>
              {s.entries.map((e) => {
                const m = marks[e.studentId] ?? { status: 'PRESENT' as AttendanceStatus, comment: '' };
                return (
                  <tr key={e.studentId}>
                    <td><div className="row"><Avatar first={e.firstName} last={e.lastName} size="sm" /><span className="strong">{e.lastName} {e.firstName}</span></div></td>
                    <td className="stacked">
                      <div className="seg">
                        {CHOICES.map((c) => (
                          <button key={c} className={`seg-btn ${m.status === c ? `on ${attendanceTone[c]}` : ''}`}
                            onClick={() => setMarks({ ...marks, [e.studentId]: { ...m, status: c } })}>{attendanceLabel[c]}</button>
                        ))}
                      </div>
                    </td>
                    <td className="stacked"><input className="input" style={{ padding: '7px 10px' }} placeholder="Optionnel" value={m.comment}
                      onChange={(ev) => setMarks({ ...marks, [e.studentId]: { ...m, comment: ev.target.value } })} /></td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>
    </>
  );
}
