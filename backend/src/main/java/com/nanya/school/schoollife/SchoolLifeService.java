package com.nanya.school.schoollife;

import com.nanya.school.catalog.LevelRepository;
import com.nanya.school.catalog.SubjectRepository;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.schoollife.dto.*;
import com.nanya.school.user.Role;
import com.nanya.school.user.StudentAccessService;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

/** Vie scolaire : classes, emploi du temps, appel et suivi des présences (élèves et enseignants). */
@Service
@RequiredArgsConstructor
@Transactional
public class SchoolLifeService {

    private static final Comparator<ScheduleSlot> BY_TIME = Comparator
            .comparing(ScheduleSlot::getDayOfWeek).thenComparing(ScheduleSlot::getStartTime);
    private static final DateTimeFormatter DAY_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final SchoolClassRepository classRepository;
    private final ScheduleSlotRepository slotRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final LevelRepository levelRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final StudentAccessService accessService;
    private final NotificationService notificationService;

    // ---------------------------------------------------------------- Classes

    @Transactional(readOnly = true)
    public List<SchoolClassDto> classes(String academicYear) {
        return classRepository.findByAcademicYearOrderByLevel_PositionAscNameAsc(AcademicYear.orCurrent(academicYear))
                .stream().map(this::toDto).toList();
    }

    @Transactional(readOnly = true)
    public SchoolClassDto classDetail(Long id) {
        return toDto(getClass(id));
    }

    public SchoolClassDto createClass(SchoolClassRequest req) {
        String year = AcademicYear.orCurrent(req.academicYear());
        if (classRepository.existsByNameIgnoreCaseAndAcademicYear(req.name().trim(), year)) {
            throw new BadRequestException("La classe « " + req.name() + " » existe déjà pour " + year);
        }
        SchoolClass c = new SchoolClass();
        c.setAcademicYear(year);
        apply(c, req);
        return toDto(classRepository.save(c));
    }

    public SchoolClassDto updateClass(Long id, SchoolClassRequest req) {
        SchoolClass c = getClass(id);
        apply(c, req);
        return toDto(c);
    }

    public void deleteClass(Long id) {
        SchoolClass c = getClass(id);
        if (userRepository.countBySchoolClassId(id) > 0) {
            throw new BadRequestException("Retirez d'abord les élèves de la classe avant de la supprimer");
        }
        slotRepository.findBySchoolClassId(id).forEach(s -> {
            attendanceRepository.deleteBySlotId(s.getId());
            slotRepository.delete(s);
        });
        classRepository.delete(c);
    }

    @Transactional(readOnly = true)
    public List<User> students(Long classId) {
        getClass(classId);
        return userRepository.findBySchoolClassIdOrderByLastNameAscFirstNameAsc(classId);
    }

    /** Affecte un élève à une classe (son niveau suit celui de la classe). */
    public User assignStudent(Long classId, Long studentId) {
        SchoolClass c = getClass(classId);
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Élève", studentId));
        if (student.getRole() != Role.STUDENT) throw new BadRequestException("Seul un élève peut être affecté à une classe");
        if (c.getCapacity() != null && userRepository.countBySchoolClassId(classId) >= c.getCapacity()
                && (student.getSchoolClass() == null || !student.getSchoolClass().getId().equals(classId))) {
            throw new BadRequestException("La classe " + c.getName() + " est complète (" + c.getCapacity() + " places)");
        }
        student.setSchoolClass(c);
        student.setLevel(c.getLevel());
        return student;
    }

    public void removeStudent(Long classId, Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Élève", studentId));
        if (student.getSchoolClass() != null && student.getSchoolClass().getId().equals(classId)) {
            student.setSchoolClass(null);
        }
    }

    // ---------------------------------------------------------- Emploi du temps

    @Transactional(readOnly = true)
    public List<ScheduleSlotDto> classTimetable(Long classId) {
        getClass(classId);
        return sorted(slotRepository.findBySchoolClassId(classId));
    }

