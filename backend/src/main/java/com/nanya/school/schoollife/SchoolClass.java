package com.nanya.school.schoollife;

import com.nanya.school.catalog.Level;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

/** Classe d'une année scolaire (ex. « 6e A »), rattachée à un niveau. */
@Entity
@Table(name = "school_classes", uniqueConstraints = @UniqueConstraint(columnNames = {"school_id", "name", "academic_year"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class SchoolClass extends TenantEntity {

    @Column(nullable = false)
    private String name;

    @ManyToOne(optional = false)
    @JoinColumn(name = "level_id")
    private Level level;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    /** Salle habituelle. */
    private String room;

    /** Professeur principal. */
    @ManyToOne
    @JoinColumn(name = "main_teacher_id")
    private User mainTeacher;

    private Integer capacity;
}
