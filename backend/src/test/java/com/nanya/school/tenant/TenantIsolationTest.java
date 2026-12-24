package com.nanya.school.tenant;

import com.nanya.school.catalog.CourseRepository;
import com.nanya.school.finance.FinanceService;
import com.nanya.school.finance.PaymentRepository;
import com.nanya.school.school.SchoolRepository;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import com.nanya.school.user.UserService;
import com.nanya.school.user.dto.CreateUserRequest;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.common.exception.BadRequestException;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Deux écoles de démonstration (NANYA et L'Espoir) : aucune ne doit voir ni toucher les données de l'autre. */
@SpringBootTest
class TenantIsolationTest {

    @Autowired SchoolRepository schools;
    @Autowired UserRepository users;
    @Autowired CourseRepository courses;
    @Autowired PaymentRepository payments;
    @Autowired UserService userService;
    @Autowired FinanceService finance;

    private long nanya() {
        return schools.findByCodeIgnoreCase("nanya").orElseThrow().getId();
    }

    private long espoir() {
        return schools.findByCodeIgnoreCase("espoir").orElseThrow().getId();
    }

    @Test
    void eachSchoolSeesOnlyItsOwnData() {
        long nanya = nanya(), espoir = espoir();
        var nanyaEmails = TenantContext.callAs(nanya, () -> users.findAll().stream().map(User::getEmail).toList());
        var espoirEmails = TenantContext.callAs(espoir, () -> users.findAll().stream().map(User::getEmail).toList());
        assertThat(nanyaEmails).contains("eleve@nanya.school").noneMatch(e -> e.endsWith("@espoir.school"));
        assertThat(espoirEmails).contains("eleve@espoir.school").noneMatch(e -> e.endsWith("@nanya.school"));
        assertThat(nanyaEmails).doesNotContain("superadmin@nanya.school");

        assertThat(TenantContext.callAs(espoir, () -> courses.findAll()))
                .isNotEmpty().allMatch(c -> c.getSchoolId() == espoir);
        assertThat(TenantContext.callAs(espoir, () -> payments.findAll()))
                .isNotEmpty().allMatch(p -> p.getSchoolId() == espoir);
    }

    @Test
    void directAccessByIdToAnotherSchoolIsImpossible() {
        Long kofiId = TenantContext.callAs(nanya(), () -> users.findByEmailIgnoreCase("eleve@nanya.school")
                .orElseThrow().getId());
        assertThat(TenantContext.callAs(espoir(), () -> users.findById(kofiId))).isEmpty();
        User espoirAdmin = TenantContext.callAs(espoir(), () -> users.findByEmailIgnoreCase("admin@espoir.school")
                .orElseThrow());
        assertThatThrownBy(() -> TenantContext.callAs(espoir(), () -> finance.account(espoirAdmin, kofiId, null)))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void newDataBelongsToTheCurrentSchoolAndEmailsStayUniqueAcrossSchools() {
        User created = TenantContext.callAs(espoir(), () -> userService.create(new CreateUserRequest("Test", "Isolation",
                "test.isolation@espoir.school", "password123", null, Role.TEACHER, null, null, null)));
        assertThat(created.getSchoolId()).isEqualTo(espoir());
        assertThat(TenantContext.callAs(nanya(), () -> users.findById(created.getId()))).isEmpty();

        // Un email déjà pris dans une autre école est refusé (il sert d'identifiant de connexion).
        assertThatThrownBy(() -> TenantContext.callAs(espoir(), () -> userService.create(new CreateUserRequest("X", "Y",
                "eleve@nanya.school", "password123", null, Role.STUDENT, null, null, null))))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void currencyComesFromTheSchool() {
        assertThat(TenantContext.callAs(espoir(), () -> finance.currency())).isEqualTo("FCFA");
    }
}
