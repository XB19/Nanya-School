package com.nanya.school.user;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    /**
     * L'email sert d'identifiant de connexion : il est unique sur toute la plateforme. Requête native, donc
     * volontairement non filtrée par école (un email pris dans une autre école est aussi refusé).
     */
    @Query(value = "select count(*) > 0 from users where lower(email) = lower(:email)", nativeQuery = true)
    boolean existsByEmailIgnoreCase(@Param("email") String email);

    /** Effectifs par école et par rôle (tableau de bord de la plateforme ; non filtré par école). */
    @Query(value = "select school_id, role, count(*) from users group by school_id, role", nativeQuery = true)
    List<Object[]> countBySchoolAndRole();

    List<User> findByRole(Role role);

    List<User> findByRoleAndLevelId(Role role, Long levelId);

    List<User> findBySchoolClassIdOrderByLastNameAscFirstNameAsc(Long schoolClassId);

    long countBySchoolClassId(Long schoolClassId);
}
