package com.nanya.school.tutor.ai;

import java.util.List;

/**
 * Point d'extension du tuteur intelligent.
 * <p>
 * Pour brancher un fournisseur d'IA, créer une classe annotée {@code @Component} et {@code @Primary}
 * qui implémente cette interface : elle remplacera {@link NoAiTutorClient}.
 */
public interface AiTutorClient {

    /**
     * @param context  contexte pédagogique (élève, niveau, matière, leçon, exercice)
     * @param history  messages précédents de la conversation, du plus ancien au plus récent,
     *                 le dernier étant la question de l'élève
     * @return réponse du tuteur
     */
    String reply(TutorContext context, List<ChatMessage> history);

    /** Indique si un vrai fournisseur d'IA est branché. */
    default boolean isAvailable() {
        return true;
    }

    record ChatMessage(Role role, String content) {
        public enum Role { USER, ASSISTANT }
    }
}
