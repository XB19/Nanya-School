package com.nanya.school.finance;

import com.nanya.school.catalog.Level;
import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

import java.util.ArrayList;
import java.util.List;

/** Barème des frais de scolarité d'un niveau pour une année, découpé en tranches. */
@Entity
@Table(name = "fee_schedules", uniqueConstraints = @UniqueConstraint(columnNames = {"school_id", "level_id", "academic_year"}))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeeSchedule extends TenantEntity {

    @Column(nullable = false)
    private String label;

    @ManyToOne(optional = false)
    @JoinColumn(name = "level_id")
    private Level level;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    @Column(name = "total_amount", nullable = false)
    private long totalAmount;

    /** Référence de la décision de la direction fixant les frais. */
    private String decisionReference;

    @OneToMany(mappedBy = "schedule", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("position ASC")
    @Builder.Default
    private List<FeeInstallment> installments = new ArrayList<>();
}
