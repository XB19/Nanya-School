package com.nanya.school.finance.dto;

import java.time.LocalDate;
import java.util.List;

/**
 * Situation financière d'un élève pour une année :
 * total dû, payé (validé), en attente de rapprochement, reste à payer, retard (tranches échues non couvertes).
 */
public record StudentAccountDto(Long studentId, String studentName, String levelName, String schoolClassName,
                                String academicYear, String currency, FeeScheduleDto schedule, long totalDue,
                                long paid, long pending, long balance, long dueToDate, long overdue,
                                AccountStatus status, List<InstallmentStatus> installments,
                                List<PaymentDto> payments) {

    public enum AccountStatus { SANS_BAREME, SOLDE, A_JOUR, EN_RETARD }

    public enum InstallmentState { PAYEE, PARTIELLE, EN_RETARD, A_VENIR }

    public record InstallmentStatus(int position, String label, long amount, LocalDate dueDate, long covered,
                                    InstallmentState state) {
    }
}
