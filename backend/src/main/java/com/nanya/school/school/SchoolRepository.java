package com.nanya.school.school;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface SchoolRepository extends JpaRepository<School, Long> {
    Optional<School> findByCodeIgnoreCase(String code);

    boolean existsByCodeIgnoreCase(String code);

    List<School> findAllByOrderByNameAsc();

    List<School> findByActiveTrueOrderByNameAsc();

    /** Barèmes ou paiements déjà saisis pour cette école (requête native : vaut aussi pour la plateforme). */
    @Query(value = "select (select count(*) from payments where school_id = :id)"
            + " + (select count(*) from fee_schedules where school_id = :id) > 0", nativeQuery = true)
    boolean hasFinancialData(@Param("id") Long id);
}
