package com.nanya.school.schoollife;

import com.nanya.school.schoollife.dto.*;
import com.nanya.school.user.CurrentUserService;
import com.nanya.school.user.Role;
import com.nanya.school.user.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Tag(name = "Vie scolaire", description = "Classes, emploi du temps, appel et présences")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SchoolLifeController {

    private final SchoolLifeService service;
    private final CurrentUserService currentUser;

    // ----- Classes -----

    @Operation(summary = "Classes d'une année scolaire (année courante par défaut)")
    @GetMapping("/classes")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','ACCOUNTANT')")
    public List<SchoolClassDto> classes(@RequestParam(required = false) String academicYear) {
        return service.classes(academicYear);
    }

    @GetMapping("/classes/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','ACCOUNTANT')")
    public SchoolClassDto classDetail(@PathVariable Long id) {
        return service.classDetail(id);
    }

    @PostMapping("/classes")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public SchoolClassDto createClass(@Valid @RequestBody SchoolClassRequest req) {
        return service.createClass(req);
    }

    @PutMapping("/classes/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public SchoolClassDto updateClass(@PathVariable Long id, @Valid @RequestBody SchoolClassRequest req) {
        return service.updateClass(id, req);
    }

    @DeleteMapping("/classes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteClass(@PathVariable Long id) {
        service.deleteClass(id);
    }

    @Operation(summary = "Élèves d'une classe")
    @GetMapping("/classes/{id}/students")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER','ACCOUNTANT')")
    public List<UserResponse> students(@PathVariable Long id) {
        return service.students(id).stream().map(UserResponse::from).toList();
    }

    @Operation(summary = "Affecter un élève à une classe")
    @PostMapping("/classes/{id}/students/{studentId}")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse assign(@PathVariable Long id, @PathVariable Long studentId) {
        return UserResponse.from(service.assignStudent(id, studentId));
    }

    @DeleteMapping("/classes/{id}/students/{studentId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void unassign(@PathVariable Long id, @PathVariable Long studentId) {
        service.removeStudent(id, studentId);
    }

    // ----- Emploi du temps -----

    @Operation(summary = "Emploi du temps d'une classe")
    @GetMapping("/classes/{id}/timetable")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public List<ScheduleSlotDto> classTimetable(@PathVariable Long id) {
        return service.classTimetable(id);
    }

    @Operation(summary = "Mon emploi du temps (élève : sa classe ; enseignant : ses cours)")
    @GetMapping("/timetable/me")
    public List<ScheduleSlotDto> myTimetable() {
        return service.myTimetable(currentUser.get());
    }

    @Operation(summary = "Emploi du temps d'un élève (élève, parents, personnel)")
    @GetMapping("/students/{studentId}/timetable")
    public List<ScheduleSlotDto> studentTimetable(@PathVariable Long studentId) {
        return service.studentTimetable(currentUser.get(), studentId);
    }

    @Operation(summary = "Emploi du temps d'un enseignant")
    @GetMapping("/teachers/{teacherId}/timetable")
    @PreAuthorize("hasRole('ADMIN')")
    public List<ScheduleSlotDto> teacherTimetable(@PathVariable Long teacherId) {
        return service.teacherTimetable(teacherId);
    }

    @Operation(summary = "Ajouter un créneau (contrôle des conflits classe / enseignant)")
    @PostMapping("/schedule-slots")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public ScheduleSlotDto createSlot(@Valid @RequestBody ScheduleSlotRequest req) {
        return service.createSlot(req);
    }

    @PutMapping("/schedule-slots/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ScheduleSlotDto updateSlot(@PathVariable Long id, @Valid @RequestBody ScheduleSlotRequest req) {
        return service.updateSlot(id, req);
    }

    @DeleteMapping("/schedule-slots/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteSlot(@PathVariable Long id) {
        service.deleteSlot(id);
    }

    // ----- Présences -----

    @Operation(summary = "Feuille d'appel d'un créneau à une date")
    @GetMapping("/attendance/sheet")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public AttendanceSheetDto sheet(@RequestParam Long slotId,
                                    @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.sheet(currentUser.get(), slotId, date);
    }

    @Operation(summary = "Enregistrer l'appel (notifie élève et parents en cas d'absence ou de retard)")
    @PostMapping("/attendance/sheet")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public AttendanceSheetDto saveSheet(@Valid @RequestBody AttendanceSheetRequest req) {
        return service.saveSheet(currentUser.get(), req);
    }

    @Operation(summary = "Pointer la présence / l'absence d'un enseignant sur un créneau")
    @PostMapping("/attendance/teacher")
    @PreAuthorize("hasRole('ADMIN')")
    public AttendanceSheetDto teacherAttendance(@Valid @RequestBody TeacherAttendanceRequest req) {
        return service.setTeacherAttendance(currentUser.get(), req);
    }

    @Operation(summary = "Suivi journalier : cours du jour, appels faits, absents, enseignants présents")
    @GetMapping("/attendance/day")
    @PreAuthorize("hasRole('ADMIN')")
    public List<DayOverviewRow> day(@RequestParam(required = false)
                                    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date) {
        return service.dayOverview(date != null ? date : LocalDate.now());
    }

    @Operation(summary = "Absences et retards sur une période (role=STUDENT ou TEACHER pour filtrer)")
    @GetMapping("/attendance/incidents")
    @PreAuthorize("hasRole('ADMIN')")
    public List<AttendanceEntryDto> incidents(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @RequestParam(required = false) Role role) {
        LocalDate end = to != null ? to : LocalDate.now();
        return service.incidents(from != null ? from : end.minusDays(30), end, role);
    }

    @Operation(summary = "Justifier une absence")
    @PatchMapping("/attendance/{id}/excuse")
    @PreAuthorize("hasRole('ADMIN')")
    public AttendanceEntryDto excuse(@PathVariable Long id, @RequestBody(required = false) Map<String, String> body) {
        return service.excuse(id, body != null ? body.get("comment") : null);
    }

    @Operation(summary = "Bilan d'assiduité d'un élève")
    @GetMapping("/students/{studentId}/attendance")
    public StudentAttendanceDto studentAttendance(@PathVariable Long studentId) {
        return service.studentAttendance(currentUser.get(), studentId);
    }
}
