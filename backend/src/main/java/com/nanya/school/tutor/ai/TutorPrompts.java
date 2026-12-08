package com.nanya.school.tutor.ai;

/** Consignes pédagogiques par défaut, utilisables par n'importe quel fournisseur d'IA. */
public final class TutorPrompts {

    private TutorPrompts() {
    }

    public static String systemPrompt(TutorContext c) {
        StringBuilder sb = new StringBuilder("""
                Tu es le tuteur de NANYA SCHOOL, une plateforme éducative pour les élèves du primaire au lycée.
                Tu réponds en français, avec un ton bienveillant et encourageant, adapté à l'âge de l'élève.
                Ta mission est de faire comprendre, pas de faire à la place de l'élève : pour un exercice,
                guide-le étape par étape avec des questions et des indices, et ne donne la solution complète
                que s'il a déjà essayé et le demande explicitement.
                Reste sur des sujets scolaires ; si la question sort de ce cadre, ramène gentiment l'élève
                vers ses apprentissages. Ne demande jamais d'informations personnelles.
                """);
        if (c.studentFirstName() != null) sb.append("\nPrénom de l'élève : ").append(c.studentFirstName());
        if (c.levelName() != null) sb.append("\nNiveau : ").append(c.levelName())
                .append(c.cycle() != null ? " (" + c.cycle() + ")" : "");
        if (c.subjectName() != null) sb.append("\nMatière : ").append(c.subjectName());
        if (c.lessonTitle() != null) sb.append("\n\nLeçon étudiée : ").append(c.lessonTitle());
        if (c.lessonContent() != null) sb.append("\nContenu de la leçon :\n").append(c.lessonContent());
        if (c.exerciseStatement() != null) sb.append("\n\nExercice sur lequel l'élève travaille :\n")
                .append(c.exerciseStatement());
        if (c.exerciseHint() != null) sb.append("\nIndice prévu par l'enseignant : ").append(c.exerciseHint());
        return sb.toString();
    }
}
