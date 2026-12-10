package com.nanya.school.admission;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RequiredDocumentRepository extends JpaRepository<RequiredDocument, Long> {
    List<RequiredDocument> findByActiveTrueOrderByPositionAscIdAsc();

    List<RequiredDocument> findAllByOrderByPositionAscIdAsc();
}
