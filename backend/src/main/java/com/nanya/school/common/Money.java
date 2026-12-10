package com.nanya.school.common;

import java.text.NumberFormat;
import java.util.Locale;

/** Formatage des montants (entiers, sans centimes) : 150000 -> "150 000". */
public final class Money {

    private Money() {
    }

    public static String fmt(long amount, String currency) {
        String n = NumberFormat.getIntegerInstance(Locale.FRANCE).format(amount)
                .replace('\u202f', ' ').replace('\u00a0', ' ');
        return currency == null || currency.isBlank() ? n : n + " " + currency;
    }
}
