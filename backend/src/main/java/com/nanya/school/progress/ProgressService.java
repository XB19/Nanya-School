package com.nanya.school.progress;

import com.nanya.school.common.Scores;

import com.nanya.school.catalog.CatalogService;
import com.nanya.school.catalog.Course;
import com.nanya.school.catalog.Lesson;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.evaluation.Submission;
import com.nanya.school.evaluation.SubmissionRepository;
import com.nanya.school.evaluation.SubmissionStatus;
import com.nanya.school.grading.Grade;
import com.nanya.school.grading.GradeRepository;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.progress.dto.*;
import com.nanya.school.user.Role;
import com.nanya.school.user.StudentAccessService;
import com.nanya.school.user.User;
import com.nanya.school.user.dto.UserResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class ProgressService {

    /** En dessous de cette moyenne (sur 20), une alerte est générée. */
    private static final double ALERT_THRESHOLD = 10.0;

    private final EnrollmentRepository enrollmentRepository;
    private final LessonProgressRepository lessonProgressRepository;
    private final SubmissionRepository submissionRepository;
    private final GradeRepository gradeRepository;
    private final CatalogService catalogService;
    private final StudentAccessService studentAccess;
    private final NotificationService notificationService;

    public CourseProgressDto enroll(User student, Long courseId) {
        ensureStudent(student);
        Course course = catalogService.getCourse(courseId);
        if (!course.isPublished()) throw new ResourceNotFoundException("Cours", courseId);
        Enrollment e = enrollmentRepository.findByStudentIdAndCourseId(student.getId(), courseId)
                .orElseGet(() -> enrollmentRepository.save(Enrollment.builder().student(student).course(course)
                        .lastAccessAt(Instant.now()).build()));
        return courseProgress(student.getId(), e);
    }

    public CourseProgressDto startLesson(User student, Long lessonId, LessonProgressRequest req) {
        return track(student, lessonId, req, false);
    }

    public CourseProgressDto completeLesson(User student, Long lessonId, LessonProgressRequest req) {
        return track(student, lessonId, req, true);
    }

    private CourseProgressDto track(User student, Long lessonId, LessonProgressRequest req, boolean complete) {
        ensureStudent(student);
        Lesson lesson = catalogService.getLesson(lessonId);
        Course course = lesson.getCourse();
        if (!course.isPublished()) throw new ResourceNotFoundException("Leçon", lessonId);

        Enrollment enrollment = enrollmentRepository.findByStudentIdAndCourseId(student.getId(), course.getId())
                .orElseGet(() -> enrollmentRepository.save(Enrollment.builder().student(student).course(course).build()));
        enrollment.setLastAccessAt(Instant.now());

        LessonProgress lp = lessonProgressRepository.findByStudentIdAndLessonId(student.getId(), lessonId)
                .orElseGet(() -> LessonProgress.builder().student(student).lesson(lesson)
                        .status(LessonStatus.IN_PROGRESS).build());
        if (req != null && req.timeSpentSeconds() != null) {
            lp.setTimeSpentSeconds(lp.getTimeSpentSeconds() + req.timeSpentSeconds());
        }
        if (complete && lp.getStatus() != LessonStatus.COMPLETED) {
            lp.setStatus(LessonStatus.COMPLETED);
            lp.setCompletedAt(Instant.now());
        }
        lessonProgressRepository.save(lp);

        CourseProgressDto dto = courseProgress(student.getId(), enrollment);
        if (dto.totalLessons() > 0 && dto.completedLessons() == dto.totalLessons() && enrollment.getCompletedAt() == null) {
            enrollment.setCompletedAt(Instant.now());
            notificationService.notifyStudentAndParents(student, NotificationType.INFO, "Cours terminé 🎉",
                    "Le cours « " + course.getTitle() + " » est terminé à 100 %.", "/courses/" + course.getId());
        }
        return dto;
    }

    @Transactional(readOnly = true)
    public CourseProgressDto progressInCourse(User viewer, Long studentId, Long courseId) {
        studentAccess.checkCanView(viewer, studentId);
        Enrollment e = enrollmentRepository.findByStudentIdAndCourseId(studentId, courseId)
                .orElseThrow(() -> new ResourceNotFoundException("L'élève n'est pas inscrit à ce cours"));
        return courseProgress(studentId, e);
    }

    @Transactional(readOnly = true)
    public StudentDashboardDto dashboard(User viewer, Long studentId) {
        User student = studentAccess.checkCanView(viewer, studentId);

        List<CourseProgressDto> courses = enrollmentRepository.findByStudentIdOrderByLastAccessAtDesc(studentId)
                .stream().map(e -> courseProgress(studentId, e)).toList();
        List<LessonProgress> lessons = lessonProgressRepository.findByStudentId(studentId);
        long completedLessons = lessons.stream().filter(l -> l.getStatus() == LessonStatus.COMPLETED).count();
        long totalSeconds = lessons.stream().mapToLong(LessonProgress::getTimeSpentSeconds).sum();

        List<Submission> graded = submissionRepository.findByStudentIdOrderBySubmittedAtDesc(studentId).stream()
                .filter(s -> s.getStatus() == SubmissionStatus.GRADED).toList();
        Double assessmentsAvg = graded.isEmpty() ? null
                : round(graded.stream().mapToDouble(Submission::getScoreOn20).average().orElse(0));

        // Performance par matière à partir des évaluations corrigées
        Map<Long, List<Submission>> bySubject = graded.stream()
                .collect(Collectors.groupingBy(s -> s.getAssessment().getCourse().getSubject().getId()));
        List<SubjectPerformanceDto> subjects = bySubject.values().stream().map(list -> {
            var subject = list.get(0).getAssessment().getCourse().getSubject();
            return new SubjectPerformanceDto(subject.getId(), subject.getName(),
                    round(list.stream().mapToDouble(Submission::getScoreOn20).average().orElse(0)), list.size());
        }).sorted(Comparator.comparing(SubjectPerformanceDto::subjectName)).toList();

        // Moyenne de l'année en cours à partir du carnet de notes
        List<Grade> grades = gradeRepository.findByStudentIdAndAcademicYearOrderByDateDesc(studentId, AcademicYear.current());
        double coefSum = grades.stream().mapToDouble(Grade::getCoefficient).sum();
        Double termAverage = coefSum == 0 ? null
                : round(grades.stream().mapToDouble(g -> g.getValue() * g.getCoefficient()).sum() / coefSum);

        List<String> alerts = new ArrayList<>();
        subjects.stream().filter(s -> s.averageOn20() != null && s.averageOn20() < ALERT_THRESHOLD)
                .forEach(s -> alerts.add("Moyenne faible en " + s.subjectName() + " (" + Scores.fmt(s.averageOn20()) + "/20)"));
        courses.stream().filter(c -> c.lastAccessAt() != null && c.percent() < 100
                        && c.lastAccessAt().isBefore(Instant.now().minusSeconds(7 * 24 * 3600)))
                .forEach(c -> alerts.add("Aucune activité depuis 7 jours sur « " + c.courseTitle() + " »"));

        return new StudentDashboardDto(UserResponse.from(student), courses.size(),
                (int) courses.stream().filter(c -> c.completedAt() != null).count(), (int) completedLessons,
                totalSeconds / 60, graded.size(), assessmentsAvg, termAverage, courses, subjects, alerts);
    }

    private CourseProgressDto courseProgress(Long studentId, Enrollment e) {
        Course c = e.getCourse();
        int total = c.getLessons().size();
        List<Long> done = lessonProgressRepository.findByStudentIdAndLessonCourseId(studentId, c.getId()).stream()
                .filter(lp -> lp.getStatus() == LessonStatus.COMPLETED).map(lp -> lp.getLesson().getId()).toList();
        double percent = total == 0 ? 0 : round(done.size() * 100.0 / total);
        return new CourseProgressDto(c.getId(), c.getTitle(), c.getSubject().getName(), total, done.size(), percent,
                e.getLastAccessAt(), e.getCompletedAt(), done);
    }

    private void ensureStudent(User u) {
        if (u.getRole() != Role.STUDENT) throw new ForbiddenException("Réservé aux élèves");
    }

    private static double round(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}
