package com.nanya.school.admission;

import com.nanya.school.admission.dto.*;
import com.nanya.school.catalog.LevelRepository;
import com.nanya.school.common.AcademicYear;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.school.SchoolService;
import com.nanya.school.schoollife.SchoolClassRepository;
import com.nanya.school.sync.SyncSettings;
import com.nanya.school.schoollife.SchoolLifeService;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.text.Normalizer;
import java.time.Instant;
import java.util.*;

/** Inscriptions : dépôt en ligne, vérification des pièces, admission (création des comptes) ou refus. */
@Service
@RequiredArgsConstructor
@Transactional
public class AdmissionService {

    private static final String PWD_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    private static final SecureRandom RANDOM = new SecureRandom();

    private final AdmissionApplicationRepository repository;
    private final RequiredDocumentRepository documentRepository;
    private final LevelRepository levelRepository;
    private final SchoolClassRepository classRepository;
    private final SchoolLifeService schoolLifeService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final NotificationService notificationService;
    private final SchoolService schoolService;
    private final SyncSettings syncSettings;

    // ------------------------------------------------------------ Pièces demandées

    @Transactional(readOnly = true)
    public List<RequiredDocumentDto> requiredDocuments(boolean activeOnly) {
        var list = activeOnly ? documentRepository.findByActiveTrueOrderByPositionAscIdAsc()
                : documentRepository.findAllByOrderByPositionAscIdAsc();
        return list.stream().map(RequiredDocumentDto::from).toList();
    }

    /** Pièces habituelles, proposées à une école nouvellement créée (modifiables ensuite). */
    public void createDefaultDocuments() {
        if (documentRepository.count() > 0) return;
        String[][] docs = {{"Acte de naissance", "true"}, {"Bulletins de l'année précédente", "true"},
                {"Certificat de scolarité / exeat", "true"}, {"2 photos d'identité", "true"},
                {"Carnet de vaccination", "false"}};
        for (int i = 0; i < docs.length; i++) {
            documentRepository.save(RequiredDocument.builder().label(docs[i][0])
                    .mandatory(Boolean.parseBoolean(docs[i][1])).position(i + 1).build());
        }
    }

    public RequiredDocumentDto saveDocument(Long id, RequiredDocumentDto dto) {
        RequiredDocument d = id == null ? new RequiredDocument()
                : documentRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Pièce", id));
        d.setLabel(dto.label().trim());
        d.setDescription(dto.description());
        d.setMandatory(dto.mandatory());
        d.setActive(dto.active());
        d.setPosition(dto.position());
        return RequiredDocumentDto.from(documentRepository.save(d));
    }

    // ------------------------------------------------------------------- Dossiers

    /** Dépôt d'un dossier (en ligne par la famille, ou au guichet par l'administration). */
    public AdmissionDto submit(AdmissionRequest req, String channel) {
        String year = AcademicYear.orCurrent(req.academicYear());
        AdmissionApplication a = AdmissionApplication.builder()
                .reference(nextReference(year))
                .academicYear(year)
                .level(levelRepository.findById(req.levelId())
                        .orElseThrow(() -> new ResourceNotFoundException("Niveau", req.levelId())))
                .studentFirstName(clean(req.studentFirstName()))
                .studentLastName(clean(req.studentLastName()))
                .birthDate(req.birthDate())
                .gender(req.gender())
                .previousSchool(req.previousSchool())
                .guardianFirstName(clean(req.guardianFirstName()))
                .guardianLastName(clean(req.guardianLastName()))
                .guardianEmail(req.guardianEmail().trim().toLowerCase())
                .guardianPhone(req.guardianPhone().trim())
                .guardianRelation(req.guardianRelation())
                .channel(channel)
                .build();
        documentRepository.findByActiveTrueOrderByPositionAscIdAsc().forEach(d -> a.getDocuments().add(
                AdmissionDocument.builder().documentId(d.getId()).label(d.getLabel())
                        .mandatory(d.isMandatory()).provided(false).build()));
        AdmissionDto dto = AdmissionDto.from(repository.save(a));
        userRepository.findByRole(Role.ADMIN).forEach(admin -> notificationService.notify(admin,
                NotificationType.ADMISSION, "Nouvelle demande d'inscription",
                a.getStudentFullName() + " (" + a.getLevel().getName() + ") - dossier " + a.getReference(),
                "/admissions/" + a.getId()));
        return dto;
    }

