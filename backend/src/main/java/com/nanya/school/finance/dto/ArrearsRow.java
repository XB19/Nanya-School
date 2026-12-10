package com.nanya.school.finance.dto;

import java.time.LocalDate;

/** Élève en retard de paiement. */
public record ArrearsRow(Long studentId, String studentName, String levelName, String schoolClassName,
                         long totalDue, long paid, long pending, long overdue, long balance,
                         LocalDate lastPaymentDate, String parentNames, String parentPhones) {
}
