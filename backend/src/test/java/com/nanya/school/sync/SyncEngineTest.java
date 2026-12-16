package com.nanya.school.sync;

import com.nanya.school.catalog.CourseRepository;
import com.nanya.school.school.SchoolRepository;
import com.nanya.school.schoollife.SchoolClassRepository;
import com.nanya.school.sync.dto.SyncBatch;
import com.nanya.school.sync.dto.SyncRecord;
import com.nanya.school.tenant.TenantContext;
import com.nanya.school.user.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import tools.jackson.databind.json.JsonMapper;
import tools.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/** Moteur de synchronisation : export, application des lots reçus, conflits et suppressions. */
@SpringBootTest
class SyncEngineTest {

    @Autowired SyncService service;
    @Autowired SyncApplier applier;
    @Autowired SyncJournalRepository journal;
    @Autowired SchoolRepository schools;
    @Autowired CourseRepository courses;
    @Autowired SchoolClassRepository classes;
    @Autowired UserRepository users;
    @Autowired JsonMapper json;

    private long espoir() {
        return schools.findByCodeIgnoreCase("espoir").orElseThrow().getId();
    }

    /** Lot transmis « par le réseau » (sérialisé puis relu). */
    private SyncBatch overTheWire(SyncBatch b) {
        return json.readValue(json.writeValueAsString(b), SyncBatch.class);
    }

    @Test
    void idsAreTaggedWithTheServerNumberAndChangesAreJournaled() {
        assertThat(espoir() % NodeIdGenerator.MAX_NODES).isZero(); // plateforme = serveur 0
        assertThat(journal.maxSeq()).isPositive();
    }

    @Test
    void snapshotContainsOnlyTheSchoolAndCommonData() {
        long espoir = espoir();
        SyncBatch snap = overTheWire(TenantContext.callAs(espoir, () -> service.snapshot(espoir)));
        assertThat(snap.records()).anyMatch(r -> r.type().equals("Level"))
                .anyMatch(r -> r.type().equals("School") && r.id() == espoir)
                .noneMatch(r -> r.type().equals("School") && r.id() != espoir)
                .filteredOn(r -> r.schoolId() != null && !r.type().equals("School"))
                .allMatch(r -> r.schoolId() == espoir);
        assertThat(snap.records()).filteredOn(r -> r.type().equals("User"))
                .extracting(r -> r.data().get("email").asString())
                .contains("eleve@espoir.school").doesNotContain("eleve@nanya.school", "superadmin@nanya.school");
    }

