package com.nanya.school.school;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.school.dto.*;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.Role;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
@Transactional
public class SchoolService {

    private final SchoolRepository repository;
    private final UserRepository userRepository;

    @Value("${nanya.finance.currency:FCFA}")
    private String defaultCurrency;

    // ------------------------------------------------------------ École courante

    /** École de l'utilisateur connecté (ou fixée par TenantContext). */
    @Transactional(readOnly = true)
    public School current() {
        long id = TenantContext.current();
        if (id == TenantContext.ROOT || id == TenantContext.NONE) {
            throw new ResourceNotFoundException("Aucun établissement associé à ce compte");
        }
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("École", id));
    }

    @Transactional(readOnly = true)
    public SchoolDto currentDto() {
        return toDto(current());
    }

    @Transactional(readOnly = true)
    public SchoolDto toDto(School s) {
        return SchoolDto.from(s, repository.hasFinancialData(s.getId()));
    }

    @Transactional(readOnly = true)
    public String currentCurrency() {
        return current().getCurrency();
    }

    public SchoolDto updateCurrent(SchoolRequest req) {
        School s = current();
        apply(s, req.name(), req.city(), req.address(), req.phone(), req.email(), req.currency(), req.studentEmailDomain());
        return toDto(s);
    }

    // ------------------------------------------------------------------- Public

    @Transactional(readOnly = true)
    public List<PublicSchoolDto> publicList() {
        return repository.findByActiveTrueOrderByNameAsc().stream().map(PublicSchoolDto::from).toList();
    }

    /** École active désignée par son code (liens publics d'inscription). */
    @Transactional(readOnly = true)
    public School activeByCode(String code) {
        if (code == null || code.isBlank()) throw new BadRequestException("Choisissez un établissement");
        return repository.findByCodeIgnoreCase(code.trim())
                .filter(School::isActive)
                .orElseThrow(() -> new ResourceNotFoundException("Établissement introuvable : " + code));
    }

    @Transactional(readOnly = true)
    public boolean isActive(Long schoolId) {
        return schoolId != null && repository.findById(schoolId).map(School::isActive).orElse(false);
    }

    // --------------------------------------------------------------- Plateforme

    @Transactional(readOnly = true)
    public List<SchoolOverviewDto> overview() {
        Map<Long, Map<Role, Long>> counts = new HashMap<>();
        for (Object[] row : userRepository.countBySchoolAndRole()) {
            long schoolId = ((Number) row[0]).longValue();
            Role role = Role.valueOf((String) row[1]);
            counts.computeIfAbsent(schoolId, k -> new HashMap<>()).put(role, ((Number) row[2]).longValue());
        }
        return repository.findAllByOrderByNameAsc().stream().map(s -> {
            Map<Role, Long> c = counts.getOrDefault(s.getId(), Map.of());
            return new SchoolOverviewDto(toDto(s), c.getOrDefault(Role.STUDENT, 0L),
                    c.getOrDefault(Role.TEACHER, 0L), c.getOrDefault(Role.PARENT, 0L),
                    c.getOrDefault(Role.ADMIN, 0L) + c.getOrDefault(Role.ACCOUNTANT, 0L));
        }).toList();
    }

    /** Crée l'école seule ; le compte administrateur est créé ensuite dans le contexte de la nouvelle école. */
    public School create(CreateSchoolRequest req) {
        String code = req.code().trim().toLowerCase();
        if (repository.existsByCodeIgnoreCase(code)) {
            throw new BadRequestException("Le code « " + code + " » est déjà utilisé par une autre école");
        }
        if (userRepository.existsByEmailIgnoreCase(req.adminEmail())) {
            throw new BadRequestException("Un compte existe déjà avec l'email " + req.adminEmail());
        }
        School s = School.builder().code(code).build();
        apply(s, req.name(), req.city(), req.address(), req.phone(), req.email(),
                blank(req.currency()) ? defaultCurrency : req.currency(),
                blank(req.studentEmailDomain()) ? "eleve." + code + ".school" : req.studentEmailDomain());
        return repository.save(s);
    }

    public SchoolDto update(Long id, SchoolRequest req) {
        School s = get(id);
        apply(s, req.name(), req.city(), req.address(), req.phone(), req.email(), req.currency(), req.studentEmailDomain());
        return toDto(s);
    }

    public SchoolDto setActive(Long id, boolean active) {
        School s = get(id);
        s.setActive(active);
        return toDto(s);
    }

    @Transactional(readOnly = true)
    public List<School> all() {
        return repository.findAllByOrderByNameAsc();
    }

    private School get(Long id) {
        return repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("École", id));
    }

    private static void apply(School s, String name, String city, String address, String phone, String email,
                              String currency, String domain) {
        s.setName(name.trim());
        s.setCity(trim(city));
        s.setAddress(trim(address));
        s.setPhone(trim(phone));
        s.setEmail(trim(email));
        if (!Currencies.isSupported(currency)) {
            throw new BadRequestException("Monnaie non prise en charge : " + currency);
        }
        s.setCurrency(currency.trim());
        s.setStudentEmailDomain(domain.trim().toLowerCase().replaceFirst("^@", ""));
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }

    private static String trim(String s) {
        return blank(s) ? null : s.trim();
    }
}
