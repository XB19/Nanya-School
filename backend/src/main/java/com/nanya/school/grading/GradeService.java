package com.nanya.school.grading;

import com.nanya.school.common.Scores;

import com.nanya.school.catalog.SubjectRepository;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.Term;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.evaluation.Assessment;
import com.nanya.school.evaluation.Submission;
import com.nanya.school.grading.dto.GradeDto;
import com.nanya.school.grading.dto.GradeRequest;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.user.StudentAccessService;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class GradeService {

    private final GradeRepository gradeRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final StudentAccessService studentAccess;

    /** Saisie manuelle d'une note (devoir sur table, oral...). */
    public GradeDto add(User teacher, GradeRequest req) {
        User student = userRepository.findById(req.studentId())
                .orElseThrow(() -> new ResourceNotFoundException("Élève", req.studentId()));
        if (student.getRole() != Role.STUDENT) throw new BadRequestException("L'utilisateur n'est pas un élève");
        Grade g = Grade.builder()
                .student(student)
                .subject(subjectRepository.findById(req.subjectId())
                        .orElseThrow(() -> new ResourceNotFoundException("Matière", req.subjectId())))
                .teacher(teacher)
                .label(req.label())
                .value(req.value())
                .coefficient(req.coefficient() != null ? req.coefficient() : 1.0)
                .term(req.term())
                .academicYear(AcademicYear.orCurrent(req.academicYear()))
                .date(req.date() != null ? req.date() : LocalDate.now())
                .comment(req.comment())
                .build();
        gradeRepository.save(g);
        notificationService.notifyStudentAndParents(student, NotificationType.GRADE_ADDED, "Nouvelle note",
                g.getSubject().getName() + " — " + g.getLabel() + " : " + Scores.fmt(g.getValue()) + "/20", "/grades");
        return GradeDto.from(g);
    }

    public GradeDto update(Long id, GradeRequest req) {
        Grade g = get(id);
        g.setLabel(req.label());
        g.setValue(req.value());
        if (req.coefficient() != null) g.setCoefficient(req.coefficient());
        g.setTerm(req.term());
        if (req.academicYear() != null) g.setAcademicYear(req.academicYear());
        if (req.date() != null) g.setDate(req.date());
        g.setComment(req.comment());
        return GradeDto.from(g);
    }

    public void delete(Long id) {
        gradeRepository.delete(get(id));
    }

    /** Appelé quand une évaluation en ligne comptant dans les notes est corrigée. */
    public void recordFromSubmission(Submission s) {
        if (gradeRepository.findBySubmissionId(s.getId()).isPresent()) {
            updateFromSubmission(s);
            return;
        }
        Assessment a = s.getAssessment();
        gradeRepository.save(Grade.builder()
                .student(s.getStudent())
                .subject(a.getCourse().getSubject())
                .teacher(a.getAuthor())
                .submission(s)
                .label(a.getTitle())
                .value(s.getScoreOn20())
                .coefficient(a.getCoefficient())
                .term(a.getTerm() != null ? a.getTerm() : Term.TRIMESTRE_1)
                .academicYear(AcademicYear.orCurrent(a.getAcademicYear()))
                .date(LocalDate.ofInstant(s.getSubmittedAt(), ZoneId.systemDefault()))
                .build());
    }

    public void updateFromSubmission(Submission s) {
        gradeRepository.findBySubmissionId(s.getId()).ifPresent(g -> g.setValue(s.getScoreOn20()));
    }

    @Transactional(readOnly = true)
    public List<GradeDto> studentGrades(User viewer, Long studentId, String academicYear, Term term) {
        studentAccess.checkCanView(viewer, studentId);
        String year = AcademicYear.orCurrent(academicYear);
        var list = term == null ? gradeRepository.findByStudentIdAndAcademicYearOrderByDateDesc(studentId, year)
                : gradeRepository.findByStudentIdAndAcademicYearAndTerm(studentId, year, term);
        return list.stream().map(GradeDto::from).toList();
    }

    private Grade get(Long id) {
        return gradeRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Note", id));
    }
}
