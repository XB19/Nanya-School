package com.nanya.school.finance;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.finance.dto.PaymentRequest;
import com.nanya.school.finance.dto.StudentAccountDto.AccountStatus;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import com.nanya.school.school.SchoolRepository;
import com.nanya.school.tenant.TenantContext;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Parcours financier sur les données de démo : Kofi (6e, 300 000 en 3 tranches, 100 000 confirmés, 50 000 en attente). */
@SpringBootTest
@Transactional
class FinanceFlowTest {

    @Autowired FinanceService finance;
    @Autowired ReconciliationService reconciliation;
    @Autowired UserRepository users;

    /** Les tests s'exécutent dans l'école de démonstration NANYA. */
    @BeforeAll
    static void enterSchool(@Autowired SchoolRepository schools) {
        TenantContext.set(schools.findByCodeIgnoreCase("nanya").orElseThrow().getId());
    }

    @AfterAll
    static void leaveSchool() {
        TenantContext.clear();
    }

    private User user(String email) {
        return users.findByEmailIgnoreCase(email).orElseThrow();
    }

    @Test
    void accountCoversInstallmentsInOrder() {
        User kofi = user("eleve@nanya.school");
        var a = finance.account(user("parent@nanya.school"), kofi.getId(), null);
        assertThat(a.totalDue()).isEqualTo(300_000);
        assertThat(a.paid()).isEqualTo(100_000);
        assertThat(a.pending()).isEqualTo(50_000);
        assertThat(a.balance()).isEqualTo(200_000);
        assertThat(a.installments().get(0).covered()).isEqualTo(100_000);
        assertThat(a.installments().get(1).covered()).isZero();
        if (!LocalDate.now().isBefore(a.installments().get(0).dueDate())) {
            assertThat(a.overdue()).isEqualTo(50_000);
            assertThat(a.status()).isEqualTo(AccountStatus.EN_RETARD);
        }
    }

    @Test
    void reusedReferenceIsRefusedWhateverTheFormatting() {
        User kofi = user("eleve@nanya.school");
        assertThatThrownBy(() -> finance.declare(user("parent@nanya.school"),
                new PaymentRequest(kofi.getId(), 10_000, PaymentMethod.BANQUE, "brd 110-25", null, null, null)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("déjà été utilisée");
    }

    @Test
    void amountAboveRemainingIsRefused() {
        User kofi = user("eleve@nanya.school");
        assertThatThrownBy(() -> finance.declare(user("parent@nanya.school"),
                new PaymentRequest(kofi.getId(), 500_000, PaymentMethod.MOBILE_MONEY, "MM-1", null, null, null)))
                .isInstanceOf(BadRequestException.class).hasMessageContaining("reste à payer");
    }

    @Test
    void bankStatementConfirmsMatchingDeclarationsOnly() {
        User admin = user("admin@nanya.school");
        User kofi = user("eleve@nanya.school");
        var declared = finance.declare(user("parent@nanya.school"),
                new PaymentRequest(kofi.getId(), 30_000, PaymentMethod.BANQUE, "BRD-5001", null, "Ama Mensah", null));
        assertThat(declared.status()).isEqualTo(PaymentStatus.EN_ATTENTE);

        String today = LocalDate.now().toString();
        var result = reconciliation.importCsv(admin, String.join("\n",
                "date;reference;montant;libelle",
                today + ";brd 5001;30 000;VERSEMENT",        // correspond : confirmé
                today + ";MM-78812345;49000;MOBILE MONEY",   // bonne référence, mauvais montant
                today + ";FRAIS;-2500;Frais bancaires"), "Test");
        assertThat(result.imported()).isEqualTo(2);
        assertThat(result.matched()).isEqualTo(1);
        assertThat(result.unmatched()).isEqualTo(1);

        var payment = finance.get(declared.id());
        assertThat(payment.getStatus()).isEqualTo(PaymentStatus.VALIDE);
        assertThat(payment.getReceiptNumber()).startsWith("REC-");

        // Ré-importer le même relevé ne crée pas de doublon
        var again = reconciliation.importCsv(admin, today + ";brd 5001;30000;VERSEMENT", "Test");
        assertThat(again.imported()).isZero();
        assertThat(again.duplicates()).isEqualTo(1);
    }

    @Test
    void cashPaymentIsConfirmedImmediately() {
        User mawuli = user("mawuli.dossou@eleve.nanya.school");
        var p = finance.record(user("comptable@nanya.school"),
                new PaymentRequest(mawuli.getId(), 20_000, PaymentMethod.CAISSE, null, null, null, null));
        assertThat(p.status()).isEqualTo(PaymentStatus.VALIDE);
        assertThat(p.receiptNumber()).isNotBlank();
    }
}
