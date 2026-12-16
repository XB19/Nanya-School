package com.nanya.school.tenant;

import com.nanya.school.user.User;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.function.Supplier;

/**
 * École courante (« tenant »). Toutes les données métier portent une colonne {@code school_id} et Hibernate
 * ajoute automatiquement {@code where school_id = <école courante>} à chaque requête : un utilisateur ne voit
 * et ne modifie que les données de son école.
 * <p>
 * L'école courante est celle de l'utilisateur connecté. Pour les traitements sans utilisateur (inscription
 * publique, tâches planifiées, données de démo), on la fixe explicitement avec {@link #callAs}. L'école d'une
 * session Hibernate est figée à son ouverture : {@code callAs} doit donc être appelé <b>hors transaction</b>,
 * avant d'appeler le service transactionnel.
 */
public final class TenantContext {

    /** Plateforme NANYA : voit toutes les écoles (super-administrateur, connexion, tâches planifiées). */
    public static final long ROOT = 0L;
    /** Aucune école : aucune donnée métier visible (requête anonyme). */
    public static final long NONE = -1L;

    private static final ThreadLocal<Long> OVERRIDE = new ThreadLocal<>();

    private TenantContext() {
    }

    /** École courante : celle fixée par {@link #callAs}, sinon celle de l'utilisateur connecté, sinon aucune. */
    public static long current() {
        Long forced = OVERRIDE.get();
        if (forced != null) return forced;
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof User user && user.getSchoolId() != null) {
            return user.getSchoolId();
        }
        return NONE;
    }

    public static <T> T callAs(long schoolId, Supplier<T> action) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("TenantContext.callAs doit être appelé hors transaction");
        }
        Long previous = OVERRIDE.get();
        OVERRIDE.set(schoolId);
        try {
            return action.get();
        } finally {
            if (previous == null) OVERRIDE.remove();
            else OVERRIDE.set(previous);
        }
    }

    public static void runAs(long schoolId, Runnable action) {
        callAs(schoolId, () -> {
            action.run();
            return null;
        });
    }

    public static <T> T callAsRoot(Supplier<T> action) {
        return callAs(ROOT, action);
    }

    /** Tests uniquement : fixe l'école du fil d'exécution (à libérer avec {@link #clear()}). */
    public static void set(long schoolId) {
        OVERRIDE.set(schoolId);
    }

    public static void clear() {
        OVERRIDE.remove();
    }
}
