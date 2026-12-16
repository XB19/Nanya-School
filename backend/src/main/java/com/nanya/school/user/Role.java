package com.nanya.school.user;

public enum Role {
    ADMIN,
    TEACHER,
    STUDENT,
    PARENT,
    /** Service financier : comptable, caissier. */
    ACCOUNTANT,
    /** Équipe NANYA : crée et gère les écoles de la plateforme (n'appartient à aucune école). */
    SUPER_ADMIN
}