    @Transactional(readOnly = true)
    public List<ScheduleSlotDto> teacherTimetable(Long teacherId) {
        return sorted(slotRepository.findByTeacherId(teacherId).stream()
                .filter(s -> s.getSchoolClass().getAcademicYear().equals(AcademicYear.current())).toList());
    }

    /** Emploi du temps d'un élève (élève lui-même, ses parents ou le personnel). */
    @Transactional(readOnly = true)
    public List<ScheduleSlotDto> studentTimetable(User viewer, Long studentId) {
        User student = accessService.checkCanView(viewer, studentId);
        if (student.getSchoolClass() == null) return List.of();
        return sorted(slotRepository.findBySchoolClassId(student.getSchoolClass().getId()));
    }

    /** Emploi du temps de l'utilisateur connecté (élève : sa classe ; enseignant : ses cours). */
    @Transactional(readOnly = true)
    public List<ScheduleSlotDto> myTimetable(User me) {
        return switch (me.getRole()) {
            case STUDENT -> studentTimetable(me, me.getId());
            case TEACHER, ADMIN -> teacherTimetable(me.getId());
            default -> List.of();
        };
    }

    public ScheduleSlotDto createSlot(ScheduleSlotRequest req) {
        ScheduleSlot s = new ScheduleSlot();
        applySlot(s, req);
        return ScheduleSlotDto.from(slotRepository.save(s));
    }

    public ScheduleSlotDto updateSlot(Long id, ScheduleSlotRequest req) {
        ScheduleSlot s = getSlot(id);
        applySlot(s, req);
        return ScheduleSlotDto.from(s);
    }

    public void deleteSlot(Long id) {
        ScheduleSlot s = getSlot(id);
        attendanceRepository.deleteBySlotId(id);
        slotRepository.delete(s);
    }

    // -------------------------------------------------------------- Présences

    /** Feuille d'appel d'un créneau à une date (enseignant du créneau ou administrateur). */
    @Transactional(readOnly = true)
    public AttendanceSheetDto sheet(User viewer, Long slotId, LocalDate date) {
        ScheduleSlot slot = getSlot(slotId);
        checkCanTakeRoll(viewer, slot);
        checkDate(slot, date);
        List<AttendanceRecord> records = attendanceRepository.findBySlotIdAndDate(slotId, date);
        Map<Long, AttendanceRecord> byPerson = records.stream()
                .collect(Collectors.toMap(r -> r.getPerson().getId(), Function.identity()));
        List<User> students = userRepository.findBySchoolClassIdOrderByLastNameAscFirstNameAsc(slot.getSchoolClass().getId());
        List<AttendanceSheetDto.Entry> entries = students.stream().map(st -> {
            AttendanceRecord r = byPerson.get(st.getId());
            return new AttendanceSheetDto.Entry(st.getId(), st.getFirstName(), st.getLastName(),
                    r != null ? r.getStatus() : null, r != null ? r.getComment() : null);
        }).toList();
        boolean taken = students.stream().anyMatch(st -> byPerson.containsKey(st.getId()));
        AttendanceRecord teacherRecord = slot.getTeacher() != null ? byPerson.get(slot.getTeacher().getId()) : null;
        return new AttendanceSheetDto(ScheduleSlotDto.from(slot), date, taken,
                teacherRecord != null ? teacherRecord.getStatus() : null, entries);
    }