    @Test
    void receivedChangesAreAppliedNewestWinsAndOrderDoesNotMatter() {
        long espoir = espoir();
        var course = TenantContext.callAs(espoir, () -> courses.findAll().get(0));
        SyncRecord original = TenantContext.callAs(espoir, () -> overTheWire(service.snapshot(espoir))).records().stream()
                .filter(r -> r.type().equals("Course") && r.id().equals(course.getId())).findFirst().orElseThrow();

        // Modification plus récente venue du serveur local n° 7 : appliquée
        ObjectNode newer = (ObjectNode) original.data().deepCopy();
        newer.put("title", "Titre modifié hors ligne");
        newer.put("updatedAt", Instant.now().plusSeconds(60).toString());
        applier.apply(espoir, 7, List.of(new SyncRecord("Course", course.getId(), espoir, false, newer)), "test");
        assertThat(TenantContext.callAs(espoir, () -> courses.findById(course.getId()).orElseThrow().getTitle()))
                .isEqualTo("Titre modifié hors ligne");

        // Modification plus ancienne : ignorée (la plus récente l'emporte)
        ObjectNode older = (ObjectNode) original.data().deepCopy();
        older.put("title", "Ancien titre");
        older.put("updatedAt", Instant.parse("2020-01-01T00:00:00Z").toString());
        var r = applier.apply(espoir, 7, List.of(new SyncRecord("Course", course.getId(), espoir, false, older)), "test");
        assertThat(r.skipped()).isEqualTo(1);
        assertThat(TenantContext.callAs(espoir, () -> courses.findById(course.getId()).orElseThrow().getTitle()))
                .isEqualTo("Titre modifié hors ligne");

        // Nouvelle classe + nouvel élève de cette classe créés hors ligne, reçus dans le désordre
        SyncRecord classRec = TenantContext.callAs(espoir, () -> overTheWire(service.snapshot(espoir))).records().stream()
                .filter(x -> x.type().equals("SchoolClass")).findFirst().orElseThrow();
        long newClassId = 991007, newStudentId = 992007; // identifiants du serveur n° 7
        ObjectNode cls = (ObjectNode) classRec.data().deepCopy();
        cls.put("name", "Tle B");
        SyncRecord studentRec = TenantContext.callAs(espoir, () -> overTheWire(service.snapshot(espoir))).records().stream()
                .filter(x -> x.type().equals("User") && x.data().get("email").asString().equals("eleve@espoir.school"))
                .findFirst().orElseThrow();
        ObjectNode st = (ObjectNode) studentRec.data().deepCopy();
        st.put("email", "nouvel.eleve@espoir.school");
        st.put("schoolClass", newClassId);
        st.putArray("children");
        var result = applier.apply(espoir, 7, List.of(
                new SyncRecord("User", newStudentId, espoir, false, st),
                new SyncRecord("SchoolClass", newClassId, espoir, false, cls)), "test");
        assertThat(result.conflicts()).isEmpty();
        var created = TenantContext.callAs(espoir, () -> users.findById(newStudentId).orElseThrow());
        assertThat(created.getSchoolId()).isEqualTo(espoir);
        assertThat(TenantContext.callAs(espoir, () -> users.findById(newStudentId).orElseThrow().getSchoolClass().getName()))
                .isEqualTo("Tle B");

        // Les données reçues sont notées avec leur serveur d'origine : elles ne lui seront pas renvoyées
        SyncBatch forNode7 = TenantContext.callAs(espoir, () -> service.changesFor(espoir, 0, 7));
        assertThat(forNode7.records()).noneMatch(x -> x.id() == newStudentId);
        assertThat(TenantContext.callAs(espoir, () -> service.changesFor(espoir, 0, 8)).records())
                .anyMatch(x -> x.id() == newStudentId);

        // Suppression reçue
        applier.apply(espoir, 7, List.of(new SyncRecord("User", newStudentId, espoir, true, null),
                new SyncRecord("SchoolClass", newClassId, espoir, true, null)), "test");
        assertThat(TenantContext.callAs(espoir, () -> classes.findById(newClassId))).isEmpty();
    }

    @Test
    void aConflictingRecordIsReportedWithoutBlockingTheOthers() {
        long espoir = espoir();
        SyncRecord student = TenantContext.callAs(espoir, () -> overTheWire(service.snapshot(espoir))).records().stream()
                .filter(x -> x.type().equals("User") && x.data().get("email").asString().equals("eleve@espoir.school"))
                .findFirst().orElseThrow();
        ObjectNode duplicate = (ObjectNode) student.data().deepCopy(); // même email qu'un compte existant
        duplicate.putArray("children");
        duplicate.putNull("schoolClass");
        ObjectNode fine = (ObjectNode) student.data().deepCopy();
        fine.put("email", "autre.eleve@espoir.school");
        fine.putArray("children");
        fine.putNull("schoolClass");
        var result = applier.apply(espoir, 7, List.of(
                new SyncRecord("User", 993007L, espoir, false, duplicate),
                new SyncRecord("User", 994007L, espoir, false, fine)), "test");
        assertThat(result.conflicts()).hasSize(1).first().asString().contains("993007");
        assertThat(TenantContext.callAs(espoir, () -> users.findById(994007L))).isPresent();
    }
}
