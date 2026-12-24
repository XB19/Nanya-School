package com.nanya.school.evaluation;

import com.nanya.school.common.Scores;

import com.nanya.school.catalog.CatalogService;
import com.nanya.school.catalog.Course;
import com.nanya.school.catalog.Series;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.evaluation.dto.*;
import com.nanya.school.grading.GradeService;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.user.StudentAccessService;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional
public class AssessmentService {

    private final AssessmentRepository assessmentRepository;
    private final SubmissionRepository submissionRepository;
    private final CatalogService catalogService;
    private final GradeService gradeService;
    private final NotificationService notificationService;
    private final UserRepository userRepository;
    private final StudentAccessService studentAccess;

    // ---------------- Gestion (enseignant) ----------------

    public AssessmentDetail create(User author, AssessmentRequest req) {
        Course course = catalogService.getCourse(req.courseId());
        CatalogService.checkCanEdit(author, course);
        Assessment a = new Assessment();
        a.setAuthor(author);
        apply(a, course, req);
        assessmentRepository.save(a);
        if (a.isPublished()) notifyAvailable(a);
        return AssessmentDetail.from(a, true);
    }

    public AssessmentDetail update(User editor, Long id, AssessmentRequest req) {
        Assessment a = get(id);
        CatalogService.checkCanEdit(editor, a.getCourse());
        if (!submissionRepository.findByAssessmentIdOrderBySubmittedAtDesc(id).isEmpty() && req.questions() != null) {
            throw new BadRequestException("Impossible de modifier les questions : des copies ont déjà été remises");
        }
        boolean wasPublished = a.isPublished();
        apply(a, catalogService.getCourse(req.courseId()), req);
        if (!wasPublished && a.isPublished()) notifyAvailable(a);
        return AssessmentDetail.from(a, true);
    }

    public AssessmentSummary setPublished(User editor, Long id, boolean published) {
        Assessment a = get(id);
        CatalogService.checkCanEdit(editor, a.getCourse());
        if (published && a.getQuestions().isEmpty()) {
            throw new BadRequestException("Ajoutez au moins une question avant de publier");
        }
        boolean wasPublished = a.isPublished();
        a.setPublished(published);
        if (!wasPublished && published) notifyAvailable(a);
        return AssessmentSummary.from(a);
    }

    public void delete(User editor, Long id) {
        Assessment a = get(id);
        CatalogService.checkCanEdit(editor, a.getCourse());
        submissionRepository.deleteAll(submissionRepository.findByAssessmentIdOrderBySubmittedAtDesc(id));
        assessmentRepository.delete(a);
    }

    private void apply(Assessment a, Course course, AssessmentRequest req) {
        a.setCourse(course);
        a.setTitle(req.title());
        a.setInstructions(req.instructions());
        a.setType(req.type());
        a.setDurationMinutes(req.durationMinutes());
        a.setMaxAttempts(req.maxAttempts());
        a.setAvailableFrom(req.availableFrom());
        a.setDueAt(req.dueAt());
        if (req.countsInGrades() != null) a.setCountsInGrades(req.countsInGrades());
        if (req.coefficient() != null) a.setCoefficient(req.coefficient());
        a.setTerm(req.term());
        a.setAcademicYear(AcademicYear.orCurrent(req.academicYear()));
        if (req.published() != null) a.setPublished(req.published());
        if (a.isCountsInGrades() && a.getTerm() == null) {
            throw new BadRequestException("Le trimestre est obligatoire pour une évaluation comptant dans les notes");
        }
        if (req.questions() != null) {
            a.getQuestions().clear();
            int pos = 1;
            for (QuestionRequest qr : req.questions()) {
                a.getQuestions().add(buildQuestion(a, qr, pos++));
            }
        }
    }

    private Question buildQuestion(Assessment a, QuestionRequest qr, int position) {
        Question q = Question.builder().assessment(a).text(qr.text()).type(qr.type())
                .points(qr.points() != null ? qr.points() : 1.0).position(position)
                .expectedAnswer(qr.expectedAnswer()).explanation(qr.explanation()).build();
        List<QuestionRequest.ChoiceRequest> choices = qr.choices() != null ? qr.choices() : List.of();
        switch (qr.type()) {
            case SINGLE_CHOICE, TRUE_FALSE, MULTIPLE_CHOICE -> {
                long correct = choices.stream().filter(QuestionRequest.ChoiceRequest::correct).count();
                if (choices.size() < 2 || correct == 0) {
                    throw new BadRequestException("Question « " + qr.text() + " » : au moins 2 choix dont 1 correct");
                }
                if (qr.type() != QuestionType.MULTIPLE_CHOICE && correct > 1) {
                    throw new BadRequestException("Question « " + qr.text() + " » : une seule bonne réponse attendue");
                }
            }
            case SHORT_ANSWER -> {
                if (qr.expectedAnswer() == null || qr.expectedAnswer().isBlank()) {
                    throw new BadRequestException("Question « " + qr.text() + " » : réponse attendue manquante");
                }
            }
            case OPEN -> {
            }
        }
        for (var cr : choices) {
            q.getChoices().add(Choice.builder().question(q).text(cr.text()).correct(cr.correct()).build());
        }
        return q;
    }