    /** Suivi public : la référence ET l'email du responsable doivent correspondre. */
    @Transactional(readOnly = true)
    public AdmissionTrackingDto track(String reference, String email) {
        return repository.findByReferenceIgnoreCase(reference.trim())
                .filter(a -> a.getGuardianEmail().equalsIgnoreCase(email.trim()))
                .map(AdmissionTrackingDto::from)
                .orElseThrow(() -> new ResourceNotFoundException("Aucun dossier ne correspond à cette référence et cet email"));
    }

    @Transactional(readOnly = true)
    public List<AdmissionDto> list(String academicYear, AdmissionStatus status) {
        return repository.findByAcademicYearOrderByCreatedAtDesc(AcademicYear.orCurrent(academicYear)).stream()
                .filter(a -> status == null || a.getStatus() == status)
                .map(AdmissionDto::from).toList();
    }

    @Transactional(readOnly = true)
    public AdmissionDto detail(Long id) {
        return AdmissionDto.from(get(id));
    }

    /** Coche les pièces reçues et vérifiées ; le statut passe à COMPLET ou INCOMPLET. */
    public AdmissionDto updateDocuments(Long id, Collection<Long> providedDocumentIds) {
        AdmissionApplication a = get(id);
        checkOpen(a);
        Set<Long> provided = new HashSet<>(providedDocumentIds);
        a.getDocuments().forEach(d -> d.setProvided(provided.contains(d.getDocumentId())));
        boolean complete = a.getDocuments().stream().allMatch(d -> !d.isMandatory() || d.isProvided());
        a.setStatus(complete ? AdmissionStatus.COMPLET : AdmissionStatus.INCOMPLET);
        return AdmissionDto.from(a);
    }

    public AdmissionDto updateNotes(Long id, String notes) {
        AdmissionApplication a = get(id);
        a.setNotes(notes);
        return AdmissionDto.from(a);
    }

    /** Admission : crée le compte élève, le compte parent (ou rattache un parent existant), affecte la classe. */
    public AdmitResult admit(User staff, Long id, AdmitRequest req) {
        AdmissionApplication a = get(id);
        if (a.getStatus() != AdmissionStatus.COMPLET) {
            throw new BadRequestException("Le dossier doit être complet (toutes les pièces obligatoires vérifiées) avant l'admission");
        }
        if (req.schoolClassId() != null) {
            var c = classRepository.findById(req.schoolClassId())
                    .orElseThrow(() -> new ResourceNotFoundException("Classe", req.schoolClassId()));
            if (!c.getLevel().getId().equals(a.getLevel().getId())) {
                throw new BadRequestException("La classe " + c.getName() + " n'est pas du niveau " + a.getLevel().getName());
            }
        }

        // Compte élève
        String studentEmail = req.studentEmail() != null && !req.studentEmail().isBlank()
                ? req.studentEmail().trim().toLowerCase() : generateStudentEmail(a);
        if (userRepository.existsByEmailIgnoreCase(studentEmail)) {
            throw new BadRequestException("Un compte existe déjà avec l'email " + studentEmail);
        }
        String studentPassword = randomPassword();
        User student = userRepository.save(User.builder()
                .firstName(a.getStudentFirstName()).lastName(a.getStudentLastName())
                .email(studentEmail).password(passwordEncoder.encode(studentPassword))
                .role(Role.STUDENT).birthDate(a.getBirthDate()).level(a.getLevel()).build());
        if (req.schoolClassId() != null) schoolLifeService.assignStudent(req.schoolClassId(), student.getId());

        // Compte parent
        String parentPassword = null;
        User parent = userRepository.findByEmailIgnoreCase(a.getGuardianEmail()).orElse(null);
        boolean existed = parent != null;
        if (parent != null && parent.getRole() != Role.PARENT) {
            throw new BadRequestException("L'email du responsable (" + a.getGuardianEmail()
                    + ") est déjà utilisé par un compte qui n'est pas un compte parent");
        }
        if (parent == null && userRepository.existsByEmailIgnoreCase(a.getGuardianEmail())) {
            throw new BadRequestException("L'email du responsable (" + a.getGuardianEmail()
                    + ") est déjà utilisé dans un autre établissement : indiquez une autre adresse");
        }
        if (parent == null) {
            parentPassword = randomPassword();
            parent = userRepository.save(User.builder()
                    .firstName(a.getGuardianFirstName()).lastName(a.getGuardianLastName())
                    .email(a.getGuardianEmail()).phone(a.getGuardianPhone())
                    .password(passwordEncoder.encode(parentPassword)).role(Role.PARENT).build());
        }
        parent.getChildren().add(student);
        student.getParents().add(parent);

        a.setStudent(student);
        a.setStatus(AdmissionStatus.ADMIS);
        a.setProcessedBy(staff);
        a.setProcessedAt(Instant.now());

        notificationService.notify(student, NotificationType.INFO, "Bienvenue sur NANYA SCHOOL",
                "Ton inscription en " + a.getLevel().getName() + " est validée.", "/");
        notificationService.notify(parent, NotificationType.ADMISSION, "Inscription validée",
                "L'inscription de " + a.getStudentFullName() + " en " + a.getLevel().getName()
                        + " est validée (dossier " + a.getReference() + ").", "/children/" + student.getId());

        return new AdmitResult(AdmissionDto.from(a), student.getId(), studentEmail, studentPassword, parent.getId(),
                parent.getEmail(), parentPassword, existed);
    }

