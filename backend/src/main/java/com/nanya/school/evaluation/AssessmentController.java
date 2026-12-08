package com.nanya.school.evaluation;

import com.nanya.school.evaluation.dto.*;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Évaluations et tests")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class AssessmentController {

    private final AssessmentService service;
    private final CurrentUserService currentUser;

    @Operation(summary = "Lister les évaluations (d'un cours, ou de mon niveau pour un élève)")
    @GetMapping("/assessments")
    public List<AssessmentSummary> list(@RequestParam(required = false) Long courseId) {
        return service.list(currentUser.get(), courseId);
    }

    @Operation(summary = "Sujet de l'évaluation (réponses masquées pour l'élève)")
    @GetMapping("/assessments/{id}")
    public AssessmentDetail detail(@PathVariable Long id) {
        return service.detail(currentUser.get(), id);
    }

    @PostMapping("/assessments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public AssessmentDetail create(@Valid @RequestBody AssessmentRequest req) {
        return service.create(currentUser.get(), req);
    }

    @PutMapping("/assessments/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public AssessmentDetail update(@PathVariable Long id, @Valid @RequestBody AssessmentRequest req) {
        return service.update(currentUser.get(), id, req);
    }

    @PatchMapping("/assessments/{id}/published")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public AssessmentSummary publish(@PathVariable Long id, @RequestParam boolean value) {
        return service.setPublished(currentUser.get(), id, value);
    }

    @DeleteMapping("/assessments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void delete(@PathVariable Long id) {
        service.delete(currentUser.get(), id);
    }

    @Operation(summary = "Rendre sa copie (correction automatique des QCM et réponses courtes)")
    @PostMapping("/assessments/{id}/submissions")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('STUDENT')")
    public SubmissionDto submit(@PathVariable Long id, @Valid @RequestBody SubmitRequest req) {
        return service.submit(currentUser.get(), id, req);
    }

    @Operation(summary = "Copies remises pour une évaluation")
    @GetMapping("/assessments/{id}/submissions")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public List<SubmissionDto> submissions(@PathVariable Long id) {
        return service.submissionsOfAssessment(currentUser.get(), id);
    }

    @Operation(summary = "Copies en attente de correction (enseignant)")
    @GetMapping("/submissions/pending")
    @PreAuthorize("hasRole('TEACHER')")
    public List<SubmissionDto> pending() {
        return service.pendingForTeacher(currentUser.get());
    }

    @Operation(summary = "Détail d'une copie corrigée")
    @GetMapping("/submissions/{id}")
    public SubmissionDto submission(@PathVariable Long id) {
        return service.submissionDetail(currentUser.get(), id);
    }

    @Operation(summary = "Corriger les questions ouvertes d'une copie")
    @PatchMapping("/submissions/{id}/grade")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public SubmissionDto grade(@PathVariable Long id, @Valid @RequestBody GradeSubmissionRequest req) {
        return service.grade(currentUser.get(), id, req);
    }

    @Operation(summary = "Historique des copies d'un élève")
    @GetMapping("/students/{studentId}/submissions")
    public List<SubmissionDto> studentSubmissions(@PathVariable Long studentId) {
        return service.submissionsOfStudent(currentUser.get(), studentId);
    }
}
