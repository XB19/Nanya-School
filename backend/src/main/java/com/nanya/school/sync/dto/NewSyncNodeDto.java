package com.nanya.school.sync.dto;

/** Serveur local créé : la clé n'est affichée qu'une fois, avec la configuration à reporter sur le serveur. */
public record NewSyncNodeDto(SyncNodeDto node, String key, String configuration) {
}
