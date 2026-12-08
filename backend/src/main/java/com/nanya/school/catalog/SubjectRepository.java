package com.nanya.school.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SubjectRepository extends JpaRepository<Subject, Long> {
    List<Subject> findAllByOrderByNameAsc();

    Optional<Subject> findByCode(String code);

    boolean existsByCode(String code);
}
