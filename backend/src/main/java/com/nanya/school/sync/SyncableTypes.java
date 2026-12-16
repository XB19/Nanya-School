package com.nanya.school.sync;

import com.nanya.school.catalog.Level;
import com.nanya.school.catalog.Subject;
import com.nanya.school.common.BaseEntity;
import com.nanya.school.common.TenantEntity;
import com.nanya.school.school.School;
import jakarta.persistence.Entity;

/**
 * Données synchronisées : toutes les entités métier ({@link BaseEntity}). Les tables techniques de la
 * synchronisation (journal, état, serveurs) n'en font pas partie.
 */
public final class SyncableTypes {

    public enum Scope {
        /** Commun à toutes les écoles (niveaux, matières) : la plateforme seule les modifie. */
        GLOBAL,
        /** La fiche de l'école elle-même : la plateforme seule la modifie. */
        SCHOOL,
        /** Données de l'école (comptes, classes, notes, paiements…) : modifiables des deux côtés. */
        TENANT
    }

    private SyncableTypes() {
    }

    /** Classe réelle (et non un proxy Hibernate). */
    public static Class<?> entityClass(Class<?> cls) {
        Class<?> c = cls;
        while (c != null && !c.isAnnotationPresent(Entity.class)) c = c.getSuperclass();
        return c;
    }

    public static boolean isSyncable(Class<?> cls) {
        Class<?> c = entityClass(cls);
        return c != null && BaseEntity.class.isAssignableFrom(c);
    }

    public static String nameOf(Class<?> cls) {
        return entityClass(cls).getSimpleName();
    }

    public static Scope scopeOf(Class<?> cls) {
        Class<?> c = entityClass(cls);
        if (c == Level.class || c == Subject.class) return Scope.GLOBAL;
        if (c == School.class) return Scope.SCHOOL;
        if (TenantEntity.class.isAssignableFrom(c)) return Scope.TENANT;
        throw new IllegalArgumentException("Donnée non synchronisée : " + c.getName());
    }
}
