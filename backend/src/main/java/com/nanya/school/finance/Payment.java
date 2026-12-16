package com.nanya.school.finance;

import com.nanya.school.common.TenantEntity;
import com.nanya.school.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;
import java.time.LocalDate;

/** Versement de frais de scolarité (une tranche ou un montant partiel). */
@Entity
@Table(name = "payments", indexes = @Index(name = "idx_payment_ref_key", columnList = "ref_key"))
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Payment extends TenantEntity {

    @ManyToOne(optional = false)
    @JoinColumn(name = "student_id")
    private User student;

    @Column(name = "academic_year", nullable = false)
    private String academicYear;

    @Column(nullable = false)
    private long amount;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentMethod method;

    /** Numéro de bordereau, de virement ou de transaction mobile money. */
    @Column(name = "payment_ref")
    private String reference;

    /** Référence normalisée (majuscules, sans espaces ni tirets) pour le rapprochement et les doublons. */
    @Column(name = "ref_key")
    private String referenceKey;

    @Column(name = "payment_date", nullable = false)
    private LocalDate paymentDate;

    private String payerName;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private PaymentStatus status = PaymentStatus.EN_ATTENTE;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PaymentSource source;

    @ManyToOne
    @JoinColumn(name = "declared_by_id")
    private User declaredBy;

    @ManyToOne
    @JoinColumn(name = "validated_by_id")
    private User validatedBy;

    private Instant validatedAt;

    private String rejectionReason;

    @Column(unique = true)
    private String receiptNumber;

    private String note;
}
