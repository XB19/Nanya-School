package com.nanya.school.finance.dto;

import com.nanya.school.finance.FeeSchedule;

import java.time.LocalDate;
import java.util.List;

public record FeeScheduleDto(Long id, String label, Long levelId, String levelName, String academicYear,
                             long totalAmount, String decisionReference, List<Installment> installments) {
    public record Installment(Long id, int position, String label, long amount, LocalDate dueDate) {
    }

    public static FeeScheduleDto from(FeeSchedule s) {
        return new FeeScheduleDto(s.getId(), s.getLabel(), s.getLevel().getId(), s.getLevel().getName(),
                s.getAcademicYear(), s.getTotalAmount(), s.getDecisionReference(),
                s.getInstallments().stream().map(i -> new Installment(i.getId(), i.getPosition(), i.getLabel(),
                        i.getAmount(), i.getDueDate())).toList());
    }
}
