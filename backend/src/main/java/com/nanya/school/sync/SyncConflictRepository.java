package com.nanya.school.sync;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface SyncConflictRepository extends JpaRepository<SyncConflict, Long> {
    List<SyncConflict> findTop50BySchoolIdOrderByOccurredAtDesc(Long schoolId);

    long countBySchoolId(Long schoolId);
}
