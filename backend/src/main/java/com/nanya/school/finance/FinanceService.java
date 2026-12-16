package com.nanya.school.finance;

import com.nanya.school.catalog.LevelRepository;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.Money;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.finance.dto.*;
import com.nanya.school.finance.dto.StudentAccountDto.AccountStatus;
import com.nanya.school.finance.dto.StudentAccountDto.InstallmentState;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.school.SchoolService;
import com.nanya.school.user.StudentAccessService;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Frais de scolarité : barèmes par niveau en tranches, situation de chaque élève, paiements (guichet, déclaration
 * à distance), validation / rejet, arriérés et rapports.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class FinanceService {

    private final FeeScheduleRepository scheduleRepository;
    private final PaymentRepository paymentRepository;
    private final BankStatementLineRepository bankLineRepository;
    private final LevelRepository levelRepository;
    private final UserRepository userRepository;
    private final StudentAccessService accessService;
    private final NotificationService notificationService;

    private final SchoolService schoolService;

    /** Devise de l'école courante. */
    public String currency() {
        return schoolService.currentCurrency();
    }

    // ------------------------------------------------------------------ Barèmes

    @Transactional(readOnly = true)
    public List<FeeScheduleDto> schedules(String academicYear) {
        return scheduleRepository.findByAcademicYearOrderByLevel_PositionAsc(AcademicYear.orCurrent(academicYear))
                .stream().map(FeeScheduleDto::from).toList();
    }

    public FeeScheduleDto saveSchedule(Long id, FeeScheduleRequest req) {
        String year = AcademicYear.orCurrent(req.academicYear());
        long sum = req.installments().stream().mapToLong(FeeScheduleRequest.Installment::amount).sum();
        if (sum != req.totalAmount()) {
            throw new BadRequestException("La somme des tranches (" + Money.fmt(sum, currency())
                    + ") doit être égale au total (" + Money.fmt(req.totalAmount(), currency()) + ")");
        }
        var dates = req.installments().stream().map(FeeScheduleRequest.Installment::dueDate).toList();
        for (int i = 1; i < dates.size(); i++) {
            if (dates.get(i).isBefore(dates.get(i - 1))) {
                throw new BadRequestException("Les dates limites des tranches doivent être dans l'ordre chronologique");
            }
        }
        FeeSchedule s = id == null ? new FeeSchedule()
                : scheduleRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Barème", id));
        scheduleRepository.findByLevelIdAndAcademicYear(req.levelId(), year)
                .filter(other -> !other.getId().equals(s.getId()))
                .ifPresent(other -> {
                    throw new BadRequestException("Un barème existe déjà pour ce niveau en " + year);
                });
        s.setLabel(req.label().trim());
        s.setLevel(levelRepository.findById(req.levelId())
                .orElseThrow(() -> new ResourceNotFoundException("Niveau", req.levelId())));
        s.setAcademicYear(year);
        s.setTotalAmount(req.totalAmount());
        s.setDecisionReference(req.decisionReference());
        s.getInstallments().clear();
        int pos = 1;
        for (var i : req.installments()) {
            s.getInstallments().add(FeeInstallment.builder().schedule(s).position(pos++).label(i.label().trim())
                    .amount(i.amount()).dueDate(i.dueDate()).build());
        }
        return FeeScheduleDto.from(scheduleRepository.save(s));
    }

    public void deleteSchedule(Long id) {
        scheduleRepository.delete(scheduleRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Barème", id)));
    }

    // ----------------------------------------------------- Situation d'un élève

    @Transactional(readOnly = true)
    public StudentAccountDto account(User viewer, Long studentId, String academicYear) {
        User student = accessService.checkCanViewFinance(viewer, studentId);
        String year = AcademicYear.orCurrent(academicYear);
        return compute(student, year, scheduleOf(student, year),
                paymentRepository.findByStudentIdAndAcademicYearOrderByPaymentDateDescIdDesc(studentId, year),
                LocalDate.now());
    }

    // --------------------------------------------------------------- Paiements

    @Transactional(readOnly = true)
    public List<PaymentDto> payments(String academicYear, PaymentStatus status, Long studentId) {
        String year = AcademicYear.orCurrent(academicYear);
        List<Payment> list = studentId != null
                ? paymentRepository.findByStudentIdAndAcademicYearOrderByPaymentDateDescIdDesc(studentId, year)
                : paymentRepository.findByAcademicYearOrderByCreatedAtDesc(year);
        return list.stream().filter(p -> status == null || p.getStatus() == status).map(PaymentDto::from).toList();
    }

    /** Détail d'un paiement (reçu) : service financier, l'élève ou ses parents. */
    @Transactional(readOnly = true)
    public PaymentDto payment(User viewer, Long id) {
        Payment p = get(id);
        accessService.checkCanViewFinance(viewer, p.getStudent().getId());
        return PaymentDto.from(p);
    }

    /** Paiement saisi par le service financier. Les espèces (CAISSE) sont validées immédiatement. */
    public PaymentDto record(User staff, PaymentRequest req) {
        User student = loadStudent(req.studentId());
        Payment p = build(student, req, PaymentSource.GUICHET, staff);
        paymentRepository.save(p);
        if (p.getMethod() == PaymentMethod.CAISSE) validate(p, staff);
        return PaymentDto.from(p);
    }

    /**
     * Déclaration à distance par un parent ou l'élève : la famille paie en banque ou par mobile money et
     * renseigne la référence. Le paiement reste EN_ATTENTE jusqu'au rapprochement avec le relevé bancaire.
     */
    public PaymentDto declare(User declarer, PaymentRequest req) {
        if (declarer.getRole() != Role.PARENT && declarer.getRole() != Role.STUDENT) {
            throw new ForbiddenException("Réservé aux parents et aux élèves");
        }
        User student = accessService.checkCanViewFinance(declarer, req.studentId());
        if (req.method() == PaymentMethod.CAISSE) {
            throw new BadRequestException("Un paiement en espèces se fait à la caisse de l'établissement");
        }
        Payment p = build(student, req, PaymentSource.EN_LIGNE, declarer);
        return PaymentDto.from(paymentRepository.save(p));
    }

    /** Validation manuelle (ex. mouvement vu sur le relevé en ligne de la banque). */
    public PaymentDto validate(User staff, Long id) {
        Payment p = get(id);
        if (p.getStatus() != PaymentStatus.EN_ATTENTE) throw new BadRequestException("Ce paiement n'est pas en attente");
        validate(p, staff);
        return PaymentDto.from(p);
    }

    public PaymentDto reject(User staff, Long id, String reason) {
        Payment p = get(id);
        if (p.getStatus() != PaymentStatus.EN_ATTENTE) throw new BadRequestException("Ce paiement n'est pas en attente");
        if (reason == null || reason.isBlank()) throw new BadRequestException("Indiquez le motif du rejet");
        p.setStatus(PaymentStatus.REJETE);
        p.setRejectionReason(reason.trim());
        p.setValidatedBy(staff);
        p.setValidatedAt(Instant.now());
        notificationService.notifyStudentAndParents(p.getStudent(), NotificationType.PAYMENT, "Paiement non confirmé",
                "Le paiement de " + Money.fmt(p.getAmount(), currency())
                        + (p.getReference() != null ? " (réf. " + p.getReference() + ")" : "")
                        + " n'a pas pu être confirmé : " + p.getRejectionReason()
                        + ". Rapprochez-vous du service financier.", "/fees");
        return PaymentDto.from(p);
    }

    /** Valide un paiement : numéro de reçu, notification à l'élève et à ses parents avec le reste à payer. */
    public void validate(Payment p, User by) {
        p.setStatus(PaymentStatus.VALIDE);
        p.setValidatedBy(by);
        p.setValidatedAt(Instant.now());
        if (p.getReceiptNumber() == null) {
            p.setReceiptNumber(String.format("REC-%s-%06d", p.getAcademicYear().substring(0, 4), p.getId()));
        }
        User student = p.getStudent();
        long balance = compute(student, p.getAcademicYear(), scheduleOf(student, p.getAcademicYear()),
                paymentRepository.findByStudentIdAndAcademicYearOrderByPaymentDateDescIdDesc(student.getId(),
                        p.getAcademicYear()), LocalDate.now()).balance();
        notificationService.notifyStudentAndParents(student, NotificationType.PAYMENT, "Paiement reçu",
                "Paiement de " + Money.fmt(p.getAmount(), currency()) + " confirmé (reçu " + p.getReceiptNumber() + "). "
                        + (balance > 0 ? "Reste à payer : " + Money.fmt(balance, currency()) + "." : "Scolarité soldée. Merci !"),
                "/receipts/" + p.getId());
    }

    // ---------------------------------------------------------------- Arriérés

    /** Élèves ayant des tranches échues non couvertes, du plus gros retard au plus petit. */
    @Transactional(readOnly = true)
    public List<ArrearsRow> arrears(String academicYear, Long levelId, Long schoolClassId) {
        String year = AcademicYear.orCurrent(academicYear);
        LocalDate today = LocalDate.now();
        Map<Long, FeeSchedule> schedules = schedulesByLevel(year);
        Map<Long, List<Payment>> payments = paymentsByStudent(year);
        return userRepository.findByRole(Role.STUDENT).stream()
                .filter(s -> s.getLevel() != null && (levelId == null || s.getLevel().getId().equals(levelId)))
                .filter(s -> schoolClassId == null
                        || (s.getSchoolClass() != null && s.getSchoolClass().getId().equals(schoolClassId)))
                .map(s -> {
                    List<Payment> ps = payments.getOrDefault(s.getId(), List.of());
                    StudentAccountDto a = compute(s, year, schedules.get(s.getLevel().getId()), ps, today);
                    if (a.overdue() <= 0) return null;
                    LocalDate last = ps.stream().filter(p -> p.getStatus() == PaymentStatus.VALIDE)
                            .map(Payment::getPaymentDate).max(Comparator.naturalOrder()).orElse(null);
                    return new ArrearsRow(s.getId(), s.getFullName(), s.getLevel().getName(),
                            s.getSchoolClass() != null ? s.getSchoolClass().getName() : null, a.totalDue(), a.paid(),
                            a.pending(), a.overdue(), a.balance(), last,
                            s.getParents().stream().map(User::getFullName).sorted().collect(Collectors.joining(", ")),
                            s.getParents().stream().map(User::getPhone).filter(Objects::nonNull)
                                    .collect(Collectors.joining(", ")));
                })
                .filter(Objects::nonNull)
                .sorted(Comparator.comparingLong(ArrearsRow::overdue).reversed())
                .toList();
    }

    /** Relance les élèves en retard (et leurs parents). Sans liste : tous les élèves en retard. */
    public int remind(List<Long> studentIds) {
        var rows = arrears(null, null, null).stream()
                .filter(r -> studentIds == null || studentIds.isEmpty() || studentIds.contains(r.studentId()))
                .toList();
        for (ArrearsRow r : rows) {
            User s = loadStudent(r.studentId());
            notificationService.notifyStudentAndParents(s, NotificationType.PAYMENT_REMINDER,
                    "Rappel : frais de scolarité",
                    "Un montant de " + Money.fmt(r.overdue(), currency()) + " est échu et reste à régler. "
                            + "Reste total de l'année : " + Money.fmt(r.balance(), currency()) + ".", "/fees");
        }
        return rows.size();
    }

    // ----------------------------------------------------------------- Rapport

    @Transactional(readOnly = true)
    public FinanceReportDto report(LocalDate from, LocalDate to) {
        String year = AcademicYear.current();
        List<Payment> period = paymentRepository.findByStatusAndPaymentDateBetween(PaymentStatus.VALIDE, from, to);
        Map<PaymentMethod, Long> byMethod = new EnumMap<>(PaymentMethod.class);
        for (PaymentMethod m : PaymentMethod.values()) byMethod.put(m, 0L);
        period.forEach(p -> byMethod.merge(p.getMethod(), p.getAmount(), Long::sum));

        Map<String, long[]> levels = new LinkedHashMap<>();
        period.stream().sorted(Comparator.comparing(p -> p.getStudent().getLevel() != null
                        ? p.getStudent().getLevel().getPosition() : 99))
                .forEach(p -> {
                    String l = p.getStudent().getLevel() != null ? p.getStudent().getLevel().getName() : "Sans niveau";
                    long[] v = levels.computeIfAbsent(l, k -> new long[2]);
                    v[0] += p.getAmount();
                    v[1]++;
                });
        Map<LocalDate, long[]> days = new TreeMap<>();
        period.forEach(p -> {
            long[] v = days.computeIfAbsent(p.getPaymentDate(), k -> new long[2]);
            v[0] += p.getAmount();
            v[1]++;
        });

        List<Payment> yearPayments = paymentRepository.findByAcademicYear(year);
        List<Payment> pending = yearPayments.stream().filter(p -> p.getStatus() == PaymentStatus.EN_ATTENTE).toList();

        Map<Long, FeeSchedule> schedules = schedulesByLevel(year);
        Map<Long, List<Payment>> byStudent = yearPayments.stream()
                .collect(Collectors.groupingBy(p -> p.getStudent().getId()));
        long expected = 0, collectedYear = 0, arrearsTotal = 0, inArrears = 0;
        LocalDate today = LocalDate.now();
        for (User s : userRepository.findByRole(Role.STUDENT)) {
            if (s.getLevel() == null) continue;
            var a = compute(s, year, schedules.get(s.getLevel().getId()), byStudent.getOrDefault(s.getId(), List.of()), today);
            expected += a.totalDue();
            collectedYear += a.paid();
            arrearsTotal += a.overdue();
            if (a.overdue() > 0) inArrears++;
        }
        double rate = expected == 0 ? 0 : Math.round(1000.0 * collectedYear / expected) / 10.0;

        return new FinanceReportDto(from, to, year, currency(), period.stream().mapToLong(Payment::getAmount).sum(),
                period.size(), byMethod,
                levels.entrySet().stream().map(e -> new FinanceReportDto.Amount(e.getKey(), e.getValue()[0], e.getValue()[1])).toList(),
                days.entrySet().stream().map(e -> new FinanceReportDto.Amount(e.getKey().toString(), e.getValue()[0], e.getValue()[1])).toList(),
                pending.size(), pending.stream().mapToLong(Payment::getAmount).sum(),
                yearPayments.stream().filter(p -> p.getStatus() == PaymentStatus.REJETE).count(),
                expected, collectedYear, rate, arrearsTotal, inArrears,
                bankLineRepository.countByStatus(BankLineStatus.NON_RAPPROCHE));
    }

    // ----------------------------------------------------------------- Interne

    /** Calcule la situation : les paiements validés couvrent les tranches dans l'ordre (la plus ancienne d'abord). */
    public StudentAccountDto compute(User s, String year, FeeSchedule schedule, List<Payment> payments, LocalDate today) {
        long paid = payments.stream().filter(p -> p.getStatus() == PaymentStatus.VALIDE).mapToLong(Payment::getAmount).sum();
        long pending = payments.stream().filter(p -> p.getStatus() == PaymentStatus.EN_ATTENTE).mapToLong(Payment::getAmount).sum();
        List<PaymentDto> paymentDtos = payments.stream().map(PaymentDto::from).toList();
        String levelName = s.getLevel() != null ? s.getLevel().getName() : null;
        String className = s.getSchoolClass() != null ? s.getSchoolClass().getName() : null;
        if (schedule == null) {
            return new StudentAccountDto(s.getId(), s.getFullName(), levelName, className, year, currency(), null, 0,
                    paid, pending, 0, 0, 0, AccountStatus.SANS_BAREME, List.of(), paymentDtos);
        }
        long remaining = paid;
        long dueToDate = 0;
        List<StudentAccountDto.InstallmentStatus> inst = new ArrayList<>();
        for (FeeInstallment i : schedule.getInstallments()) {
            long covered = Math.min(i.getAmount(), remaining);
            remaining -= covered;
            boolean due = !i.getDueDate().isAfter(today);
            if (due) dueToDate += i.getAmount();
            InstallmentState state = covered >= i.getAmount() ? InstallmentState.PAYEE
                    : due ? InstallmentState.EN_RETARD
                    : covered > 0 ? InstallmentState.PARTIELLE : InstallmentState.A_VENIR;
            inst.add(new StudentAccountDto.InstallmentStatus(i.getPosition(), i.getLabel(), i.getAmount(),
                    i.getDueDate(), covered, state));
        }
        long total = schedule.getTotalAmount();
        long balance = Math.max(0, total - paid);
        long overdue = Math.max(0, dueToDate - paid);
        AccountStatus status = balance == 0 ? AccountStatus.SOLDE
                : overdue > 0 ? AccountStatus.EN_RETARD : AccountStatus.A_JOUR;
        return new StudentAccountDto(s.getId(), s.getFullName(), levelName, className, year, currency(),
                FeeScheduleDto.from(schedule), total, paid, pending, balance, dueToDate, overdue, status, inst,
                paymentDtos);
    }

    private Payment build(User student, PaymentRequest req, PaymentSource source, User declarer) {
        String year = AcademicYear.current();
        FeeSchedule schedule = scheduleOf(student, year);
        if (schedule == null) {
            throw new BadRequestException("Aucun barème de frais n'est défini pour le niveau de "
                    + student.getFullName() + " en " + year);
        }
        String key = referenceKey(req.reference());
        if (req.method() != PaymentMethod.CAISSE && key == null) {
            throw new BadRequestException("Indiquez la référence du paiement (numéro de bordereau, de virement ou de transaction)");
        }
        if (key != null && !paymentRepository.findByReferenceKeyAndStatusNot(key, PaymentStatus.REJETE).isEmpty()) {
            throw new BadRequestException("La référence « " + req.reference().trim()
                    + " » a déjà été utilisée pour un autre paiement");
        }
        long committed = paymentRepository.findByStudentIdAndAcademicYearOrderByPaymentDateDescIdDesc(student.getId(), year)
                .stream().filter(p -> p.getStatus() != PaymentStatus.REJETE).mapToLong(Payment::getAmount).sum();
        long left = schedule.getTotalAmount() - committed;
        if (req.amount() > left) {
            throw new BadRequestException(left <= 0
                    ? "La scolarité de " + student.getFullName() + " est déjà entièrement réglée (ou en cours de vérification)"
                    : "Le montant dépasse le reste à payer (" + Money.fmt(left, currency()) + ")");
        }
        return Payment.builder().student(student).academicYear(year).amount(req.amount()).method(req.method())
                .reference(req.reference() != null && !req.reference().isBlank() ? req.reference().trim() : null)
                .referenceKey(key)
                .paymentDate(req.paymentDate() != null ? req.paymentDate() : LocalDate.now())
                .payerName(req.payerName()).note(req.note()).source(source).declaredBy(declarer)
                .status(PaymentStatus.EN_ATTENTE).build();
    }

    /** "brd 11-025" -> "BRD11025" : la même référence saisie différemment est reconnue. */
    public static String referenceKey(String reference) {
        if (reference == null) return null;
        String k = reference.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]", "");
        return k.isEmpty() ? null : k;
    }

    public FeeSchedule scheduleOf(User student, String year) {
        if (student.getLevel() == null) return null;
        return scheduleRepository.findByLevelIdAndAcademicYear(student.getLevel().getId(), year).orElse(null);
    }

    private Map<Long, FeeSchedule> schedulesByLevel(String year) {
        return scheduleRepository.findByAcademicYearOrderByLevel_PositionAsc(year).stream()
                .collect(Collectors.toMap(s -> s.getLevel().getId(), s -> s));
    }

    private Map<Long, List<Payment>> paymentsByStudent(String year) {
        return paymentRepository.findByAcademicYear(year).stream()
                .collect(Collectors.groupingBy(p -> p.getStudent().getId()));
    }

    private User loadStudent(Long id) {
        User s = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Élève", id));
        if (s.getRole() != Role.STUDENT) throw new BadRequestException("L'utilisateur " + id + " n'est pas un élève");
        return s;
    }

    public Payment get(Long id) {
        return paymentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Paiement", id));
    }
}
