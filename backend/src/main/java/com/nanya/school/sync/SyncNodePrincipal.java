package com.nanya.school.sync;

/** Serveur local authentifié auprès de la plateforme (par son numéro et sa clé). */
public record SyncNodePrincipal(int nodeNumber, long schoolId) {
}
