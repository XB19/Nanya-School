package com.nanya.school.finance;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDate;

/** Ligne de relevé bancaire importée, rapprochée avec un paiement déclaré. */
@Entity
@Table(name = "bank_statement_lines")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class BankStatementLine extends TenantEntity {

    @Column(nullable = false)
    private String batch;

    @Column(name = "operation_date", nullable = false)
    private LocalDate operationDate;

    @Column(name = "bank_ref")
    private String reference;

    @Column(name = "ref_key")
    private String referenceKey;

    @Column(nullable = false)
    private long amount;

    private String label;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private BankLineStatus status = BankLineStatus.NON_RAPPROCHE;

    /** Explication quand le rapprochement automatique a échoué (écart de montant…). */
    private String issue;

    @OneToOne
    @JoinColumn(name = "payment_id", unique = true)
    private Payment payment;

    @ManyToOne
    @JoinColumn(name = "imported_by_id")
    private User importedBy;
}
