package com.nanya.school.sync;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface SyncNodeRepository extends JpaRepository<SyncNode, Integer> {
    List<SyncNode> findBySchoolIdOrderByNodeNumberAsc(Long schoolId);

    @Query("select coalesce(max(n.nodeNumber), 0) from SyncNode n")
    int maxNodeNumber();
}
