package com.nanya.school.finance.dto;

import com.nanya.school.finance.*;

import java.time.Instant;
import java.time.LocalDate;

public record PaymentDto(Long id, Long studentId, String studentName, String levelName, String schoolClassName,
                         String academicYear, long amount, PaymentMethod method, String reference,
                         LocalDate paymentDate, String payerName, PaymentStatus status, PaymentSource source,
                         String declaredByName, String validatedByName, Instant validatedAt, String rejectionReason,
                         String receiptNumber, String note, Instant createdAt) {
    public static PaymentDto from(Payment p) {
        var s = p.getStudent();
        return new PaymentDto(p.getId(), s.getId(), s.getFullName(),
                s.getLevel() != null ? s.getLevel().getName() : null,
                s.getSchoolClass() != null ? s.getSchoolClass().getName() : null,
                p.getAcademicYear(), p.getAmount(), p.getMethod(), p.getReference(), p.getPaymentDate(),
                p.getPayerName(), p.getStatus(), p.getSource(),
                p.getDeclaredBy() != null ? p.getDeclaredBy().getFullName() : null,
                p.getValidatedBy() != null ? p.getValidatedBy().getFullName() : null,
                p.getValidatedAt(), p.getRejectionReason(), p.getReceiptNumber(), p.getNote(), p.getCreatedAt());
    }
}
