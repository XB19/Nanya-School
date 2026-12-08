package com.nanya.school.config;

import com.nanya.school.catalog.*;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.Term;
import com.nanya.school.evaluation.*;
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

        notificationService.notify(student, NotificationType.INFO, "Bienvenue sur NANYA SCHOOL",
                "Découvre tes cours de 6e et commence par « Les fractions ».", "/courses");
        notificationService.notify(student, NotificationType.ASSESSMENT_AVAILABLE, "Nouvelle évaluation",
                "« Quiz : les fractions » en Mathématiques est disponible.", "/assessments/" + quiz.getId());
        notificationService.notify(parent, NotificationType.INFO, "Bienvenue dans l'espace parent",
                "Suivez la progression, les notes et les bulletins de Kofi.", "/children");

        log.info("Données de démo créées : admin@ / prof@ / eleve@ / parent@nanya.school (mot de passe : password123)");
    }
}
