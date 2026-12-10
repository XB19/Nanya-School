package com.nanya.school.finance;

import com.nanya.school.common.Money;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.stream.Stream;

/**
 * Récapitulatif quotidien pour l'administration et le service financier : une seule notification par jour
 * plutôt qu'une notification par paiement (les élèves paient souvent en nombreuses petites tranches).
 */
@Component
@RequiredArgsConstructor
public class FinanceDigestJob {

    private final PaymentRepository paymentRepository;
    private final BankStatementLineRepository lineRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;
    private final FinanceService financeService;

    @Scheduled(cron = "${nanya.finance.digest-cron:0 0 18 * * *}")
    @Transactional
    public void sendDailyDigest() {
        LocalDate today = LocalDate.now();
        ZoneId zone = ZoneId.systemDefault();
        var validated = paymentRepository.findByStatusAndValidatedAtBetween(PaymentStatus.VALIDE,
                today.atStartOfDay(zone).toInstant(), today.plusDays(1).atStartOfDay(zone).toInstant());
        long pending = paymentRepository.findByStatusOrderByPaymentDateAsc(PaymentStatus.EN_ATTENTE).size();
        long unmatched = lineRepository.countByStatus(BankLineStatus.NON_RAPPROCHE);
        if (validated.isEmpty() && pending == 0 && unmatched == 0) return;
        long total = validated.stream().mapToLong(Payment::getAmount).sum();
        String msg = validated.size() + " paiement(s) confirmé(s) aujourd'hui pour " + Money.fmt(total, financeService.currency())
                + ". " + pending + " paiement(s) en attente de rapprochement, " + unmatched
                + " mouvement(s) bancaire(s) non rapproché(s).";
        Stream.concat(userRepository.findByRole(Role.ADMIN).stream(), userRepository.findByRole(Role.ACCOUNTANT).stream())
                .forEach(u -> notificationService.notify(u, NotificationType.PAYMENT, "Récapitulatif financier du jour",
                        msg, "/finance"));
    }
}
