package com.nanya.school.config;

import com.nanya.school.admission.AdmissionService;
import com.nanya.school.admission.RequiredDocument;
import com.nanya.school.admission.RequiredDocumentRepository;
import com.nanya.school.admission.dto.AdmissionRequest;
import com.nanya.school.catalog.*;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.Term;
import com.nanya.school.evaluation.*;
import com.nanya.school.finance.*;
import com.nanya.school.schoollife.*;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.temporal.TemporalAdjusters;
import java.util.List;

/** Données de démonstration (profil dev). Mot de passe de tous les comptes : password123 */
@Slf4j
@Component
@RequiredArgsConstructor
@ConditionalOnProperty(name = "nanya.seed.enabled", havingValue = "true")
public class DataSeeder implements ApplicationRunner {

    private final UserRepository userRepository;
    private final LevelRepository levelRepository;
    private final SubjectRepository subjectRepository;
    private final CourseRepository courseRepository;
    private final AssessmentRepository assessmentRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final SchoolClassRepository classRepository;
    private final ScheduleSlotRepository slotRepository;
    private final AttendanceRecordRepository attendanceRepository;
    private final FeeScheduleRepository feeScheduleRepository;
    private final PaymentRepository paymentRepository;
    private final BankStatementLineRepository bankLineRepository;
    private final RequiredDocumentRepository requiredDocumentRepository;
    private final AdmissionService admissionService;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (userRepository.count() > 0) return;

        // Niveaux du CP1 à la Terminale
        String[][] levels = {
                {"CP1", "CP1", "PRIMAIRE"}, {"CP2", "CP2", "PRIMAIRE"}, {"CE1", "CE1", "PRIMAIRE"},
                {"CE2", "CE2", "PRIMAIRE"}, {"CM1", "CM1", "PRIMAIRE"}, {"CM2", "CM2", "PRIMAIRE"},
                {"6E", "6e", "COLLEGE"}, {"5E", "5e", "COLLEGE"}, {"4E", "4e", "COLLEGE"}, {"3E", "3e", "COLLEGE"},
                {"2ND", "Seconde", "LYCEE"}, {"1ER", "Première", "LYCEE"}, {"TLE", "Terminale", "LYCEE"}};
        for (int i = 0; i < levels.length; i++) {
            levelRepository.save(Level.builder().code(levels[i][0]).name(levels[i][1])
                    .cycle(Cycle.valueOf(levels[i][2])).position(i + 1).build());
        }

        Object[][] subjects = {
                {"MATH", "Mathématiques", 4.0}, {"FR", "Français", 4.0}, {"ANG", "Anglais", 2.0},
                {"HG", "Histoire-Géographie", 2.0}, {"SVT", "Sciences de la Vie et de la Terre", 2.0},
                {"PC", "Physique-Chimie", 3.0}, {"PHILO", "Philosophie", 2.0}, {"ECM", "Éducation civique", 1.0}};
        for (Object[] s : subjects) {
            subjectRepository.save(Subject.builder().code((String) s[0]).name((String) s[1])
                    .coefficient((Double) s[2]).build());
        }

        Level sixieme = levelRepository.findByCode("6E").orElseThrow();
        Subject math = subjectRepository.findByCode("MATH").orElseThrow();

        String pwd = passwordEncoder.encode("password123");
        userRepository.save(User.builder().firstName("Admin").lastName("Nanya").email("admin@nanya.school")
                .password(pwd).role(Role.ADMIN).build());
        User teacher = userRepository.save(User.builder().firstName("Awa").lastName("Diallo")
                .email("prof@nanya.school").password(pwd).role(Role.TEACHER).build());
        User student = userRepository.save(User.builder().firstName("Kofi").lastName("Mensah")
                .email("eleve@nanya.school").password(pwd).role(Role.STUDENT).level(sixieme).build());
        User parent = userRepository.save(User.builder().firstName("Ama").lastName("Mensah")
                .email("parent@nanya.school").password(pwd).role(Role.PARENT).build());
        parent.getChildren().add(student);
        student.getParents().add(parent);