    public AdmissionDto reject(User staff, Long id, String reason) {
        AdmissionApplication a = get(id);
        checkOpen(a);
        if (reason == null || reason.isBlank()) throw new BadRequestException("Indiquez le motif du refus");
        a.setStatus(AdmissionStatus.REFUSE);
        a.setRejectionReason(reason.trim());
        a.setProcessedBy(staff);
        a.setProcessedAt(Instant.now());
        return AdmissionDto.from(a);
    }

    // -------------------------------------------------------------------- Interne

    private AdmissionApplication get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Dossier", id));
    }

    private void checkOpen(AdmissionApplication a) {
        if (a.getStatus() == AdmissionStatus.ADMIS || a.getStatus() == AdmissionStatus.REFUSE) {
            throw new BadRequestException("Ce dossier est déjà clôturé");
        }
    }

    private String nextReference(String year) {
        long n = repository.countByAcademicYear(year) + 1;
        // Serveur local : son numéro figure dans la référence (INS-2026-L1-0004), pour ne jamais réutiliser
        // une référence attribuée en même temps sur la plateforme.
        String prefix = "INS-" + year.substring(0, 4) + (syncSettings.isLocal() ? "-L" + syncSettings.nodeId() : "");
        String ref;
        do {
            ref = String.format("%s-%04d", prefix, n++);
        } while (repository.findByReferenceIgnoreCase(ref).isPresent());
        return ref;
    }

    private String generateStudentEmail(AdmissionApplication a) {
        String studentEmailDomain = schoolService.current().getStudentEmailDomain();
        String base = slug(a.getStudentFirstName()) + "." + slug(a.getStudentLastName());
        String email = base + "@" + studentEmailDomain;
        for (int i = 2; userRepository.existsByEmailIgnoreCase(email); i++) {
            email = base + i + "@" + studentEmailDomain;
        }
        return email;
    }

    private static String slug(String s) {
        String n = Normalizer.normalize(s, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        n = n.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]+", "-").replaceAll("^-|-$", "");
        return n.isEmpty() ? "eleve" : n;
    }

    private static String randomPassword() {
        StringBuilder sb = new StringBuilder(10);
        for (int i = 0; i < 10; i++) sb.append(PWD_CHARS.charAt(RANDOM.nextInt(PWD_CHARS.length())));
        return sb.toString();
    }

    private static String clean(String s) {
        return s.trim().replaceAll("\\s+", " ");
    }
}
