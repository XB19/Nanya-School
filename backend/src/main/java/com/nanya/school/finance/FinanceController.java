package com.nanya.school.finance;

import com.nanya.school.finance.dto.*;
import com.nanya.school.finance.gateway.PaymentGateway;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@Tag(name = "Finances", description = "Frais de scolarité, paiements, rapprochement bancaire, arriérés et rapports")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class FinanceController {

    private static final String STAFF = "hasAnyRole('ADMIN','ACCOUNTANT')";

    private final FinanceService financeService;
    private final ReconciliationService reconciliationService;
    private final PaymentGateway gateway;
    private final CurrentUserService currentUser;

    @Operation(summary = "Paramètres financiers (devise, passerelle de paiement)")
    @GetMapping("/finance/settings")
    public Map<String, Object> settings() {
        return Map.of("currency", financeService.currency(), "gatewayName", gateway.name(),
                "gatewayAvailable", gateway.isAvailable());
    }

    // ----- Barèmes -----

    @Operation(summary = "Barèmes des frais par niveau (année courante par défaut)")
    @GetMapping("/finance/fee-schedules")
    @PreAuthorize(STAFF)
    public List<FeeScheduleDto> schedules(@RequestParam(required = false) String academicYear) {
        return financeService.schedules(academicYear);
    }

    @Operation(summary = "Créer un barème (la somme des tranches doit égaler le total)")
    @PostMapping("/finance/fee-schedules")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public FeeScheduleDto createSchedule(@Valid @RequestBody FeeScheduleRequest req) {
        return financeService.saveSchedule(null, req);
    }

    @PutMapping("/finance/fee-schedules/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public FeeScheduleDto updateSchedule(@PathVariable Long id, @Valid @RequestBody FeeScheduleRequest req) {
        return financeService.saveSchedule(id, req);
    }

    @DeleteMapping("/finance/fee-schedules/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize("hasRole('ADMIN')")
    public void deleteSchedule(@PathVariable Long id) {
        financeService.deleteSchedule(id);
    }

    // ----- Situation d'un élève -----

    @Operation(summary = "Situation financière d'un élève : tranches, payé, en attente, reste, retard")
    @GetMapping("/students/{studentId}/account")
    public StudentAccountDto account(@PathVariable Long studentId, @RequestParam(required = false) String academicYear) {
        return financeService.account(currentUser.get(), studentId, academicYear);
    }

    // ----- Paiements -----

    @Operation(summary = "Paiements (filtres : statut, élève)")
    @GetMapping("/finance/payments")
    @PreAuthorize(STAFF)
    public List<PaymentDto> payments(@RequestParam(required = false) String academicYear,
                                     @RequestParam(required = false) PaymentStatus status,
                                     @RequestParam(required = false) Long studentId) {
        return financeService.payments(academicYear, status, studentId);
    }

    @Operation(summary = "Enregistrer un paiement au guichet (espèces : reçu immédiat ; banque : en attente de rapprochement)")
    @PostMapping("/finance/payments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(STAFF)
    public PaymentDto record(@Valid @RequestBody PaymentRequest req) {
        return financeService.record(currentUser.get(), req);
    }

    @Operation(summary = "Déclarer un paiement à distance (parent / élève) : banque, virement ou mobile money")
    @PostMapping("/payments/declare")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('PARENT','STUDENT')")
    public PaymentDto declare(@Valid @RequestBody PaymentRequest req) {
        return financeService.declare(currentUser.get(), req);
    }

    @Operation(summary = "Détail d'un paiement / reçu")
    @GetMapping("/payments/{id}")
    public PaymentDto payment(@PathVariable Long id) {
        return financeService.payment(currentUser.get(), id);
    }

    @Operation(summary = "Valider manuellement un paiement en attente")
    @PostMapping("/finance/payments/{id}/validate")
    @PreAuthorize(STAFF)
    public PaymentDto validate(@PathVariable Long id) {
        return financeService.validate(currentUser.get(), id);
    }

    @Operation(summary = "Rejeter un paiement (introuvable en banque, bordereau douteux…)")
    @PostMapping("/finance/payments/{id}/reject")
    @PreAuthorize(STAFF)
    public PaymentDto reject(@PathVariable Long id, @RequestBody Map<String, String> body) {
        return financeService.reject(currentUser.get(), id, body.get("reason"));
    }

    // ----- Arriérés -----

    @Operation(summary = "Élèves en retard de paiement")
    @GetMapping("/finance/arrears")
    @PreAuthorize(STAFF)
    public List<ArrearsRow> arrears(@RequestParam(required = false) Long levelId,
                                    @RequestParam(required = false) Long schoolClassId) {
        return financeService.arrears(null, levelId, schoolClassId);
    }

    @Operation(summary = "Relancer les élèves en retard (et leurs parents)")
    @PostMapping("/finance/arrears/remind")
    @PreAuthorize(STAFF)
    public Map<String, Integer> remind(@RequestBody(required = false) Map<String, List<Long>> body) {
        return Map.of("reminded", financeService.remind(body != null ? body.get("studentIds") : null));
    }

    // ----- Rapport -----

    @Operation(summary = "Rapport financier d'une période (mois en cours par défaut)")
    @GetMapping("/finance/report")
    @PreAuthorize(STAFF)
    public FinanceReportDto report(@RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
                                   @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to) {
        LocalDate end = to != null ? to : LocalDate.now();
        return financeService.report(from != null ? from : end.withDayOfMonth(1), end);
    }

    // ----- Rapprochement bancaire -----

    @Operation(summary = "Lignes de relevé bancaire importées")
    @GetMapping("/finance/bank-lines")
    @PreAuthorize(STAFF)
    public List<BankLineDto> bankLines(@RequestParam(required = false) BankLineStatus status) {
        return reconciliationService.lines(status);
    }

    @Operation(summary = "Importer un relevé CSV (date;référence;montant;libellé) et rapprocher automatiquement")
    @PostMapping("/finance/bank-lines/import")
    @PreAuthorize(STAFF)
    public ImportResultDto importStatement(@RequestBody Map<String, String> body) {
        return reconciliationService.importCsv(currentUser.get(), body.get("csv"), body.get("batch"));
    }

    @Operation(summary = "Rapprocher manuellement une ligne du relevé avec un paiement")
    @PostMapping("/finance/bank-lines/{id}/match")
    @PreAuthorize(STAFF)
    public BankLineDto match(@PathVariable Long id, @RequestBody Map<String, Long> body) {
        return reconciliationService.match(currentUser.get(), id, body.get("paymentId"));
    }

    @Operation(summary = "Ignorer une ligne (mouvement hors scolarité)")
    @PostMapping("/finance/bank-lines/{id}/ignore")
    @PreAuthorize(STAFF)
    public BankLineDto ignore(@PathVariable Long id) {
        return reconciliationService.ignore(id);
    }

    // ----- Passerelle de paiement -----

    @Operation(summary = "[Public] Notification d'une passerelle de paiement (vérifiée par l'implémentation PaymentGateway)")
    @PostMapping("/payments/gateway/callback")
    public ResponseEntity<Map<String, Object>> gatewayCallback(@RequestHeader Map<String, String> headers,
                                                               @RequestBody(required = false) String body) {
        // Requête sans utilisateur : on retrouve d'abord l'école du paiement, puis on le valide dans cette école.
        var confirmation = reconciliationService.verifyGatewayCallback(headers, body == null ? "" : body);
        var schoolId = confirmation.flatMap(c ->
                com.nanya.school.tenant.TenantContext.callAsRoot(() -> reconciliationService.schoolOfGatewayPayment(c)));
        return schoolId.flatMap(id -> com.nanya.school.tenant.TenantContext.callAs(id,
                        () -> reconciliationService.confirmGatewayPayment(confirmation.get())))
                .<ResponseEntity<Map<String, Object>>>map(p -> ResponseEntity.ok(Map.of("status", "VALIDE", "paymentId", p.id())))
                .orElseGet(() -> ResponseEntity.accepted().body(Map.of("status", "IGNORE")));
    }
}
