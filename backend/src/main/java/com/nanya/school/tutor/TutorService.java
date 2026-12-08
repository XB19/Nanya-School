package com.nanya.school.tutor;

import com.nanya.school.catalog.CatalogService;
import com.nanya.school.catalog.Exercise;
import com.nanya.school.catalog.ExerciseRepository;
import com.nanya.school.catalog.Lesson;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.tutor.ai.AiTutorClient;
import com.nanya.school.tutor.ai.AiTutorClient.ChatMessage;
import com.nanya.school.tutor.ai.TutorContext;
import com.nanya.school.tutor.ai.TutorPrompts;
import com.nanya.school.tutor.dto.ConversationDto;
import com.nanya.school.tutor.dto.StartConversationRequest;
import com.nanya.school.tutor.dto.TutorMessageDto;
import com.nanya.school.user.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class TutorService {

    private final TutorConversationRepository conversationRepository;
    private final ExerciseRepository exerciseRepository;
    private final CatalogService catalogService;
    private final AiTutorClient aiClient;

    @Value("${nanya.ai.history-size:20}")
    private int historySize;

    public ConversationDto start(User student, StartConversationRequest req) {
        TutorConversation c = new TutorConversation();
        c.setStudent(student);
        if (req.exerciseId() != null) {
            Exercise ex = exerciseRepository.findById(req.exerciseId())
                    .orElseThrow(() -> new ResourceNotFoundException("Exercice", req.exerciseId()));
            c.setExercise(ex);
            c.setLesson(ex.getLesson());
        } else if (req.lessonId() != null) {
            c.setLesson(catalogService.getLesson(req.lessonId()));
        }
        if (c.getLesson() != null) {
            c.setSubject(c.getLesson().getCourse().getSubject());
        } else if (req.subjectId() != null) {
            c.setSubject(catalogService.getSubject(req.subjectId()));
        }
        c.setTitle(req.title() != null && !req.title().isBlank() ? req.title() : abbreviate(req.message()));
        conversationRepository.save(c);
        exchange(c, req.message());
        return ConversationDto.from(c, true, aiClient.isAvailable());
    }

    public TutorMessageDto send(User student, Long conversationId, String message) {
        TutorConversation c = own(student, conversationId);
        return TutorMessageDto.from(exchange(c, message));
    }

    /** Enregistre la question, interroge l'IA et enregistre sa réponse. */
    private TutorMessage exchange(TutorConversation c, String question) {
        c.getMessages().add(TutorMessage.builder().conversation(c).role(ChatMessage.Role.USER)
                .content(question).build());

        List<TutorMessage> all = c.getMessages();
        List<ChatMessage> history = all.subList(Math.max(0, all.size() - historySize), all.size()).stream()
                .map(m -> new ChatMessage(m.getRole(), m.getContent())).toList();

        String answer;
        try {
            answer = aiClient.reply(buildContext(c), history);
        } catch (RuntimeException e) {
            log.error("Erreur du fournisseur d'IA (conversation {})", c.getId(), e);
            answer = "Le tuteur est momentanément indisponible. Réessaie dans quelques instants.";
        }
        TutorMessage reply = TutorMessage.builder().conversation(c).role(ChatMessage.Role.ASSISTANT)
                .content(answer).build();
        c.getMessages().add(reply);
        c.setUpdatedAt(java.time.Instant.now());
        conversationRepository.saveAndFlush(c);
        return reply;
    }

    private TutorContext buildContext(TutorConversation c) {
        User s = c.getStudent();
        Lesson l = c.getLesson();
        Exercise e = c.getExercise();
        TutorContext base = new TutorContext(s.getFirstName(),
                s.getLevel() != null ? s.getLevel().getName() : null,
                s.getLevel() != null ? s.getLevel().getCycle().name() : null,
                c.getSubject() != null ? c.getSubject().getName() : null,
                l != null ? l.getTitle() : null, l != null ? l.getContent() : null,
                e != null ? e.getStatement() : null, e != null ? e.getHint() : null, null);
        return new TutorContext(base.studentFirstName(), base.levelName(), base.cycle(), base.subjectName(),
                base.lessonTitle(), base.lessonContent(), base.exerciseStatement(), base.exerciseHint(),
                TutorPrompts.systemPrompt(base));
    }

    @Transactional(readOnly = true)
    public List<ConversationDto> list(User student) {
        return conversationRepository.findByStudentIdOrderByUpdatedAtDesc(student.getId()).stream()
                .map(c -> ConversationDto.from(c, false, aiClient.isAvailable())).toList();
    }

    @Transactional(readOnly = true)
    public ConversationDto get(User student, Long id) {
        return ConversationDto.from(own(student, id), true, aiClient.isAvailable());
    }

    public void delete(User student, Long id) {
        conversationRepository.delete(own(student, id));
    }

    private TutorConversation own(User student, Long id) {
        TutorConversation c = conversationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Conversation", id));
        if (!c.getStudent().getId().equals(student.getId())) throw new ResourceNotFoundException("Conversation", id);
        return c;
    }

    private static String abbreviate(String s) {
        String t = s.strip().replaceAll("\\s+", " ");
        return t.length() <= 60 ? t : t.substring(0, 57) + "...";
    }
}
