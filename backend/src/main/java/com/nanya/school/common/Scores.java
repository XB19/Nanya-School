package com.nanya.school.common;

import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.util.Locale;

/** Formatage des notes à la française : 20 -> "20", 16.25 -> "16,25". */
public final class Scores {

    private Scores() {
    }

    public static String fmt(double value) {
        return new DecimalFormat("0.##", DecimalFormatSymbols.getInstance(Locale.FRANCE)).format(value);
    }
}
