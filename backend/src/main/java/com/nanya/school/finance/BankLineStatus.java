package com.nanya.school.finance;

public enum BankLineStatus {
    NON_RAPPROCHE,
    RAPPROCHE,
    /** Mouvement sans lien avec la scolarité (frais bancaires, autre recette…). */
    IGNORE
}
