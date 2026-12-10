package com.nanya.school.finance.dto;

import com.nanya.school.finance.BankLineStatus;
import com.nanya.school.finance.BankStatementLine;

import java.time.LocalDate;

public record BankLineDto(Long id, String batch, LocalDate operationDate, String reference, long amount, String label,
                          BankLineStatus status, String issue, Long paymentId, String studentName,
                          String receiptNumber) {
    public static BankLineDto from(BankStatementLine l) {
        var p = l.getPayment();
        return new BankLineDto(l.getId(), l.getBatch(), l.getOperationDate(), l.getReference(), l.getAmount(),
                l.getLabel(), l.getStatus(), l.getIssue(), p != null ? p.getId() : null,
                p != null ? p.getStudent().getFullName() : null, p != null ? p.getReceiptNumber() : null);
    }
}
