package com.nanya.school.parent;

import com.nanya.school.common.Term;
import com.nanya.school.evaluation.AssessmentService;
import com.nanya.school.evaluation.dto.SubmissionDto;
import com.nanya.school.grading.GradeService;
import com.nanya.school.grading.ReportCardService;
import com.nanya.school.grading.dto.GradeDto;
import com.nanya.school.grading.dto.ReportCardDto;
import com.nanya.school.progress.ProgressService;
import com.nanya.school.progress.dto.StudentDashboardDto;
import com.nanya.school.user.CurrentUserService;
import com.nanya.school.user.UserRepository;
import com.nanya.school.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;

/**
 * Espace parent : vue consolidée sur les enfants rattachés.
 * Les contrôles d'accès (parent ↔ enfant) sont faits par StudentAccessService dans chaque service.
 */
@Tag(name = "Espace parent")
@RestController
@RequestMapping("/api/parent")
@PreAuthorize("hasRole('PARENT')")
@RequiredArgsConstructor
public class ParentController {

    private final CurrentUserService currentUser;
    private final UserRepository userRepository;
    private final ProgressService progressService;
    private final GradeService gradeService;
    private final ReportCardService reportCardService;
    private final AssessmentService assessmentService;

    @Operation(summary = "Mes enfants")
    @GetMapping("/children")
    @Transactional(readOnly = true)
    public List<UserResponse> children() {
        var parent = userRepository.findById(currentUser.get().getId()).orElseThrow();
        return parent.getChildren().stream()
                .sorted(Comparator.comparing(u -> u.getFirstName()))
                .map(UserResponse::from).toList();
    }

    @Operation(summary = "Vue d'ensemble de tous mes enfants")
    @GetMapping("/overview")
    @Transactional(readOnly = true)
    public List<StudentDashboardDto> overview() {
        var me = currentUser.get();
        var parent = userRepository.findById(me.getId()).orElseThrow();
        return parent.getChildren().stream().map(c -> progressService.dashboard(me, c.getId())).toList();
    }

    @Operation(summary = "Progression d'un enfant")
    @GetMapping("/children/{childId}/progress")
    public StudentDashboardDto progress(@PathVariable Long childId) {
        return progressService.dashboard(currentUser.get(), childId);
    }

    @Operation(summary = "Notes d'un enfant")
    @GetMapping("/children/{childId}/grades")
    public List<GradeDto> grades(@PathVariable Long childId, @RequestParam(required = false) String academicYear,
                                 @RequestParam(required = false) Term term) {
        return gradeService.studentGrades(currentUser.get(), childId, academicYear, term);
    }

    @Operation(summary = "Bulletins publiés d'un enfant")
    @GetMapping("/children/{childId}/report-cards")
    public List<ReportCardDto> reportCards(@PathVariable Long childId) {
        return reportCardService.ofStudent(currentUser.get(), childId);
    }

    @Operation(summary = "Évaluations passées par un enfant")
    @GetMapping("/children/{childId}/submissions")
    public List<SubmissionDto> submissions(@PathVariable Long childId) {
        return assessmentService.submissionsOfStudent(currentUser.get(), childId);
    }
}
