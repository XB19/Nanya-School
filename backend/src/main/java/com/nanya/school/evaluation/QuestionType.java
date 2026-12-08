package com.nanya.school.evaluation;

public enum QuestionType {
    /** Une seule bonne réponse. */
    SINGLE_CHOICE,
    /** Plusieurs bonnes réponses (toutes requises). */
    MULTIPLE_CHOICE,
    TRUE_FALSE,
    /** Réponse courte comparée à expectedAnswer (insensible à la casse). */
    SHORT_ANSWER,
    /** Réponse libre corrigée par l'enseignant. */
    OPEN
}
