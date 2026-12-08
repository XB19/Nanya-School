import { CalendarDays, Check, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CourseProgress } from '../api/types';
import { fmtToday } from '../utils/format';
import { Card, Empty } from './ui';

/** Version « progression » du planning de la maquette : une ligne par cours suivi. */
export default function ProgressTracks({ courses, title = 'Ma progression', showDate = true }: {
  courses: CourseProgress[]; title?: string; showDate?: boolean;
}) {
  return (
    <Card title={title}
      action={showDate ? <span className="row small strong" style={{ color: 'var(--primary)' }}><CalendarDays size={16} />{fmtToday()}</span> : undefined}>
      {courses.length === 0 ? (
        <Empty title="Aucun cours commencé">Inscris-toi à un cours pour suivre ta progression.</Empty>
      ) : (
        <>
          <div className="track-scale">
            <div className="eyebrow">Cours suivis</div>
            <div><span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span></div>
          </div>
          {courses.slice(0, 4).map((c) => {
            const done = c.percent >= 100;
            return (
              <div className="track-row" key={c.courseId}>
                <div>
                  <div className="title">{c.courseTitle}</div>
                  <div className="small muted">{c.subjectName} · {c.completedLessons}/{c.totalLessons} leçons</div>
                </div>
                <div className="track-bar">
                  <div className={`fill ${done ? 'done' : ''}`} style={{ width: `${Math.max(c.percent, 3)}%` }} />
                  <div className="grid-lines"><span /><span /><span /><span /><span /></div>
                  <span className="track-pct">{Math.round(c.percent)}%</span>
                  <div className="track-action">
                    {done ? (
                      <span className="btn btn-success btn-sm"><Check /> Terminé</span>
                    ) : (
                      <Link to={`/courses/${c.courseId}`} className="btn btn-primary btn-sm"><PlayCircle /> Continuer</Link>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}
    </Card>
  );
}
