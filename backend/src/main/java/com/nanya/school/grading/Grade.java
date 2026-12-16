package com.nanya.school.grading;

import com.nanya.school.catalog.Subject;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.common.Term;
import com.nanya.school.evaluation.Submission;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/** Note sur 20 inscrite au carnet de notes d'un élève. */
@Entity
@Table(name = "grades", indexes = @Index(columnList = "student_id, academicYear, term"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Grade extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    @ManyToOne(optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    @ManyToOne
    @JoinColumn(name = "teacher_id")
    private User teacher;

    /** Copie d'origine si la note vient d'une évaluation en ligne. */
    @OneToOne
    @JoinColumn(name = "submission_id", unique = true)
    private Submission submission;

    @Column(nullable = false)
    private String label;

    /** Valeur sur 20. */
    @Column(name = "grade_value", nullable = false)
    private double value;

    @Builder.Default
    private double coefficient = 1.0;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Term term;

    @Column(nullable = false)
    private String academicYear;

    private LocalDate date;

    @Column(length = 1000)
    private String comment;
}
