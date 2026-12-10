package com.nanya.school.finance.gateway;

import java.util.Map;
import java.util.Optional;

/**
 * Point d'extension pour brancher une passerelle de paiement (mobile money, API bancaire…).
 * <p>
 * Aucun fournisseur n'est branché par défaut ({@link NoPaymentGateway}). Pour en connecter un, créer un bean
 * {@code @Component @Primary} qui implémente cette interface : il vérifie la signature des notifications
 * envoyées par le fournisseur sur {@code POST /api/payments/gateway/callback} et en extrait la référence de
 * transaction et le montant. Le paiement déclaré portant cette référence est alors validé automatiquement.
 */
public interface PaymentGateway {

    /** Nom affiché (ex. « Mobile Money »). */
    String name();

    /** true si une passerelle réelle est configurée. */
    boolean isAvailable();

    /**
     * Vérifie une notification du fournisseur (signature, statut « réussi ») et retourne la confirmation,
     * ou vide si la notification est invalide ou ne concerne pas un paiement réussi.
     */
    Optional<GatewayConfirmation> verifyCallback(Map<String, String> headers, String body);

    record GatewayConfirmation(String reference, long amount) {
    }
}
