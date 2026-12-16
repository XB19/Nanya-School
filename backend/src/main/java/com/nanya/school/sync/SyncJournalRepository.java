package com.nanya.school.sync;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SyncJournalRepository extends JpaRepository<SyncJournalEntry, Long> {

    /** Pour la plateforme : modifications de l'école (et données communes) qui ne viennent pas du demandeur. */
    @Query("""
            select j from SyncJournalEntry j
            where j.seq > :cursor and (j.schoolId = :schoolId or j.schoolId is null) and j.originNode <> :requester
            order by j.seq""")
    List<SyncJournalEntry> forNode(@Param("schoolId") Long schoolId, @Param("cursor") long cursor,
                                   @Param("requester") int requester, Pageable page);

    /** Pour un serveur local : ses propres modifications, à envoyer à la plateforme. */
    @Query("""
            select j from SyncJournalEntry j
            where j.seq > :cursor and j.schoolId = :schoolId and j.originNode = :origin
            order by j.seq""")
    List<SyncJournalEntry> ownChanges(@Param("schoolId") Long schoolId, @Param("cursor") long cursor,
                                      @Param("origin") int origin, Pageable page);

    @Query("select count(j) from SyncJournalEntry j where j.seq > :cursor and j.schoolId = :schoolId and j.originNode = :origin")
    long countOwnChanges(@Param("schoolId") Long schoolId, @Param("cursor") long cursor, @Param("origin") int origin);

    @Query("select coalesce(max(j.seq), 0) from SyncJournalEntry j")
    long maxSeq();
}
