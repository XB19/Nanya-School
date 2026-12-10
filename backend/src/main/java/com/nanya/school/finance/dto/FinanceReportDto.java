package com.nanya.school.finance.dto;

import com.nanya.school.finance.PaymentMethod;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** Rapport financier d'une période + indicateurs de l'année scolaire. */
public record FinanceReportDto(LocalDate from, LocalDate to, String academicYear, String currency,
                               long collected, long paymentCount, Map<PaymentMethod, Long> byMethod,
                               List<Amount> byLevel, List<Amount> daily, long pendingCount, long pendingAmount,
                               long rejectedCount, long yearExpected, long yearCollected, double recoveryRate,
                               long arrearsTotal, long studentsInArrears, long unmatchedBankLines) {
    public record Amount(String label, long amount, long count) {
    }
}
