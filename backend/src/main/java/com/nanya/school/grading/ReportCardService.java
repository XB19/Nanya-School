package com.nanya.school.grading;

import com.nanya.school.common.Scores;

import com.nanya.school.catalog.Subject;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.Term;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.grading.dto.AppreciationRequest;
import com.nanya.school.grading.dto.GenerateReportCardsRequest;
import com.nanya.school.grading.dto.ReportCardDto;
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
public class ReportCardService {

    private final ReportCardRepository reportCardRepository;
    private final GradeRepository gradeRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final StudentAccessService studentAccess;

    /**
     * Calcule (ou recalcule) les bulletins : moyenne par matière pondérée par les coefficients des notes,
     * moyenne générale pondérée par les coefficients des matières, puis rang et min/max dans le niveau.
     */
    public List<ReportCardDto> generate(GenerateReportCardsRequest req) {
        String year = AcademicYear.orCurrent(req.academicYear());
        List<User> students;
        if (req.studentId() != null) {
            User s = userRepository.findById(req.studentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Élève", req.studentId()));
            if (s.getRole() != Role.STUDENT) throw new BadRequestException("L'utilisateur n'est pas un élève");
            students = List.of(s);
        } else if (req.levelId() != null) {
            students = userRepository.findByRoleAndLevelId(Role.STUDENT, req.levelId());
        } else {
            throw new BadRequestException("Indiquez levelId ou studentId");
        }

        List<ReportCard> cards = new ArrayList<>();
        for (User student : students) {
            ReportCard card = reportCardRepository.findByStudentIdAndTermAndAcademicYear(student.getId(), req.term(), year)
                    .orElseGet(() -> ReportCard.builder().student(student).term(req.term()).academicYear(year).build());
            card.setLevel(student.getLevel());
            fill(card, gradeRepository.findByStudentIdAndAcademicYearAndTerm(student.getId(), year, req.term()));
            cards.add(reportCardRepository.save(card));
        }

        if (req.levelId() != null) {
            rankWithinLevel(reportCardRepository.findByLevelIdAndTermAndAcademicYear(req.levelId(), req.term(), year));
        }
        return cards.stream().map(ReportCardDto::from).toList();
    }

    private void fill(ReportCard card, List<Grade> grades) {
        Map<Long, String> previousAppreciations = card.getEntries().stream()
                .filter(e -> e.getAppreciation() != null)
                .collect(Collectors.toMap(e -> e.getSubject().getId(), ReportCardEntry::getAppreciation));
        card.getEntries().clear();

        Map<Subject, List<Grade>> bySubject = grades.stream()
                .collect(Collectors.groupingBy(Grade::getSubject, LinkedHashMap::new, Collectors.toList()));
        double weighted = 0;
        double totalCoef = 0;
        for (var e : bySubject.entrySet()) {
            double sum = 0, coef = 0;
            for (Grade g : e.getValue()) {
                sum += g.getValue() * g.getCoefficient();
                coef += g.getCoefficient();
            }
            if (coef == 0) continue;
            double avg = round(sum / coef);
            Subject subject = e.getKey();
            card.getEntries().add(ReportCardEntry.builder().reportCard(card).subject(subject).average(avg)
                    .coefficient(subject.getCoefficient()).gradeCount(e.getValue().size())
                    .appreciation(previousAppreciations.get(subject.getId())).build());
            weighted += avg * subject.getCoefficient();
            totalCoef += subject.getCoefficient();
        }
        card.setGeneralAverage(totalCoef == 0 ? null : round(weighted / totalCoef));
    }

    private void rankWithinLevel(List<ReportCard> cards) {
        List<ReportCard> ranked = cards.stream().filter(c -> c.getGeneralAverage() != null)
                .sorted(Comparator.comparing(ReportCard::getGeneralAverage).reversed()).toList();
        int rank = 0;
        Double previous = null;
        for (int i = 0; i < ranked.size(); i++) {
            ReportCard c = ranked.get(i);
            if (!c.getGeneralAverage().equals(previous)) rank = i + 1; // ex-aequo
            previous = c.getGeneralAverage();
            c.setRank(rank);
            c.setClassSize(ranked.size());
        }
        // min / max par matière
        Map<Long, DoubleSummaryStatistics> stats = cards.stream().flatMap(c -> c.getEntries().stream())
                .collect(Collectors.groupingBy(e -> e.getSubject().getId(),
                        Collectors.summarizingDouble(ReportCardEntry::getAverage)));
        cards.forEach(c -> c.getEntries().forEach(e -> {
            var s = stats.get(e.getSubject().getId());
            e.setMinAverageInLevel(s.getMin());
            e.setMaxAverageInLevel(s.getMax());
        }));
    }

    public ReportCardDto setAppreciations(Long id, AppreciationRequest req) {
        ReportCard card = get(id);
        if (req.generalAppreciation() != null) card.setGeneralAppreciation(req.generalAppreciation());
        if (req.subjectAppreciations() != null) {
            card.getEntries().forEach(e -> {
                String a = req.subjectAppreciations().get(e.getSubject().getId());
                if (a != null) e.setAppreciation(a);
            });
        }
        return ReportCardDto.from(card);
    }

    public ReportCardDto publish(Long id) {
        ReportCard card = get(id);
        if (!card.isPublished()) {
            card.setPublished(true);
            card.setPublishedAt(Instant.now());
            notificationService.notifyStudentAndParents(card.getStudent(), NotificationType.REPORT_CARD_PUBLISHED,
                    "Bulletin disponible",
                    "Le bulletin du " + label(card.getTerm()) + " " + card.getAcademicYear() + " est disponible"
                            + (card.getGeneralAverage() != null ? " (moyenne : " + Scores.fmt(card.getGeneralAverage()) + "/20)" : "")
                            + ".",
                    "/report-cards/" + card.getId());
        }
        return ReportCardDto.from(card);
    }

    @Transactional(readOnly = true)
    public List<ReportCardDto> ofStudent(User viewer, Long studentId) {
        studentAccess.checkCanView(viewer, studentId);
        boolean staff = viewer.getRole() == Role.ADMIN || viewer.getRole() == Role.TEACHER;
        var list = staff ? reportCardRepository.findByStudentIdOrderByAcademicYearDescTermDesc(studentId)
                : reportCardRepository.findByStudentIdAndPublishedTrueOrderByAcademicYearDescTermDesc(studentId);
        return list.stream().map(ReportCardDto::from).toList();
    }

    @Transactional(readOnly = true)
    public ReportCardDto detail(User viewer, Long id) {
        ReportCard card = get(id);
        studentAccess.checkCanView(viewer, card.getStudent().getId());
        boolean staff = viewer.getRole() == Role.ADMIN || viewer.getRole() == Role.TEACHER;
        if (!card.isPublished() && !staff) throw new ResourceNotFoundException("Bulletin", id);
        return ReportCardDto.from(card);
    }

    private ReportCard get(Long id) {
        return reportCardRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Bulletin", id));
    }

    private static double round(double v) {
        return Math.round(v * 100.0) / 100.0;
    }

    private static String label(Term t) {
        return switch (t) {
            case TRIMESTRE_1 -> "1er trimestre";
            case TRIMESTRE_2 -> "2e trimestre";
            case TRIMESTRE_3 -> "3e trimestre";
        };
    }
}
