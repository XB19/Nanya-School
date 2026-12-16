package com.nanya.school.sync;

/**
 * Indique au fil d'exécution courant qu'il applique des modifications reçues d'un autre serveur : les dates
 * de création / modification reçues sont conservées, et le journal note le serveur d'origine (pour ne pas
 * renvoyer la modification à celui qui l'a faite).
 */
public final class SyncContext {

    private static final ThreadLocal<Integer> APPLYING_FROM = new ThreadLocal<>();

    private SyncContext() {
    }

    public static boolean isApplying() {
        return APPLYING_FROM.get() != null;
    }

    /** Serveur d'origine des modifications en cours d'application, ou null. */
    public static Integer applyingFrom() {
        return APPLYING_FROM.get();
    }

    public static void runApplying(int originNode, Runnable action) {
        Integer previous = APPLYING_FROM.get();
        APPLYING_FROM.set(originNode);
        try {
            action.run();
        } finally {
            if (previous == null) APPLYING_FROM.remove();
            else APPLYING_FROM.set(previous);
        }
    }
}
