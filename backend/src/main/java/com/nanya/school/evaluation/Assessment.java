package com.nanya.school.evaluation;

import com.nanya.school.catalog.Course;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.common.Term;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Évaluation / test rattaché à un cours. */
@Entity
@Table(name = "assessments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Assessment extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "course_id")
    private Course course;

    @ManyToOne
    @JoinColumn(name = "author_id")
    private User author;

    @Column(nullable = false)
    private String title;

    @Column(length = 2000)
    private String instructions;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private AssessmentType type;

    private Integer durationMinutes;

    /** Nombre maximal de tentatives (null = illimité). */
    private Integer maxAttempts;

    private Instant availableFrom;

    private Instant dueAt;

    /** Si vrai, la note (sur 20) est reportée dans le carnet de notes. */
    @Builder.Default
    private boolean countsInGrades = false;

    @Builder.Default
    private double coefficient = 1.0;

    @Enumerated(EnumType.STRING)
    private Term term;

    private String academicYear;

    @Builder.Default
    private boolean published = false;

    @OneToMany(mappedBy = "assessment", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @Builder.Default
    private List<Question> questions = new ArrayList<>();

    public double getMaxScore() {
        return questions.stream().mapToDouble(Question::getPoints).sum();
    }
}
