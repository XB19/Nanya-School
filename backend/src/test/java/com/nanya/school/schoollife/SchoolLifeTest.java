package com.nanya.school.schoollife;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.schoollife.dto.AttendanceSheetRequest;
import com.nanya.school.schoollife.dto.ScheduleSlotRequest;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import com.nanya.school.school.SchoolRepository;
import com.nanya.school.tenant.TenantContext;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@Transactional
class SchoolLifeTest {

    @Autowired SchoolLifeService service;
    @Autowired ScheduleSlotRepository slots;
    @Autowired SchoolClassRepository classes;
    @Autowired UserRepository users;

    /** Les tests s'exécutent dans l'école de démonstration NANYA. */
    @BeforeAll
    static void enterSchool(@Autowired SchoolRepository schools) {
        TenantContext.set(schools.findByCodeIgnoreCase("nanya").orElseThrow().getId());
    }

    @AfterAll
    static void leaveSchool() {
        TenantContext.clear();
    }

    private User user(String email) {
        return users.findByEmailIgnoreCase(email).orElseThrow();
    }

    private ScheduleSlot mondayMath() {
        return slots.findAll().stream().filter(s -> s.getDayOfWeek() == DayOfWeek.MONDAY
                && s.getStartTime().equals(LocalTime.of(7, 30))).findFirst().orElseThrow();
    }

    @Test
    void teacherCannotBeInTwoClassesAtOnce() {
        ScheduleSlot math = mondayMath();
        Long sixB = classes.findAll().stream().filter(c -> c.getName().equals("6e B")).findFirst().orElseThrow().getId();
        assertThatThrownBy(() -> service.createSlot(new ScheduleSlotRequest(sixB, math.getSubject().getId(),
                math.getTeacher().getId(), DayOfWeek.MONDAY, LocalTime.of(8, 0), LocalTime.of(9, 0), null)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("Conflit");
    }

    @Test
    void onlyTheSlotTeacherTakesTheRoll() {
        ScheduleSlot math = mondayMath();
        LocalDate monday = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        assertThatThrownBy(() -> service.sheet(user("prof2@nanya.school"), math.getId(), monday))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void rollCallRecordsAbsenceAndTeacherPresence() {
        ScheduleSlot math = mondayMath();
        LocalDate monday = LocalDate.now().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        User kofi = user("eleve@nanya.school");
        var sheet = service.saveSheet(math.getTeacher(), new AttendanceSheetRequest(math.getId(), monday,
                List.of(new AttendanceSheetRequest.Entry(kofi.getId(), AttendanceStatus.ABSENT, null))));
        assertThat(sheet.taken()).isTrue();
        assertThat(sheet.teacherStatus()).isEqualTo(AttendanceStatus.PRESENT);
        assertThat(service.studentAttendance(kofi, kofi.getId()).absences()).isGreaterThanOrEqualTo(1);
    }
}
