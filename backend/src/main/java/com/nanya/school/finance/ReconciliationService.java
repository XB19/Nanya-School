package com.nanya.school.finance;

import com.nanya.school.common.Money;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.finance.dto.BankLineDto;
import com.nanya.school.finance.dto.ImportResultDto;
import com.nanya.school.finance.dto.PaymentDto;
import com.nanya.school.finance.gateway.PaymentGateway;
import com.nanya.school.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Rapprochement bancaire : import du relevé (CSV), rapprochement automatique par référence + montant,
 * rapprochement manuel, et confirmation par passerelle de paiement.
 * Un paiement déclaré qui ne correspond à aucun mouvement bancaire reste en attente : c'est ainsi qu'on
 * repère les bordereaux falsifiés.
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class ReconciliationService {

    private static final List<DateTimeFormatter> DATE_FORMATS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE, DateTimeFormatter.ofPattern("dd/MM/yyyy"),
            DateTimeFormatter.ofPattern("dd-MM-yyyy"), DateTimeFormatter.ofPattern("d/M/yyyy"));

    private final BankStatementLineRepository lineRepository;
    private final PaymentRepository paymentRepository;
    private final FinanceService financeService;
    private final PaymentGateway gateway;

    @Transactional(readOnly = true)
    public List<BankLineDto> lines(BankLineStatus status) {
        var list = status == null ? lineRepository.findAllByOrderByOperationDateDescIdDesc()
                : lineRepository.findByStatusOrderByOperationDateDesc(status);
        return list.stream().map(BankLineDto::from).toList();
    }

    /**
     * Importe un relevé CSV : une ligne par mouvement, colonnes « date ; référence ; montant ; libellé »
     * (séparateur ; ou ,). Les crédits déjà importés sont ignorés ; les débits (montants négatifs) aussi.
     */
    public ImportResultDto importCsv(User by, String csv, String batchLabel) {
        if (csv == null || csv.isBlank()) throw new BadRequestException("Le relevé est vide");
        String batch = batchLabel != null && !batchLabel.isBlank() ? batchLabel.trim()
                : "Relevé du " + LocalDate.now().format(DateTimeFormatter.ofPattern("dd/MM/yyyy"));
        List<String> errors = new ArrayList<>();
        int imported = 0, duplicates = 0, matched = 0;
        String[] rows = csv.replace("\r", "").split("\n");
        for (int i = 0; i < rows.length; i++) {
            String row = rows[i].trim();
            if (row.isEmpty()) continue;
            String[] cells = row.split(row.contains(";") ? ";" : ",", -1);
            for (int c = 0; c < cells.length; c++) cells[c] = cells[c].trim().replaceAll("^\"|\"$", "");
            LocalDate date = parseDate(cells[0]);
            if (date == null) {
                if (i > 0 || cells.length < 3) errors.add("Ligne " + (i + 1) + " : date illisible « " + cells[0] + " »");
                continue; // en-tête
            }
            if (cells.length < 3) {
                errors.add("Ligne " + (i + 1) + " : il faut au moins date, référence et montant");
                continue;
            }
            Long amount = parseAmount(cells[2]);
            if (amount == null) {
                errors.add("Ligne " + (i + 1) + " : montant illisible « " + cells[2] + " »");
                continue;
            }
            if (amount <= 0) continue; // débit : hors scolarité
            String key = FinanceService.referenceKey(cells[1]);
            if (key != null && lineRepository.existsByReferenceKeyAndAmountAndOperationDate(key, amount, date)) {
                duplicates++;
                continue;
            }
            BankStatementLine line = lineRepository.save(BankStatementLine.builder().batch(batch).operationDate(date)
                    .reference(cells[1].isBlank() ? null : cells[1]).referenceKey(key).amount(amount)
                    .label(cells.length > 3 ? cells[3] : null).importedBy(by).build());
            imported++;
            if (autoMatch(line, by)) matched++;
        }
        return new ImportResultDto(batch, imported, duplicates, matched, imported - matched, errors);
    }

    /** Rapprochement manuel d'une ligne avec un paiement (montants identiques). */
    public BankLineDto match(User by, Long lineId, Long paymentId) {
        BankStatementLine line = getLine(lineId);
        if (line.getStatus() == BankLineStatus.RAPPROCHE) throw new BadRequestException("Cette ligne est déjà rapprochée");
        Payment p = financeService.get(paymentId);
        if (p.getStatus() == PaymentStatus.REJETE) throw new BadRequestException("Ce paiement a été rejeté");
        if (lineRepository.findByPaymentId(p.getId()).isPresent()) {
            throw new BadRequestException("Ce paiement est déjà rapproché avec une autre ligne du relevé");
        }
        if (p.getAmount() != line.getAmount()) {
            throw new BadRequestException("Montants différents : relevé " + Money.fmt(line.getAmount(), null)
                    + ", paiement " + Money.fmt(p.getAmount(), null));
        }
        link(line, p, by);
        return BankLineDto.from(line);
    }

    public BankLineDto ignore(Long lineId) {
        BankStatementLine line = getLine(lineId);
        if (line.getStatus() == BankLineStatus.RAPPROCHE) throw new BadRequestException("Cette ligne est déjà rapprochée");
        line.setStatus(BankLineStatus.IGNORE);
        return BankLineDto.from(line);
    }

    /** Notification d'une passerelle de paiement : valide le paiement déclaré portant la même référence. */
    /** Vérifie la notification d'une passerelle (signature) : sans transaction ni école. */
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    public Optional<PaymentGateway.GatewayConfirmation> verifyGatewayCallback(Map<String, String> headers, String body) {
        return gateway.verifyCallback(headers, body);
    }

    /**
     * École du paiement en attente visé par la confirmation (à appeler avec l'école « plateforme », qui voit
     * toutes les écoles). Vide si aucun paiement ne correspond, ou si plusieurs écoles ont un paiement
     * correspondant (cas ambigu laissé au rapprochement manuel).
     */
    @Transactional(readOnly = true)
    public Optional<Long> schoolOfGatewayPayment(PaymentGateway.GatewayConfirmation confirmation) {
        List<Long> schools = gatewayCandidates(confirmation).stream().map(Payment::getSchoolId).distinct().toList();
        if (schools.size() > 1) {
            log.warn("Confirmation de passerelle {} ambiguë : paiements correspondants dans {} écoles",
                    confirmation.reference(), schools.size());
        }
        return schools.size() == 1 ? Optional.of(schools.get(0)) : Optional.empty();
    }

    /** Valide le paiement visé par la confirmation, dans l'école courante. */
    public Optional<PaymentDto> confirmGatewayPayment(PaymentGateway.GatewayConfirmation confirmation) {
        return gatewayCandidates(confirmation).stream()
                .findFirst()
                .map(p -> {
                    p.setSource(PaymentSource.PASSERELLE);
                    financeService.validate(p, null);
                    log.info("Paiement {} confirmé par la passerelle {}", p.getId(), gateway.name());
                    return PaymentDto.from(p);
                });
    }

    // ----------------------------------------------------------------- Interne

    private List<Payment> gatewayCandidates(PaymentGateway.GatewayConfirmation confirmation) {
        String key = FinanceService.referenceKey(confirmation.reference());
        if (key == null) return List.of();
        return paymentRepository.findByReferenceKeyAndStatusNot(key, PaymentStatus.REJETE).stream()
                .filter(p -> p.getStatus() == PaymentStatus.EN_ATTENTE && p.getAmount() == confirmation.amount())
                .toList();
    }

    private boolean autoMatch(BankStatementLine line, User by) {
        if (line.getReferenceKey() == null) {
            line.setIssue("Pas de référence : à rapprocher manuellement");
            return false;
        }
        List<Payment> candidates = paymentRepository.findByReferenceKeyAndStatusNot(line.getReferenceKey(), PaymentStatus.REJETE)
                .stream().filter(p -> lineRepository.findByPaymentId(p.getId()).isEmpty()).toList();
        Optional<Payment> exact = candidates.stream().filter(p -> p.getAmount() == line.getAmount()).findFirst();
        if (exact.isPresent()) {
            link(line, exact.get(), by);
            return true;
        }
        line.setIssue(candidates.isEmpty()
                ? "Aucun paiement déclaré avec cette référence"
                : "Montant différent du paiement déclaré (" + Money.fmt(candidates.get(0).getAmount(), null) + ")");
        return false;
    }

    private void link(BankStatementLine line, Payment p, User by) {
        line.setPayment(p);
        line.setStatus(BankLineStatus.RAPPROCHE);
        line.setIssue(null);
        if (p.getStatus() == PaymentStatus.EN_ATTENTE) financeService.validate(p, by);
    }

    private BankStatementLine getLine(Long id) {
        return lineRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Ligne de relevé", id));
    }

    private static LocalDate parseDate(String s) {
        for (DateTimeFormatter f : DATE_FORMATS) {
            try {
                return LocalDate.parse(s, f);
            } catch (DateTimeParseException ignored) {
                // format suivant
            }
        }
        return null;
    }

    /** "150 000", "150000,00", "150.000", "-2 500" -> montant entier (centimes ignorés). */
    private static Long parseAmount(String s) {
        String t = s.replace("\u00a0", "").replace("\u202f", "").replace(" ", "");
        boolean negative = t.startsWith("-");
        t = t.replaceAll("[^0-9.,]", "");
        if (t.isEmpty()) return null;
        if (t.matches(".*[.,]\\d{1,2}$")) t = t.substring(0, Math.max(t.lastIndexOf('.'), t.lastIndexOf(',')));
        t = t.replaceAll("[.,]", "");
        if (t.isEmpty()) return null;
        try {
            long v = Long.parseLong(t);
            return negative ? -v : v;
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
