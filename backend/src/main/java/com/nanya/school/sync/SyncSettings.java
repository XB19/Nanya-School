package com.nanya.school.sync;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.hibernate.autoconfigure.HibernatePropertiesCustomizer;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Rôle de ce serveur dans l'architecture hybride :
 * <ul>
 *   <li>{@code cloud} (défaut) : la plateforme en ligne, numéro 0. Elle reçoit et redistribue les
 *       modifications des serveurs locaux.</li>
 *   <li>{@code local} : le serveur installé dans un établissement. Il fonctionne sans Internet et se
 *       synchronise avec la plateforme dès que la connexion le permet.</li>
 * </ul>
 */
@Component
public class SyncSettings implements HibernatePropertiesCustomizer {

    public enum Mode { CLOUD, LOCAL }

    private final Mode mode;
    private final int nodeId;
    private final String cloudUrl;
    private final String nodeKey;

    public SyncSettings(@Value("${nanya.sync.mode:cloud}") String mode,
                        @Value("${nanya.sync.node-id:0}") int nodeId,
                        @Value("${nanya.sync.cloud-url:}") String cloudUrl,
                        @Value("${nanya.sync.node-key:}") String nodeKey) {
        this.mode = Mode.valueOf(mode.trim().toUpperCase());
        this.nodeId = nodeId;
        this.cloudUrl = cloudUrl.replaceAll("/+$", "");
        this.nodeKey = nodeKey;
        if (this.mode == Mode.CLOUD && nodeId != 0) {
            throw new IllegalStateException("La plateforme en ligne a toujours le numéro de serveur 0");
        }
        if (this.mode == Mode.LOCAL && (nodeId < 1 || nodeId >= NodeIdGenerator.MAX_NODES
                || this.cloudUrl.isBlank() || nodeKey.isBlank())) {
            throw new IllegalStateException("Serveur local : renseigner nanya.sync.node-id (1 à 999), "
                    + "nanya.sync.cloud-url et nanya.sync.node-key (fournis par la plateforme)");
        }
    }

    public Mode mode() {
        return mode;
    }

    public boolean isLocal() {
        return mode == Mode.LOCAL;
    }

    public int nodeId() {
        return nodeId;
    }

    public String cloudUrl() {
        return cloudUrl;
    }

    public String nodeKey() {
        return nodeKey;
    }

    /** Transmet le numéro du serveur au générateur d'identifiants. */
    @Override
    public void customize(Map<String, Object> properties) {
        properties.put(NodeIdGenerator.NODE_SETTING, String.valueOf(nodeId));
    }
}