    /**
     * Enregistre l'appel. L'enseignant du créneau qui fait l'appel est noté présent.
     * L'élève et ses parents sont notifiés d'une nouvelle absence ou d'un retard.
     */
    public AttendanceSheetDto saveSheet(User recorder, AttendanceSheetRequest req) {
        ScheduleSlot slot = getSlot(req.slotId());
        checkCanTakeRoll(recorder, slot);
        checkDate(slot, req.date());
        Long classId = slot.getSchoolClass().getId();
        Map<Long, AttendanceRecord> existing = attendanceRepository.findBySlotIdAndDate(slot.getId(), req.date())
                .stream().collect(Collectors.toMap(r -> r.getPerson().getId(), Function.identity()));

        for (AttendanceSheetRequest.Entry e : req.entries()) {
            User student = userRepository.findById(e.studentId())
                    .orElseThrow(() -> new ResourceNotFoundException("Élève", e.studentId()));
            if (student.getSchoolClass() == null || !student.getSchoolClass().getId().equals(classId)) {
                throw new BadRequestException(student.getFullName() + " n'est pas dans la classe " + slot.getSchoolClass().getName());
            }
            AttendanceRecord r = existing.get(student.getId());
            AttendanceStatus previous = r != null ? r.getStatus() : null;
            if (r == null) {
                r = AttendanceRecord.builder().slot(slot).date(req.date()).person(student).build();
            }
            r.setStatus(e.status());
            r.setComment(e.comment());
            r.setRecordedBy(recorder);
            attendanceRepository.save(r);
            if (e.status() != previous && (e.status() == AttendanceStatus.ABSENT || e.status() == AttendanceStatus.RETARD)) {
                notifyIncident(student, slot, req.date(), e.status());
            }
        }
        if (slot.getTeacher() != null && slot.getTeacher().getId().equals(recorder.getId())) {
            upsertTeacher(slot, req.date(), AttendanceStatus.PRESENT, null, recorder);
        }
        return sheet(recorder, slot.getId(), req.date());
    }

    /** Pointage de l'enseignant d'un créneau par l'administration (présent, absent, retard…). */
    public AttendanceSheetDto setTeacherAttendance(User recorder, TeacherAttendanceRequest req) {
        ScheduleSlot slot = getSlot(req.slotId());
        if (slot.getTeacher() == null) throw new BadRequestException("Aucun enseignant n'est affecté à ce créneau");
        checkDate(slot, req.date());
        upsertTeacher(slot, req.date(), req.status(), req.comment(), recorder);
        return sheet(recorder, slot.getId(), req.date());
    }

    /** Suivi journalier : tous les cours du jour, appel fait ou non, absents, présence de l'enseignant. */
    @Transactional(readOnly = true)
    public List<DayOverviewRow> dayOverview(LocalDate date) {
        List<ScheduleSlot> slots = slotRepository
                .findByDayOfWeekAndSchoolClass_AcademicYear(date.getDayOfWeek(), AcademicYear.current())
                .stream().sorted(Comparator.comparing(ScheduleSlot::getStartTime)
                        .thenComparing(s -> s.getSchoolClass().getName())).toList();
        if (slots.isEmpty()) return List.of();
        Map<Long, List<AttendanceRecord>> bySlot = attendanceRepository
                .findByDateAndSlotIdIn(date, slots.stream().map(ScheduleSlot::getId).toList())
                .stream().collect(Collectors.groupingBy(r -> r.getSlot().getId()));
        Map<Long, Long> classSizes = new HashMap<>();
        return slots.stream().map(s -> {
            List<AttendanceRecord> recs = bySlot.getOrDefault(s.getId(), List.of());
            Long teacherId = s.getTeacher() != null ? s.getTeacher().getId() : null;
            List<AttendanceRecord> studentRecs = recs.stream()
                    .filter(r -> r.getPerson().getRole() == Role.STUDENT).toList();
            AttendanceStatus teacherStatus = recs.stream()
                    .filter(r -> r.getPerson().getId().equals(teacherId)).map(AttendanceRecord::getStatus)
                    .findFirst().orElse(null);
            long size = classSizes.computeIfAbsent(s.getSchoolClass().getId(), userRepository::countBySchoolClassId);
            return new DayOverviewRow(ScheduleSlotDto.from(s), !studentRecs.isEmpty(), size,
                    count(studentRecs, AttendanceStatus.ABSENT) + count(studentRecs, AttendanceStatus.EXCUSE),
                    count(studentRecs, AttendanceStatus.RETARD), teacherStatus);
        }).toList();
    }

