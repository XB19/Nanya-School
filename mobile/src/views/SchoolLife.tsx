import { CalendarCheck, CalendarDays, CalendarX, Clock, ShieldCheck } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { useApi } from '../lib/cache';
import { attendanceLabel, attendanceTone, DAYS, dayLabel, dayOfWeekOf, fmtDate, fmtScore, fmtTime, isoDate } from '../lib/format';
import type { DayOfWeek, ScheduleSlot, StudentAttendance } from '../lib/types';
import { Badge, Card, Chips, Empty, ErrorBox, Item, Loader, Stats, T } from '../components/ui';
import { C, subjectColor } from '../theme';

/** Emploi du temps (un jour à la fois) et assiduité. */
export function SchoolLife({ studentId, timetablePath, emptyText }: { studentId: number; timetablePath: string; emptyText: string }) {
  const slots = useApi<ScheduleSlot[]>(timetablePath);
  const attendance = useApi<StudentAttendance>(`/api/students/${studentId}/attendance`);
  const today = dayOfWeekOf(isoDate());
  const [day, setDay] = useState<DayOfWeek>(today === 'SUNDAY' ? 'MONDAY' : today);
  const list = (slots.data ?? []).filter((x) => x.dayOfWeek === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  const a = attendance.data;
  return (
    <>
      <Card title="Emploi du temps">
        {slots.loading ? <Loader /> : slots.error ? <ErrorBox message={slots.error} onRetry={slots.reload} /> : !slots.data?.length ? <Empty title={emptyText} icon={CalendarDays} /> : (
          <>
            <Chips value={day} onChange={(v) => setDay(v as DayOfWeek)} options={DAYS.map((d) => ({ value: d, label: d === today ? "Aujourd'hui" : dayLabel[d] }))} />
            <View style={{ gap: 10, marginTop: 14 }}>
              {list.length === 0 && <Empty title="Pas de cours ce jour-là" />}
              {list.map((x) => (
                <View key={x.id} style={{ backgroundColor: C.soft, borderLeftWidth: 4, borderLeftColor: subjectColor(x.subjectId), borderRadius: 12, padding: 13 }}>
                  <T v="tiny">{fmtTime(x.startTime)} – {fmtTime(x.endTime)}</T>
                  <T v="item">{x.subjectName}</T>
                  {(x.teacherName || x.room) && <T v="small">{[x.teacherName, x.room].filter(Boolean).join(' · ')}</T>}
                </View>
              ))}
            </View>
          </>
        )}
      </Card>
      {attendance.error && <ErrorBox message={attendance.error} onRetry={attendance.reload} />}
      {a && (
        <>
          <Stats items={[
            { icon: CalendarCheck, value: `${fmtScore(a.attendanceRate)} %`, label: 'taux de présence', tone: 'success' },
            { icon: CalendarX, value: a.absences, label: 'absences non justifiées', tone: 'danger' },
            { icon: ShieldCheck, value: a.excused, label: 'absences justifiées', tone: 'cyan' },
            { icon: Clock, value: a.lates, label: 'retards', tone: 'warning' },
          ]} />
          <Card title="Absences et retards">
            {a.incidents.length === 0 ? <Empty title="Aucune absence ni retard" icon={CalendarCheck}>Bravo pour l'assiduité !</Empty> : a.incidents.map((i, n) => (
              <Item key={i.id} first={n === 0} title={i.subjectName} sub={`${fmtDate(i.date)} · ${fmtTime(i.startTime)} – ${fmtTime(i.endTime)}${i.comment ? `\n${i.comment}` : ''}`}
                right={<Badge tone={attendanceTone[i.status]} label={attendanceLabel[i.status]} />} />
            ))}
          </Card>
        </>
      )}
    </>
  );
}