        // Cours de démonstration
        Course course = Course.builder().title("Les fractions").description("Comprendre et manipuler les fractions.")
                .subject(math).level(sixieme).teacher(teacher).published(true).build();
        Lesson l1 = Lesson.builder().course(course).position(1).title("Qu'est-ce qu'une fraction ?")
                .summary("Numérateur, dénominateur et représentation.").durationMinutes(20)
                .content("""
                        Une fraction représente une partie d'un tout. Dans **3/4**, 3 est le *numérateur*
                        (le nombre de parts prises) et 4 le *dénominateur* (le nombre de parts égales du tout).
                        """).build();
        l1.getExercises().add(Exercise.builder().lesson(l1).title("Identifier").difficulty(Difficulty.FACILE)
                .statement("Dans la fraction 5/8, quel est le dénominateur ?")
                .hint("Le dénominateur est en bas.").solution("8").build());
        Lesson l2 = Lesson.builder().course(course).position(2).title("Fractions égales")
                .summary("Simplifier une fraction.").durationMinutes(25)
                .content("""
                        On obtient une fraction égale en multipliant ou divisant le numérateur et le dénominateur
                        par le même nombre non nul : 2/4 = 1/2.
                        """).build();
        course.getLessons().addAll(List.of(l1, l2));
        course.getResources().add(Resource.builder().course(course).title("Fiche mémo fractions")
                .type(ResourceType.LINK).url("https://example.org/fractions.pdf").build());
        courseRepository.save(course);

        // Quiz de démonstration
        Assessment quiz = Assessment.builder().course(course).author(teacher).title("Quiz : les fractions")
                .type(AssessmentType.QUIZ).durationMinutes(15).published(true).countsInGrades(true)
                .term(Term.TRIMESTRE_1).academicYear(AcademicYear.current()).build();
        Question q1 = Question.builder().assessment(quiz).position(1).type(QuestionType.SINGLE_CHOICE).points(2)
                .text("Quelle fraction est égale à 1/2 ?").explanation("2/4 = (1×2)/(2×2) = 1/2").build();
        q1.getChoices().addAll(List.of(
                Choice.builder().question(q1).text("2/4").correct(true).build(),
                Choice.builder().question(q1).text("2/3").correct(false).build(),
                Choice.builder().question(q1).text("1/4").correct(false).build()));
        Question q2 = Question.builder().assessment(quiz).position(2).type(QuestionType.SHORT_ANSWER).points(2)
                .text("Simplifie 6/8.").expectedAnswer("3/4").build();
        Question q3 = Question.builder().assessment(quiz).position(3).type(QuestionType.OPEN).points(1)
                .text("Explique avec tes mots ce qu'est un dénominateur.").build();
        quiz.getQuestions().addAll(List.of(q1, q2, q3));
        assessmentRepository.save(quiz);

        // Autres cours de 6e
        Object[][] more = {
                {"FR", "Le groupe nominal", "Identifier le nom, le déterminant et les expansions du nom.",
                        "Un **groupe nominal** est construit autour d'un nom : *le petit chat noir*."},
                {"SVT", "Le monde du vivant", "Caractéristiques des êtres vivants et classification.",
                        "Un être vivant **naît, se nourrit, respire, grandit, se reproduit et meurt**."},
                {"ANG", "Introducing yourself", "Se présenter et présenter quelqu'un en anglais.",
                        "- *Hello, my name is Kofi.*\n- *I am eleven years old.*"},
                {"HG", "Les premiers États", "Mésopotamie et Égypte : naissance de l'écriture et des États.",
                        "Vers 3300 av. J.-C., l'**écriture** apparaît en Mésopotamie."}};
        for (Object[] m : more) {
            Course c = Course.builder().title((String) m[1]).description((String) m[2])
                    .subject(subjectRepository.findByCode((String) m[0]).orElseThrow()).level(sixieme)
                    .teacher(teacher).published(true).build();
            c.getLessons().add(Lesson.builder().course(c).position(1).title((String) m[1]).durationMinutes(20)
                    .summary((String) m[2]).content((String) m[3]).build());
            courseRepository.save(c);
        }

