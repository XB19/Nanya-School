package com.nanya.school.grading;

import com.nanya.school.catalog.Subject;
import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

/** Ligne du bulletin : moyenne d'une matière. */
@Entity
@Table(name = "report_card_entries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ReportCardEntry extends TenantEntity {

    @ManyToOne(optional = false, fetch = FetchType.LAZY)
    @JoinColumn(name = "report_card_id")
    private ReportCard reportCard;

    @ManyToOne(optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;

    private double average;

    private double coefficient;

    private int gradeCount;

    private Double minAverageInLevel;

    private Double maxAverageInLevel;

    @Column(length = 1000)
    private String appreciation;
}
