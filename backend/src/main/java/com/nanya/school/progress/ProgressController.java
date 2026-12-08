package com.nanya.school.progress;

import com.nanya.school.progress.dto.CourseProgressDto;
import com.nanya.school.progress.dto.LessonProgressRequest;
import com.nanya.school.progress.dto.StudentDashboardDto;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.function.Supplier;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@Tag(name = "Suivi de progression")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ProgressController {

    private final ProgressService service;
    private final CurrentUserService currentUser;

    @Operation(summary = "S'inscrire à un cours")
    @PostMapping("/courses/{courseId}/enroll")
    @PreAuthorize("hasRole('STUDENT')")
    public CourseProgressDto enroll(@PathVariable Long courseId) {
        return retryOnConflict(() -> service.enroll(currentUser.get(), courseId));
    }

    @Operation(summary = "Signaler l'ouverture d'une leçon (+ temps passé)")
    @PostMapping("/lessons/{lessonId}/start")
    @PreAuthorize("hasRole('STUDENT')")
    public CourseProgressDto start(@PathVariable Long lessonId,
                                   @RequestBody(required = false) LessonProgressRequest req) {
        return retryOnConflict(() -> service.startLesson(currentUser.get(), lessonId, req));
    }

    @Operation(summary = "Marquer une leçon comme terminée")
    @PostMapping("/lessons/{lessonId}/complete")
    @PreAuthorize("hasRole('STUDENT')")
    public CourseProgressDto complete(@PathVariable Long lessonId,
                                      @RequestBody(required = false) LessonProgressRequest req) {
        return retryOnConflict(() -> service.completeLesson(currentUser.get(), lessonId, req));
    }

    @Operation(summary = "Mon tableau de bord de progression (élève)")
    @GetMapping("/progress/me")
    @PreAuthorize("hasRole('STUDENT')")
    public StudentDashboardDto myDashboard() {
        var me = currentUser.get();
        return service.dashboard(me, me.getId());
    }

    @Operation(summary = "Tableau de bord d'un élève (enseignant, admin, parent)")
    @GetMapping("/students/{studentId}/progress")
    public StudentDashboardDto dashboard(@PathVariable Long studentId) {
        return service.dashboard(currentUser.get(), studentId);
    }

    @GetMapping("/students/{studentId}/courses/{courseId}/progress")
    public CourseProgressDto courseProgress(@PathVariable Long studentId, @PathVariable Long courseId) {
        return service.progressInCourse(currentUser.get(), studentId, courseId);
    }

    /** Deux requêtes simultanées peuvent créer la même inscription : on rejoue une fois (nouvelle transaction). */
    private static <T> T retryOnConflict(Supplier<T> action) {
        try {
            return action.get();
        } catch (DataIntegrityViolationException e) {
            return action.get();
        }
    }
}
