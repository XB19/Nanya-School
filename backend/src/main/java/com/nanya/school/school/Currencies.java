package com.nanya.school.school;

import java.util.List;

/**
 * Monnaies proposées pour les frais de scolarité. Le code est affiché à côté des montants (« 300 000 FCFA ») ;
 * les montants sont enregistrés sans conversion : changer de monnaie ne convertit pas les sommes déjà saisies.
 */
public final class Currencies {

    public record Currency(String code, String label) {
    }

    public static final List<Currency> ALL = List.of(
            new Currency("FCFA", "Franc CFA (UEMOA et CEMAC)"),
            new Currency("GHS", "Cedi ghanéen"),
            new Currency("NGN", "Naira nigérian"),
            new Currency("GNF", "Franc guinéen"),
            new Currency("CDF", "Franc congolais"),
            new Currency("RWF", "Franc rwandais"),
            new Currency("BIF", "Franc burundais"),
            new Currency("MGA", "Ariary malgache"),
            new Currency("MAD", "Dirham marocain"),
            new Currency("TND", "Dinar tunisien"),
            new Currency("DZD", "Dinar algérien"),
            new Currency("EUR", "Euro"),
            new Currency("USD", "Dollar américain"));

    private Currencies() {
    }

    public static boolean isSupported(String code) {
        return code != null && ALL.stream().anyMatch(c -> c.code().equals(code.trim()));
    }
}