    /** Bilan d'assiduité d'un élève. */
    @Transactional(readOnly = true)
    public StudentAttendanceDto studentAttendance(User viewer, Long studentId) {
        User student = accessService.checkCanView(viewer, studentId);
        List<AttendanceRecord> records = attendanceRepository.findByPersonIdOrderByDateDesc(studentId);
        long absences = count(records, AttendanceStatus.ABSENT);
        long excused = count(records, AttendanceStatus.EXCUSE);
        long lates = count(records, AttendanceStatus.RETARD);
        double rate = records.isEmpty() ? 100.0
                : Math.round(1000.0 * (records.size() - absences - excused) / records.size()) / 10.0;
        List<AttendanceEntryDto> incidents = records.stream()
                .filter(r -> r.getStatus() != AttendanceStatus.PRESENT)
                .sorted(Comparator.comparing(AttendanceRecord::getDate).reversed()
                        .thenComparing(r -> r.getSlot().getStartTime()))
                .map(AttendanceEntryDto::from).toList();
        return new StudentAttendanceDto(student.getId(), student.getFullName(), records.size(), absences, excused,
                lates, rate, incidents);
    }

    /** Absences et retards (élèves et enseignants) sur une période, pour l'administration. */
    @Transactional(readOnly = true)
    public List<AttendanceEntryDto> incidents(LocalDate from, LocalDate to, Role role) {
        return attendanceRepository.findByDateBetweenAndStatusNot(from, to, AttendanceStatus.PRESENT).stream()
                .filter(r -> role == null || r.getPerson().getRole() == role)
                .sorted(Comparator.comparing(AttendanceRecord::getDate).reversed()
                        .thenComparing(r -> r.getSlot().getStartTime()))
                .map(AttendanceEntryDto::from).toList();
    }

    /** Justifier une absence (passe en EXCUSE). */
    public AttendanceEntryDto excuse(Long recordId, String comment) {
        AttendanceRecord r = attendanceRepository.findById(recordId)
                .orElseThrow(() -> new ResourceNotFoundException("Présence", recordId));
        if (r.getStatus() != AttendanceStatus.ABSENT) throw new BadRequestException("Seule une absence peut être justifiée");
        r.setStatus(AttendanceStatus.EXCUSE);
        if (comment != null && !comment.isBlank()) r.setComment(comment);
        return AttendanceEntryDto.from(r);
    }

    // ---------------------------------------------------------------- Interne

    private void upsertTeacher(ScheduleSlot slot, LocalDate date, AttendanceStatus status, String comment, User by) {
        User teacher = slot.getTeacher();
        AttendanceRecord r = attendanceRepository.findBySlotIdAndDate(slot.getId(), date).stream()
                .filter(x -> x.getPerson().getId().equals(teacher.getId())).findFirst()
                .orElseGet(() -> AttendanceRecord.builder().slot(slot).date(date).person(teacher).build());
        r.setStatus(status);
        r.setComment(comment);
        r.setRecordedBy(by);
        attendanceRepository.save(r);
    }

    private void notifyIncident(User student, ScheduleSlot slot, LocalDate date, AttendanceStatus status) {
        String what = status == AttendanceStatus.ABSENT ? "Absence" : "Retard";
        String msg = what + " en " + slot.getSubject().getName() + " le " + date.format(DAY_FMT) + " ("
                + slot.getStartTime() + " - " + slot.getEndTime() + ").";
        notificationService.notifyStudentAndParents(student, NotificationType.ABSENCE,
                status == AttendanceStatus.ABSENT ? "Absence signalée" : "Retard signalé", msg,
                "/school-life");
    }

