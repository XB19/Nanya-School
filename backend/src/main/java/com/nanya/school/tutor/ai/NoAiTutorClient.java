package com.nanya.school.tutor.ai;

import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Implémentation par défaut : aucune IA branchée.
 * Pour brancher une IA, déclarer une autre implémentation de {@link AiTutorClient}
 * annotée {@code @Component} et {@code @Primary} : elle sera utilisée à la place de celle-ci.
 */
@Component
public class NoAiTutorClient implements AiTutorClient {

    @Override
    public String reply(TutorContext context, List<ChatMessage> history) {
        return "Le tuteur intelligent n'est pas encore activé sur cette plateforme. "
                + "Ta question a bien été enregistrée ; en attendant, n'hésite pas à la poser à ton enseignant.";
    }

    @Override
    public boolean isAvailable() {
        return false;
    }
}
