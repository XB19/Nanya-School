import { Link } from 'react-router-dom';
import type { CourseSummary } from '../api/types';
import SubjectCover from './SubjectCover';
import { Badge, ProgressBar } from './ui';

export default function CourseCard({ course, percent, showStatus }: {
  course: CourseSummary; percent?: number; showStatus?: boolean;
}) {
  return (
    <Link to={`/courses/${course.id}`} className="course-card">
      <SubjectCover subject={course.subject} tag={course.subject.name} imageUrl={course.coverImageUrl} />
      <div className="body">
        <div className="title">{course.title}</div>
        {percent !== undefined && (
          <div className="row mt-1">
            <div style={{ flex: 1 }}><ProgressBar value={percent} green={percent >= 100} /></div>
            <span className="tiny strong">{Math.round(percent)}%</span>
          </div>
        )}
        <div className="meta row between">
          <span>{course.level.name} · {course.lessonCount} leçon{course.lessonCount > 1 ? 's' : ''}</span>
          {showStatus && (course.published ? <Badge tone="success">Publié</Badge> : <Badge tone="neutral">Brouillon</Badge>)}
        </div>
      </div>
    </Link>
  );
}