    private void checkCanTakeRoll(User user, ScheduleSlot slot) {
        if (user.getRole() == Role.ADMIN) return;
        if (user.getRole() == Role.TEACHER && slot.getTeacher() != null
                && slot.getTeacher().getId().equals(user.getId())) return;
        throw new ForbiddenException("Seul l'enseignant du cours ou l'administration peut faire l'appel");
    }

    private void checkDate(ScheduleSlot slot, LocalDate date) {
        if (date.getDayOfWeek() != slot.getDayOfWeek()) {
            throw new BadRequestException("Ce cours n'a pas lieu ce jour-là");
        }
        if (date.isAfter(LocalDate.now())) {
            throw new BadRequestException("Impossible de faire l'appel pour une date future");
        }
    }

    private void apply(SchoolClass c, SchoolClassRequest req) {
        c.setName(req.name().trim());
        c.setLevel(levelRepository.findById(req.levelId())
                .orElseThrow(() -> new ResourceNotFoundException("Niveau", req.levelId())));
        c.setRoom(req.room());
        c.setCapacity(req.capacity());
        c.setMainTeacher(req.mainTeacherId() == null ? null : staff(req.mainTeacherId()));
    }

    private void applySlot(ScheduleSlot s, ScheduleSlotRequest req) {
        if (!req.startTime().isBefore(req.endTime())) {
            throw new BadRequestException("L'heure de fin doit être après l'heure de début");
        }
        SchoolClass c = getClass(req.schoolClassId());
        User teacher = req.teacherId() == null ? null : staff(req.teacherId());
        for (ScheduleSlot other : slotRepository.findBySchoolClassId(c.getId())) {
            if (!other.getId().equals(s.getId()) && other.overlaps(req.dayOfWeek(), req.startTime(), req.endTime())) {
                throw new BadRequestException("Conflit : la classe " + c.getName() + " a déjà "
                        + other.getSubject().getName() + " de " + other.getStartTime() + " à " + other.getEndTime());
            }
        }
        if (teacher != null) {
            for (ScheduleSlot other : slotRepository.findByTeacherId(teacher.getId())) {
                if (!other.getId().equals(s.getId())
                        && other.getSchoolClass().getAcademicYear().equals(c.getAcademicYear())
                        && other.overlaps(req.dayOfWeek(), req.startTime(), req.endTime())) {
                    throw new BadRequestException("Conflit : " + teacher.getFullName() + " enseigne déjà en "
                            + other.getSchoolClass().getName() + " de " + other.getStartTime() + " à " + other.getEndTime());
                }
            }
        }
        s.setSchoolClass(c);
        s.setSubject(subjectRepository.findById(req.subjectId())
                .orElseThrow(() -> new ResourceNotFoundException("Matière", req.subjectId())));
        s.setTeacher(teacher);
        s.setDayOfWeek(req.dayOfWeek());
        s.setStartTime(req.startTime());
        s.setEndTime(req.endTime());
        s.setRoom(req.room() == null || req.room().isBlank() ? null : req.room());
    }

    private User staff(Long id) {
        User u = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Enseignant", id));
        if (u.getRole() != Role.TEACHER && u.getRole() != Role.ADMIN) {
            throw new BadRequestException(u.getFullName() + " n'est pas enseignant");
        }
        return u;
    }

    private SchoolClass getClass(Long id) {
        return classRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Classe", id));
    }

    private ScheduleSlot getSlot(Long id) {
        return slotRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Créneau", id));
    }

    private SchoolClassDto toDto(SchoolClass c) {
        return SchoolClassDto.from(c, userRepository.countBySchoolClassId(c.getId()),
                slotRepository.countBySchoolClassId(c.getId()));
    }

    private static List<ScheduleSlotDto> sorted(List<ScheduleSlot> slots) {
        return slots.stream().sorted(BY_TIME).map(ScheduleSlotDto::from).toList();
    }

    private static long count(List<AttendanceRecord> records, AttendanceStatus status) {
        return records.stream().filter(r -> r.getStatus() == status).count();
    }
}
