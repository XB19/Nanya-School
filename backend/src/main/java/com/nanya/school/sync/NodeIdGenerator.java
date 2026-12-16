package com.nanya.school.sync;

import org.hibernate.engine.config.spi.ConfigurationService;
import org.hibernate.engine.jdbc.connections.spi.JdbcConnectionAccess;
import org.hibernate.engine.spi.SharedSessionContractImplementor;
import org.hibernate.generator.BeforeExecutionGenerator;
import org.hibernate.generator.EventType;
import org.hibernate.generator.EventTypeSets;
import org.hibernate.generator.GeneratorCreationContext;

import java.lang.reflect.Member;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.EnumSet;

/**
 * Génère des identifiants uniques sur l'ensemble des serveurs (plateforme en ligne + serveurs locaux des
 * écoles) : {@code identifiant = compteur local × 1000 + numéro du serveur}. La plateforme a le numéro 0,
 * chaque serveur local un numéro de 1 à 999. Deux serveurs ne peuvent donc jamais créer le même identifiant,
 * et une donnée garde le même identifiant partout : la synchronisation n'a rien à traduire.
 * <p>
 * Un identifiant déjà renseigné est conservé : c'est le cas des données reçues d'un autre serveur.
 */
public class NodeIdGenerator implements BeforeExecutionGenerator {

    public static final String NODE_SETTING = "nanya.sync.node_id";
    public static final int MAX_NODES = 1000;
    private static final String SEQUENCE = "nanya_id_seq";
    private static final int BLOCK = 50;

    // Un seul compteur pour toute l'application (partagé par toutes les entités).
    private static final Object LOCK = new Object();
    private static long next;
    private static long limit;
    private static volatile boolean sequenceReady;

    private final int node;

    public NodeIdGenerator(NodeId annotation, Member member, GeneratorCreationContext context) {
        Object value = context.getServiceRegistry().requireService(ConfigurationService.class)
                .getSettings().get(NODE_SETTING);
        this.node = value == null ? 0 : Integer.parseInt(value.toString());
        if (node < 0 || node >= MAX_NODES) {
            throw new IllegalStateException("Numéro de serveur invalide (0 à 999) : " + node);
        }
    }

    @Override
    public Object generate(SharedSessionContractImplementor session, Object owner, Object currentValue, EventType eventType) {
        if (currentValue != null) return currentValue;
        return nextCounter(session.getJdbcConnectionAccess()) * MAX_NODES + node;
    }

    @Override
    public boolean allowAssignedIdentifiers() {
        return true;
    }

    @Override
    public EnumSet<EventType> getEventTypes() {
        return EventTypeSets.INSERT_ONLY;
    }

    private static long nextCounter(JdbcConnectionAccess access) {
        synchronized (LOCK) {
            if (next >= limit) {
                long start = fetchBlock(access);
                next = start;
                limit = start + BLOCK;
            }
            return next++;
        }
    }

    /** Réserve un bloc de 50 valeurs dans la séquence (connexion séparée, hors transaction). */
    private static long fetchBlock(JdbcConnectionAccess access) {
        try {
            Connection connection = access.obtainConnection();
            try (Statement st = connection.createStatement()) {
                if (!sequenceReady) {
                    st.execute("create sequence if not exists " + SEQUENCE + " start with 1 increment by " + BLOCK);
                    sequenceReady = true;
                }
                try (ResultSet rs = st.executeQuery("select nextval('" + SEQUENCE + "')")) {
                    rs.next();
                    return rs.getLong(1);
                }
            } finally {
                access.releaseConnection(connection);
            }
        } catch (SQLException e) {
            throw new IllegalStateException("Impossible d'obtenir un identifiant", e);
        }
    }
}
