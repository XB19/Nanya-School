package com.nanya.school.finance;

import com.nanya.school.common.TenantEntity;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/** Tranche d'un barème : montant et date limite. */
@Entity
@Table(name = "fee_installments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FeeInstallment extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "schedule_id")
    private FeeSchedule schedule;

    @Column(nullable = false)
    private int position;

    @Column(nullable = false)
    private String label;

    @Column(nullable = false)
    private long amount;

    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;
}
