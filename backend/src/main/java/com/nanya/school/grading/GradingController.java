package com.nanya.school.grading;

import com.nanya.school.common.Term;
import com.nanya.school.grading.dto.*;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Notes et bulletins")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GradingController {

    private final GradeService gradeService;
    private final ReportCardService reportCardService;
    private final CurrentUserService currentUser;

    // ----- Notes -----

    @Operation(summary = "Notes d'un élève (année scolaire courante par défaut)")
    @GetMapping("/students/{studentId}/grades")
    public List<GradeDto> grades(@PathVariable Long studentId, @RequestParam(required = false) String academicYear,
                                 @RequestParam(required = false) Term term) {
        return gradeService.studentGrades(currentUser.get(), studentId, academicYear, term);
    }

    @Operation(summary = "Saisir une note")
    @PostMapping("/grades")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public GradeDto addGrade(@Valid @RequestBody GradeRequest req) {
        return gradeService.add(currentUser.get(), req);
    }

    @PutMapping("/grades/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public GradeDto updateGrade(@PathVariable Long id, @Valid @RequestBody GradeRequest req) {
        return gradeService.update(id, req);
    }

    @DeleteMapping("/grades/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void deleteGrade(@PathVariable Long id) {
        gradeService.delete(id);
    }

    // ----- Bulletins -----

    @Operation(summary = "Générer / recalculer les bulletins d'un niveau ou d'un élève")
    @PostMapping("/report-cards/generate")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public List<ReportCardDto> generate(@Valid @RequestBody GenerateReportCardsRequest req) {
        return reportCardService.generate(req);
    }

    @Operation(summary = "Bulletins d'un élève (publiés uniquement pour élève/parent)")
    @GetMapping("/students/{studentId}/report-cards")
    public List<ReportCardDto> studentReportCards(@PathVariable Long studentId) {
        return reportCardService.ofStudent(currentUser.get(), studentId);
    }

    @GetMapping("/report-cards/{id}")
    public ReportCardDto reportCard(@PathVariable Long id) {
        return reportCardService.detail(currentUser.get(), id);
    }

    @Operation(summary = "Saisir les appréciations")
    @PatchMapping("/report-cards/{id}/appreciations")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public ReportCardDto appreciations(@PathVariable Long id, @RequestBody AppreciationRequest req) {
        return reportCardService.setAppreciations(id, req);
    }

    @Operation(summary = "Publier un bulletin (notifie l'élève et ses parents)")
    @PostMapping("/report-cards/{id}/publish")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public ReportCardDto publish(@PathVariable Long id) {
        return reportCardService.publish(id);
    }
}
