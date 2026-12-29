import { CalendarDays, MapPin } from 'lucide-react';
import type { CSSProperties, ReactNode } from 'react';
import type { DayOfWeek, ScheduleSlot } from '../api/types';
import { DAYS, dayLabel, dayOfWeekOf, fmtTime, isoDate } from '../utils/format';
import { Empty } from './ui';

const PALETTE = ['#1d4e89', '#19aeea', '#2e9e6a', '#5b8fe0', '#d98a0b', '#8a5cd1', '#d14343', '#0f8b8d'];
export const subjectColor = (id: number) => PALETTE[id % PALETTE.length];

/**
 * Emploi du temps hebdomadaire : une colonne par jour, les cours dans l'ordre des horaires.
 * La colonne du jour est mise en avant.
 */
export default function Timetable({ slots, show = 'teacher', onSlotClick, slotAction, emptyText }: {
  slots: ScheduleSlot[];
  show?: 'teacher' | 'class' | 'both';
  onSlotClick?: (s: ScheduleSlot) => void;
  slotAction?: (s: ScheduleSlot) => ReactNode;
  emptyText?: string;
}) {
  if (!slots.length) return <Empty title={emptyText ?? 'Aucun cours programmé'} icon={<CalendarDays />} />;
  const today = dayOfWeekOf(isoDate());
  const days = DAYS.filter((d) => d !== 'SATURDAY' || slots.some((s) => s.dayOfWeek === 'SATURDAY'));
  const byDay = (d: DayOfWeek) => slots.filter((s) => s.dayOfWeek === d).sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div className="timetable" style={{ '--days': `repeat(${days.length}, minmax(128px, 1fr))` } as CSSProperties}>
      {days.map((d) => (
        <div key={d} className={`tt-day ${d === today ? 'today' : ''}`}>
          <div className="tt-head">{dayLabel[d]}{d === today && <span className="tt-today">Aujourd'hui</span>}</div>
          {byDay(d).length === 0 && <div className="tt-free">Pas de cours</div>}
          {byDay(d).map((s) => (
            <div key={s.id} className={`tt-slot ${onSlotClick ? 'clickable' : ''}`} style={{ borderLeftColor: subjectColor(s.subjectId) }}
              onClick={() => onSlotClick?.(s)}>
              <div className="tt-time">{fmtTime(s.startTime)} – {fmtTime(s.endTime)}</div>
              <div className="tt-subject">{s.subjectName}</div>
              <div className="tt-meta">
                {(show === 'teacher' || show === 'both') && s.teacherName && <span>{s.teacherName}</span>}
                {(show === 'class' || show === 'both') && <span>{s.schoolClassName}</span>}
                {s.room && <span className="row" style={{ gap: 3 }}><MapPin size={11} />{s.room}</span>}
              </div>
              {slotAction && <div className="tt-action">{slotAction(s)}</div>}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