    private void notifyAvailable(Assessment a) {
        userRepository.findByRoleAndLevelId(Role.STUDENT, a.getCourse().getLevel().getId()).stream()
                .filter(s -> Series.concerns(a.getCourse(), s)).forEach(s ->
                notificationService.notify(s, NotificationType.ASSESSMENT_AVAILABLE, "Nouvelle évaluation",
                        "« " + a.getTitle() + " » en " + a.getCourse().getSubject().getName()
                                + (a.getDueAt() != null ? " — à rendre avant le " + a.getDueAt() : ""),
                        "/assessments/" + a.getId()));
    }

    // ---------------- Consultation ----------------

    @Transactional(readOnly = true)
    public List<AssessmentSummary> list(User viewer, Long courseId) {
        List<Assessment> list;
        if (courseId != null) {
            list = assessmentRepository.findByCourseIdOrderByCreatedAtDesc(courseId);
        } else if (viewer.getRole() == Role.STUDENT && viewer.getLevel() != null) {
            list = assessmentRepository.findByCourseLevelIdAndPublishedTrueOrderByCreatedAtDesc(viewer.getLevel().getId())
                    .stream().filter(a -> Series.concerns(a.getCourse(), viewer)).toList();
        } else if (CatalogService.canManageContent(viewer)) {
            list = assessmentRepository.findAll();
        } else {
            list = List.of();
        }
        return list.stream().filter(a -> isVisible(viewer, a)).map(AssessmentSummary::from).toList();
    }

    @Transactional(readOnly = true)
    public AssessmentDetail detail(User viewer, Long id) {
        Assessment a = get(id);
        if (!isVisible(viewer, a)) throw new ResourceNotFoundException("Évaluation", id);
        return AssessmentDetail.from(a, CatalogService.canManageContent(viewer));
    }

    private boolean isVisible(User viewer, Assessment a) {
        return CatalogService.canManageContent(viewer) || (a.isPublished() && a.getCourse().isPublished());
    }

    public Assessment get(Long id) {
        return assessmentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Évaluation", id));
    }

    // ---------------- Passage & correction ----------------

    public SubmissionDto submit(User student, Long assessmentId, SubmitRequest req) {
        if (student.getRole() != Role.STUDENT) throw new ForbiddenException("Seuls les élèves peuvent composer");
        Assessment a = get(assessmentId);
        if (!isVisible(student, a)) throw new ResourceNotFoundException("Évaluation", assessmentId);
        Instant now = Instant.now();
        if (a.getAvailableFrom() != null && now.isBefore(a.getAvailableFrom())) {
            throw new BadRequestException("Cette évaluation n'est pas encore ouverte");
        }
        if (a.getDueAt() != null && now.isAfter(a.getDueAt())) {
            throw new BadRequestException("La date limite est dépassée");
        }
        long attempts = submissionRepository.countByAssessmentIdAndStudentId(assessmentId, student.getId());
        if (a.getMaxAttempts() != null && attempts >= a.getMaxAttempts()) {
            throw new BadRequestException("Nombre maximal de tentatives atteint");
        }

        Map<Long, SubmitRequest.AnswerRequest> byQuestion = req.answers().stream()
                .collect(Collectors.toMap(SubmitRequest.AnswerRequest::questionId, x -> x, (x, y) -> y));

        Submission s = Submission.builder().assessment(a).student(student).attemptNumber((int) attempts + 1)
                .submittedAt(now).maxScore(a.getMaxScore()).status(SubmissionStatus.SUBMITTED).build();

        for (Question q : a.getQuestions()) {
            var ar = byQuestion.get(q.getId());
            Answer ans = Answer.builder().submission(s).question(q).build();
            if (ar != null) {
                if (ar.choiceIds() != null) ans.getSelectedChoiceIds().addAll(ar.choiceIds());
                ans.setTextAnswer(ar.text());
            }
            autoCorrect(q, ans);
            s.getAnswers().add(ans);
        }
        recompute(s);
        submissionRepository.save(s);
        if (s.getStatus() == SubmissionStatus.GRADED) finalizeGrading(s);
        return SubmissionDto.from(s, true);
    }

