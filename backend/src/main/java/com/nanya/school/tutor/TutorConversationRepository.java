package com.nanya.school.tutor;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TutorConversationRepository extends JpaRepository<TutorConversation, Long> {
    List<TutorConversation> findByStudentIdOrderByUpdatedAtDesc(Long studentId);
}
