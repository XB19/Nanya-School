package com.nanya.school.tutor.ai;

/**
 * Contexte transmis à l'IA pour adapter ses réponses.
 * Les champs peuvent être null. La solution de l'exercice n'est volontairement pas incluse.
 */
public record TutorContext(
        String studentFirstName,
        String levelName,
        String cycle,
        String subjectName,
        String lessonTitle,
        String lessonContent,
        String exerciseStatement,
        String exerciseHint,
        String systemPrompt) {
}
