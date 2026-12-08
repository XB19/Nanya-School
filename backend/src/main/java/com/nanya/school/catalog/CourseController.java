package com.nanya.school.catalog;

import com.nanya.school.catalog.dto.*;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Cours, leçons, exercices et ressources")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class CourseController {

    private final CatalogService catalog;
    private final CurrentUserService currentUser;

    // ----- Cours -----

    @Operation(summary = "Rechercher des cours (niveau, matière, texte)")
    @GetMapping("/courses")
    public List<CourseSummary> courses(@RequestParam(required = false) Long levelId,
                                       @RequestParam(required = false) Long subjectId,
                                       @RequestParam(required = false) String q) {
        return catalog.searchCourses(currentUser.get(), levelId, subjectId, q);
    }

    @Operation(summary = "Détail d'un cours avec ses leçons et ressources")
    @GetMapping("/courses/{id}")
    public CourseDetail course(@PathVariable Long id) {
        return catalog.courseDetail(currentUser.get(), id);
    }

    @PostMapping("/courses")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public CourseSummary createCourse(@Valid @RequestBody CourseRequest req) {
        return catalog.createCourse(currentUser.get(), req);
    }

    @PutMapping("/courses/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public CourseSummary updateCourse(@PathVariable Long id, @Valid @RequestBody CourseRequest req) {
        return catalog.updateCourse(currentUser.get(), id, req);
    }

    @Operation(summary = "Publier / dépublier un cours")
    @PatchMapping("/courses/{id}/published")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public CourseSummary publish(@PathVariable Long id, @RequestParam boolean value) {
        return catalog.setPublished(currentUser.get(), id, value);
    }

    @DeleteMapping("/courses/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void deleteCourse(@PathVariable Long id) {
        catalog.deleteCourse(currentUser.get(), id);
    }

    // ----- Leçons -----

    @Operation(summary = "Contenu d'une leçon (solutions masquées pour les élèves)")
    @GetMapping("/lessons/{id}")
    public LessonDetail lesson(@PathVariable Long id) {
        return catalog.lessonDetail(currentUser.get(), id);
    }

    @PostMapping("/courses/{courseId}/lessons")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public LessonDetail addLesson(@PathVariable Long courseId, @Valid @RequestBody LessonRequest req) {
        return catalog.addLesson(currentUser.get(), courseId, req);
    }

    @PutMapping("/lessons/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public LessonDetail updateLesson(@PathVariable Long id, @Valid @RequestBody LessonRequest req) {
        return catalog.updateLesson(currentUser.get(), id, req);
    }

    @DeleteMapping("/lessons/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void deleteLesson(@PathVariable Long id) {
        catalog.deleteLesson(currentUser.get(), id);
    }

    // ----- Exercices -----

    @PostMapping("/lessons/{lessonId}/exercises")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public ExerciseDto addExercise(@PathVariable Long lessonId, @Valid @RequestBody ExerciseDto dto) {
        return catalog.addExercise(currentUser.get(), lessonId, dto);
    }

    @PutMapping("/exercises/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public ExerciseDto updateExercise(@PathVariable Long id, @Valid @RequestBody ExerciseDto dto) {
        return catalog.updateExercise(currentUser.get(), id, dto);
    }

    @DeleteMapping("/exercises/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void deleteExercise(@PathVariable Long id) {
        catalog.deleteExercise(currentUser.get(), id);
    }

    @Operation(summary = "Afficher la solution d'un exercice")
    @GetMapping("/exercises/{id}/solution")
    public ExerciseDto solution(@PathVariable Long id) {
        return catalog.exerciseWithSolution(id);
    }

    // ----- Ressources -----

    @PostMapping("/courses/{courseId}/resources")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public ResourceDto addResource(@PathVariable Long courseId, @Valid @RequestBody ResourceDto dto) {
        return catalog.addResource(currentUser.get(), courseId, dto);
    }

    @DeleteMapping("/resources/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public void deleteResource(@PathVariable Long id) {
        catalog.deleteResource(currentUser.get(), id);
    }
}
