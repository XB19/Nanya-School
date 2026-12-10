package com.nanya.school.finance.gateway;

import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.Optional;

/** Implémentation par défaut : aucune passerelle. Les paiements à distance sont validés par rapprochement bancaire. */
@Component
public class NoPaymentGateway implements PaymentGateway {

    @Override
    public String name() {
        return "Aucune";
    }

    @Override
    public boolean isAvailable() {
        return false;
    }

    @Override
    public Optional<GatewayConfirmation> verifyCallback(Map<String, String> headers, String body) {
        return Optional.empty();
    }
}
