package com.nanya.school.finance.dto;

import com.nanya.school.finance.PaymentMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PastOrPresent;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

/** Enregistrement (guichet) ou déclaration à distance (parent / élève) d'un paiement. */
public record PaymentRequest(@NotNull Long studentId, @Positive long amount, @NotNull PaymentMethod method,
                             String reference, @PastOrPresent LocalDate paymentDate, String payerName,
                             String note) {
}
