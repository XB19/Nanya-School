package com.nanya.school.finance;

import com.nanya.school.common.Money;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.school.School;
import com.nanya.school.school.SchoolService;
import com.nanya.school.sync.SyncSettings;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.stream.Stream;

/**
 * Récapitulatif quotidien pour l'administration et le service financier de chaque école : une seule
 * notification par jour plutôt qu'une notification par paiement (les élèves paient souvent en nombreuses
 * petites tranches).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class FinanceDigestJob {

    private final PaymentRepository paymentRepository;
    private final BankStatementLineRepository lineRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final SchoolService schoolService;
    private final TransactionTemplate transactionTemplate;
    private final SyncSettings syncSettings;

    @Scheduled(cron = "${nanya.finance.digest-cron:0 0 18 * * *}")
    public void sendDailyDigest() {
        // Envoyé par la plateforme seulement (sinon il arriverait en double après synchronisation).
        if (syncSettings.isLocal()) return;
        for (School school : schoolService.all()) {
            if (!school.isActive()) continue;
            try {
                TenantContext.runAs(school.getId(),
                        () -> transactionTemplate.executeWithoutResult(s -> sendDigest(school.getCurrency())));
            } catch (RuntimeException e) {
                log.error("Récapitulatif financier non envoyé pour l'école {}", school.getCode(), e);
            }
        }
    }

    /** Récapitulatif de l'école courante. */
    void sendDigest(String currency) {
        LocalDate today = LocalDate.now();
        ZoneId zone = ZoneId.systemDefault();
        var validated = paymentRepository.findByStatusAndValidatedAtBetween(PaymentStatus.VALIDE,
                today.atStartOfDay(zone).toInstant(), today.plusDays(1).atStartOfDay(zone).toInstant());
        long pending = paymentRepository.findByStatusOrderByPaymentDateAsc(PaymentStatus.EN_ATTENTE).size();
        long unmatched = lineRepository.countByStatus(BankLineStatus.NON_RAPPROCHE);
        if (validated.isEmpty() && pending == 0 && unmatched == 0) return;
        long total = validated.stream().mapToLong(Payment::getAmount).sum();
        String msg = validated.size() + " paiement(s) confirmé(s) aujourd'hui pour " + Money.fmt(total, currency)
                + ". " + pending + " paiement(s) en attente de rapprochement, " + unmatched
                + " mouvement(s) bancaire(s) non rapproché(s).";
        Stream.concat(userRepository.findByRole(Role.ADMIN).stream(), userRepository.findByRole(Role.ACCOUNTANT).stream())
                .forEach(u -> notificationService.notify(u, NotificationType.PAYMENT, "Récapitulatif financier du jour",
                        msg, "/finance"));
    }
}
