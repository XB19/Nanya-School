package com.nanya.school.schoollife;

import com.nanya.school.catalog.Subject;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.DayOfWeek;
import java.time.LocalTime;

/** Créneau hebdomadaire de l'emploi du temps : une classe, une matière, un enseignant, un horaire. */
@Entity
@Table(name = "schedule_slots")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ScheduleSlot extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "school_class_id")
    private SchoolClass schoolClass;

    @ManyToOne(optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    @ManyToOne
    @JoinColumn(name = "teacher_id")
    private User teacher;

    @Enumerated(EnumType.STRING)
    @Column(name = "slot_day", nullable = false)
    private DayOfWeek dayOfWeek;

    @Column(name = "starts_at", nullable = false)
    private LocalTime startTime;

    @Column(name = "ends_at", nullable = false)
    private LocalTime endTime;

    private String room;

    public boolean overlaps(DayOfWeek day, LocalTime start, LocalTime end) {
        return dayOfWeek == day && startTime.isBefore(end) && start.isBefore(endTime);
    }
}