    private void autoCorrect(Question q, Answer ans) {
        switch (q.getType()) {
            case SINGLE_CHOICE, TRUE_FALSE, MULTIPLE_CHOICE -> {
                Set<Long> expected = q.getChoices().stream().filter(Choice::isCorrect).map(Choice::getId)
                        .collect(Collectors.toSet());
                boolean ok = expected.equals(ans.getSelectedChoiceIds());
                ans.setCorrect(ok);
                ans.setPointsAwarded(ok ? q.getPoints() : 0.0);
            }
            case SHORT_ANSWER -> {
                String given = normalize(ans.getTextAnswer());
                boolean ok = !given.isEmpty() && Arrays.stream(q.getExpectedAnswer().split("\\|"))
                        .map(this::normalize).anyMatch(given::equals);
                ans.setCorrect(ok);
                ans.setPointsAwarded(ok ? q.getPoints() : 0.0);
            }
            case OPEN -> {
                // Réponse vide : 0 directement ; sinon correction manuelle.
                if (ans.getTextAnswer() == null || ans.getTextAnswer().isBlank()) {
                    ans.setCorrect(false);
                    ans.setPointsAwarded(0.0);
                }
            }
        }
    }

    private String normalize(String s) {
        return s == null ? "" : s.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }

    private void recompute(Submission s) {
        boolean pending = s.getAnswers().stream().anyMatch(x -> x.getPointsAwarded() == null);
        s.setScore(s.getAnswers().stream().map(Answer::getPointsAwarded).filter(Objects::nonNull)
                .mapToDouble(Double::doubleValue).sum());
        if (!pending) {
            s.setStatus(SubmissionStatus.GRADED);
            s.setGradedAt(Instant.now());
        }
    }

    public SubmissionDto grade(User teacher, Long submissionId, GradeSubmissionRequest req) {
        Submission s = getSubmission(submissionId);
        CatalogService.checkCanEdit(teacher, s.getAssessment().getCourse());
        boolean alreadyGraded = s.getStatus() == SubmissionStatus.GRADED;
        if (req.answers() != null) {
            Map<Long, Answer> answers = s.getAnswers().stream().collect(Collectors.toMap(Answer::getId, x -> x));
            for (var g : req.answers()) {
                Answer ans = answers.get(g.answerId());
                if (ans == null) throw new BadRequestException("Réponse " + g.answerId() + " absente de cette copie");
                if (g.points() < 0 || g.points() > ans.getQuestion().getPoints()) {
                    throw new BadRequestException("Points hors barème pour la réponse " + g.answerId());
                }
                ans.setPointsAwarded(g.points());
                ans.setCorrect(g.points() >= ans.getQuestion().getPoints());
                ans.setComment(g.comment());
            }
        }
        if (req.feedback() != null) s.setTeacherFeedback(req.feedback());
        recompute(s);
        if (s.getStatus() == SubmissionStatus.GRADED) {
            if (alreadyGraded) gradeService.updateFromSubmission(s);
            else finalizeGrading(s);
        }
        return SubmissionDto.from(s, true);
    }

    private void finalizeGrading(Submission s) {
        Assessment a = s.getAssessment();
        if (a.isCountsInGrades()) gradeService.recordFromSubmission(s);
        notificationService.notifyStudentAndParents(s.getStudent(), NotificationType.ASSESSMENT_GRADED,
                "Évaluation corrigée",
                "« " + a.getTitle() + " » : " + Scores.fmt(s.getScoreOn20()) + "/20", "/submissions/" + s.getId());
    }

    // ---------------- Copies ----------------

    @Transactional(readOnly = true)
    public SubmissionDto submissionDetail(User viewer, Long id) {
        Submission s = getSubmission(id);
        if (viewer.getRole() == Role.TEACHER) {
            CatalogService.checkCanEdit(viewer, s.getAssessment().getCourse());
        } else {
            studentAccess.checkCanView(viewer, s.getStudent().getId());
        }
        return SubmissionDto.from(s, true);
    }

    @Transactional(readOnly = true)
    public List<SubmissionDto> submissionsOfAssessment(User teacher, Long assessmentId) {
        Assessment a = get(assessmentId);
        CatalogService.checkCanEdit(teacher, a.getCourse());
        return submissionRepository.findByAssessmentIdOrderBySubmittedAtDesc(assessmentId).stream()
                .map(s -> SubmissionDto.from(s, false)).toList();
    }

    @Transactional(readOnly = true)
    public List<SubmissionDto> submissionsOfStudent(User viewer, Long studentId) {
        studentAccess.checkCanView(viewer, studentId);
        return submissionRepository.findByStudentIdOrderBySubmittedAtDesc(studentId).stream()
                .map(s -> SubmissionDto.from(s, false)).toList();
    }

    @Transactional(readOnly = true)
    public List<SubmissionDto> pendingForTeacher(User teacher) {
        return submissionRepository.findByStatusAndAssessmentCourseTeacherId(SubmissionStatus.SUBMITTED, teacher.getId())
                .stream().map(s -> SubmissionDto.from(s, false)).toList();
    }

    private Submission getSubmission(Long id) {
        return submissionRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Copie", id));
    }
}
