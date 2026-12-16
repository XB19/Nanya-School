package com.nanya.school.evaluation;

import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.HashSet;
import java.util.Set;

@Entity
@Table(name = "answers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Answer extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "submission_id")
    private Submission submission;

    @ManyToOne(optional = false)
    @JoinColumn(name = "question_id")
    private Question question;

    @ElementCollection
    @CollectionTable(name = "answer_choices", joinColumns = @JoinColumn(name = "answer_id"))
    @Column(name = "choice_id")
    @Builder.Default
    private Set<Long> selectedChoiceIds = new HashSet<>();

    @Column(length = 4000)
    private String textAnswer;

    /** null tant que la question ouverte n'est pas corrigée. */
    private Double pointsAwarded;

    private Boolean correct;

    @Column(length = 1000)
    private String comment;
}
