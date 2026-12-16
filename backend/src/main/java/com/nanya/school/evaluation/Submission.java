package com.nanya.school.evaluation;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

/** Copie remise par un élève. */
@Entity
@Table(name = "submissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Submission extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "assessment_id")
    private Assessment assessment;

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    private int attemptNumber;

    private Instant submittedAt;

    private Instant gradedAt;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SubmissionStatus status;

    private double score;

    private double maxScore;

    @Column(length = 2000)
    private String teacherFeedback;

    @OneToMany(mappedBy = "submission", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<Answer> answers = new ArrayList<>();

    /** Note ramenée sur 20. */
    public double getScoreOn20() {
        return maxScore <= 0 ? 0 : Math.round(score / maxScore * 20 * 100.0) / 100.0;
    }
}
