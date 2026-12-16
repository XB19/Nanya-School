package com.nanya.school.catalog;

import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

/** Exercice d'entraînement rattaché à une leçon (non noté). */
@Entity
@Table(name = "exercises")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Exercise extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "lesson_id")
    private Lesson lesson;

    @Column(nullable = false)
    private String title;

    @Lob
    @Column(columnDefinition = "TEXT", nullable = false)
    private String statement;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String hint;

    @Lob
    @Column(columnDefinition = "TEXT")
    private String solution;

    @Enumerated(EnumType.STRING)
    @Builder.Default
    private Difficulty difficulty = Difficulty.MOYEN;
}
