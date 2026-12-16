package com.nanya.school.schoollife;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/** Présence d'une personne (élève ou enseignant) à un créneau, à une date donnée. */
@Entity
@Table(name = "attendance_records",
        uniqueConstraints = @UniqueConstraint(columnNames = {"slot_id", "attendance_date", "person_id"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AttendanceRecord extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "slot_id")
    private ScheduleSlot slot;

    @Column(name = "attendance_date", nullable = false)
    private LocalDate date;

    @ManyToOne(optional = false)
    @JoinColumn(name = "person_id")
    private User person;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AttendanceStatus status;

    private String comment;

    @ManyToOne
    @JoinColumn(name = "recorded_by_id")
    private User recordedBy;
}