        seedSchoolLife(pwd, teacher, student, parent, sixieme);

        notificationService.notify(student, NotificationType.INFO, "Bienvenue sur NANYA SCHOOL",
                "Découvre tes cours de 6e et commence par « Les fractions ».", "/courses");
        notificationService.notify(student, NotificationType.ASSESSMENT_AVAILABLE, "Nouvelle évaluation",
                "« Quiz : les fractions » en Mathématiques est disponible.", "/assessments/" + quiz.getId());
        notificationService.notify(parent, NotificationType.INFO, "Bienvenue dans l'espace parent",
                "Suivez la progression, les notes et les bulletins de Kofi.", "/children");

        log.info("Données de démo créées : admin@ / prof@ / eleve@ / parent@ / comptable@nanya.school (mot de passe : password123)");
    }

    /** Vie scolaire, finances et inscriptions. */
    private void seedSchoolLife(String pwd, User awa, User kofi, User ama, Level sixieme) {
        String year = AcademicYear.current();
        int y = Integer.parseInt(year.substring(0, 4));

        userRepository.save(User.builder().firstName("Edem").lastName("Kouassi").email("comptable@nanya.school")
                .password(pwd).role(Role.ACCOUNTANT).phone("+228 90 00 00 04").build());
        User komi = userRepository.save(User.builder().firstName("Komi").lastName("Agbeko")
                .email("prof2@nanya.school").password(pwd).role(Role.TEACHER).build());
        ama.setPhone("+228 90 11 22 33");

        // Classes
        SchoolClass sixA = classRepository.save(SchoolClass.builder().name("6e A").level(sixieme).academicYear(year)
                .room("Salle 12").mainTeacher(awa).capacity(40).build());
        classRepository.save(SchoolClass.builder().name("6e B").level(sixieme).academicYear(year)
                .room("Salle 13").mainTeacher(komi).capacity(40).build());
        User afi = userRepository.save(User.builder().firstName("Afi").lastName("Lawson").email("afi.lawson@eleve.nanya.school")
                .password(pwd).role(Role.STUDENT).level(sixieme).schoolClass(sixA).build());
        User mawuli = userRepository.save(User.builder().firstName("Mawuli").lastName("Dossou")
                .email("mawuli.dossou@eleve.nanya.school").password(pwd).role(Role.STUDENT).level(sixieme)
                .schoolClass(sixA).build());
        kofi.setSchoolClass(sixA);

        // Emploi du temps de la 6e A
        Object[][] week = {
                {DayOfWeek.MONDAY, "MATH", "FR", "SVT"}, {DayOfWeek.TUESDAY, "ANG", "MATH", "HG"},
                {DayOfWeek.WEDNESDAY, "FR", "PC", null}, {DayOfWeek.THURSDAY, "MATH", "ANG", "FR"},
                {DayOfWeek.FRIDAY, "HG", "SVT", "ECM"}};
        LocalTime[][] hours = {{LocalTime.of(7, 30), LocalTime.of(9, 30)}, {LocalTime.of(9, 45), LocalTime.of(11, 45)},
                {LocalTime.of(14, 0), LocalTime.of(16, 0)}};
        List<String> awaSubjects = List.of("MATH", "PC", "SVT");
        ScheduleSlot mondayMath = null, tuesdayEnglish = null, tuesdayHistory = null;
        for (Object[] day : week) {
            for (int i = 0; i < 3; i++) {
                String code = (String) day[i + 1];
                if (code == null) continue;
                ScheduleSlot slot = slotRepository.save(ScheduleSlot.builder().schoolClass(sixA)
                        .subject(subjectRepository.findByCode(code).orElseThrow())
                        .teacher(awaSubjects.contains(code) ? awa : komi).dayOfWeek((DayOfWeek) day[0])
                        .startTime(hours[i][0]).endTime(hours[i][1]).build());
                if (day[0] == DayOfWeek.MONDAY && code.equals("MATH")) mondayMath = slot;
                if (day[0] == DayOfWeek.TUESDAY && code.equals("ANG")) tuesdayEnglish = slot;
                if (day[0] == DayOfWeek.TUESDAY && code.equals("HG")) tuesdayHistory = slot;
            }
        }
        slotRepository.save(ScheduleSlot.builder().schoolClass(sixA).subject(subjectRepository.findByCode("MATH").orElseThrow())
                .teacher(awa).dayOfWeek(DayOfWeek.SATURDAY).startTime(LocalTime.of(8, 0)).endTime(LocalTime.of(10, 0))
                .room("Salle informatique").build());

        // Quelques présences passées
        LocalDate lastMonday = LocalDate.now().with(TemporalAdjusters.previous(DayOfWeek.MONDAY));
        LocalDate lastTuesday = LocalDate.now().with(TemporalAdjusters.previous(DayOfWeek.TUESDAY));
        for (User st : List.of(kofi, afi, mawuli)) {
            attendanceRepository.save(AttendanceRecord.builder().slot(mondayMath).date(lastMonday).person(st)
                    .status(st == kofi ? AttendanceStatus.ABSENT : AttendanceStatus.PRESENT).recordedBy(awa).build());
            attendanceRepository.save(AttendanceRecord.builder().slot(tuesdayEnglish).date(lastTuesday).person(st)
                    .status(st == afi ? AttendanceStatus.RETARD : AttendanceStatus.PRESENT)
                    .comment(st == afi ? "Arrivée à 7h50" : null).recordedBy(komi).build());
        }
        attendanceRepository.save(AttendanceRecord.builder().slot(mondayMath).date(lastMonday).person(awa)
                .status(AttendanceStatus.PRESENT).recordedBy(awa).build());
        attendanceRepository.save(AttendanceRecord.builder().slot(tuesdayEnglish).date(lastTuesday).person(komi)
                .status(AttendanceStatus.PRESENT).recordedBy(komi).build());
        attendanceRepository.save(AttendanceRecord.builder().slot(tuesdayHistory).date(lastTuesday).person(komi)
                .status(AttendanceStatus.ABSENT).comment("Absence non prévenue").build());

        // Barèmes : 3 tranches (50 %, 33 %, 17 %) par cycle
        for (Level level : levelRepository.findAllByOrderByPositionAsc()) {
            long total = switch (level.getCycle()) {
                case PRIMAIRE -> 150_000;
                case COLLEGE -> 300_000;
                case LYCEE -> 450_000;
            };
            FeeSchedule fs = FeeSchedule.builder().label("Frais de scolarité " + level.getName()).level(level)
                    .academicYear(year).totalAmount(total).decisionReference("Décision n° " + y + "-014 du 01/07/" + y).build();
            long t1 = total / 2, t2 = total / 3;
            fs.getInstallments().addAll(List.of(
                    FeeInstallment.builder().schedule(fs).position(1).label("1re tranche (inscription)").amount(t1)
                            .dueDate(LocalDate.of(y, 10, 15)).build(),
                    FeeInstallment.builder().schedule(fs).position(2).label("2e tranche").amount(t2)
                            .dueDate(LocalDate.of(y + 1, 1, 15)).build(),
                    FeeInstallment.builder().schedule(fs).position(3).label("3e tranche").amount(total - t1 - t2)
                            .dueDate(LocalDate.of(y + 1, 3, 31)).build()));
            feeScheduleRepository.save(fs);
        }

        // Paiements
        payment(kofi, year, 100_000, PaymentMethod.BANQUE, "BRD-11025", LocalDate.of(y, 10, 2), "Ama Mensah",
                PaymentStatus.VALIDE, PaymentSource.GUICHET, ama);
        payment(kofi, year, 50_000, PaymentMethod.MOBILE_MONEY, "MM-78812345", LocalDate.now().minusDays(2),
                "Ama Mensah", PaymentStatus.EN_ATTENTE, PaymentSource.EN_LIGNE, ama);
        payment(afi, year, 150_000, PaymentMethod.CAISSE, null, LocalDate.of(y, 9, 20), "M. Lawson",
                PaymentStatus.VALIDE, PaymentSource.GUICHET, null);
        payment(afi, year, 100_000, PaymentMethod.VIREMENT, "VIR-55410", LocalDate.of(y, 11, 28), "M. Lawson",
                PaymentStatus.VALIDE, PaymentSource.GUICHET, null);
        payment(mawuli, year, 75_000, PaymentMethod.BANQUE, "BRD-40977", LocalDate.now().minusDays(12), "Dossou Kodjo",
                PaymentStatus.EN_ATTENTE, PaymentSource.GUICHET, null);
        bankLineRepository.save(BankStatementLine.builder().batch("Relevé de démonstration")
                .operationDate(LocalDate.now().minusDays(5)).reference("BRD-99871").referenceKey("BRD99871")
                .amount(60_000).label("VERSEMENT ESPECES AGENCE CENTRE").issue("Aucun paiement déclaré avec cette référence")
                .build());

        // Inscriptions
        String[][] docs = {{"Acte de naissance", "true"}, {"Bulletins de l'année précédente", "true"},
                {"Certificat de scolarité / exeat", "true"}, {"2 photos d'identité", "true"},
                {"Carnet de vaccination", "false"}};
        for (int i = 0; i < docs.length; i++) {
            requiredDocumentRepository.save(RequiredDocument.builder().label(docs[i][0])
                    .mandatory(Boolean.parseBoolean(docs[i][1])).position(i + 1).build());
        }
        List<Long> docIds = requiredDocumentRepository.findByActiveTrueOrderByPositionAscIdAsc().stream()
                .map(RequiredDocument::getId).toList();
        Long cm1 = levelRepository.findByCode("CM1").orElseThrow().getId();
        Long second = levelRepository.findByCode("2ND").orElseThrow().getId();
        var yao = admissionService.submit(new AdmissionRequest(cm1, "Yao", "Mensah", LocalDate.of(y - 9, 4, 12), "M",
                "EPP Bè-Kpota", "Ama", "Mensah", "parent@nanya.school", "+228 90 11 22 33", "Mère", year), "GUICHET");
        admissionService.updateDocuments(yao.id(), docIds.subList(0, 2));
        var esi = admissionService.submit(new AdmissionRequest(sixieme.getId(), "Esi", "Amouzou",
                LocalDate.of(y - 11, 2, 3), "F", "EPP Tokoin", "Koffi", "Amouzou", "koffi.amouzou@example.com",
                "+228 91 23 45 67", "Père", year), "EN_LIGNE");
        admissionService.updateDocuments(esi.id(), docIds.subList(0, 4));
        admissionService.submit(new AdmissionRequest(second, "Kossi", "Ahadji", LocalDate.of(y - 15, 8, 30), "M",
                "CEG Nyékonakpoè", "Akossiwa", "Ahadji", "akossiwa.ahadji@example.com", "+228 92 34 56 78", "Mère", year),
                "EN_LIGNE");
    }

    private void payment(User student, String year, long amount, PaymentMethod method, String ref, LocalDate date,
                         String payer, PaymentStatus status, PaymentSource source, User declaredBy) {
        Payment p = paymentRepository.save(Payment.builder().student(student).academicYear(year).amount(amount)
                .method(method).reference(ref).referenceKey(FinanceService.referenceKey(ref)).paymentDate(date)
                .payerName(payer).status(status).source(source).declaredBy(declaredBy).build());
        if (status == PaymentStatus.VALIDE) {
            p.setValidatedAt(Instant.now());
            p.setReceiptNumber(String.format("REC-%s-%06d", year.substring(0, 4), p.getId()));
        }
    }
}
