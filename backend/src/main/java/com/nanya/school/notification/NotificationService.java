package com.nanya.school.notification;

import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.notification.dto.BroadcastRequest;
import com.nanya.school.notification.dto.NotificationDto;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional
public class NotificationService {

    private final NotificationRepository repository;
    private final UserRepository userRepository;

    public void notify(User recipient, NotificationType type, String title, String message, String link) {
        repository.save(Notification.builder().recipient(recipient).type(type).title(title)
                .message(message).link(link).build());
    }

    /** Notifie l'élève et tous ses parents (le message parent mentionne l'enfant). */
    public void notifyStudentAndParents(User student, NotificationType type, String title, String message,
                                        String link) {
        // Recharge l'élève dans la transaction courante (l'objet reçu peut être détaché).
        User managed = userRepository.findById(student.getId()).orElse(student);
        notify(managed, type, title, message, link);
        for (User parent : managed.getParents()) {
            notify(parent, type, title + " - " + student.getFirstName(), message, parentLink(link, student.getId()));
        }
    }

    /** Lien utilisable par un parent : la page cible si elle lui est accessible, sinon la fiche de l'enfant. */
    private static String parentLink(String link, Long studentId) {
        boolean shared = link != null && (link.equals("/fees") || link.startsWith("/receipts/")
                || link.startsWith("/report-cards/") || link.startsWith("/submissions/"));
        return shared ? link : "/children/" + studentId;
    }

    public int broadcast(BroadcastRequest req) {
        List<User> targets;
        if (req.levelId() != null) {
            targets = userRepository.findByRoleAndLevelId(Role.STUDENT, req.levelId());
        } else if (req.role() != null) {
            targets = userRepository.findByRole(req.role());
        } else {
            targets = userRepository.findAll();
        }
        NotificationType type = req.type() != null ? req.type() : NotificationType.INFO;
        targets.forEach(u -> notify(u, type, req.title(), req.message(), req.link()));
        return targets.size();
    }

    @Transactional(readOnly = true)
    public List<NotificationDto> list(User user, boolean unreadOnly) {
        var list = unreadOnly ? repository.findByRecipientIdAndReadFalseOrderByCreatedAtDesc(user.getId())
                : repository.findByRecipientIdOrderByCreatedAtDesc(user.getId());
        return list.stream().map(NotificationDto::from).toList();
    }

    @Transactional(readOnly = true)
    public long unreadCount(User user) {
        return repository.countByRecipientIdAndReadFalse(user.getId());
    }

    public NotificationDto markRead(User user, Long id) {
        Notification n = own(user, id);
        if (!n.isRead()) {
            n.setRead(true);
            n.setReadAt(Instant.now());
        }
        return NotificationDto.from(n);
    }

    public int markAllRead(User user) {
        // Entité par entité (et non une requête de masse) : chaque changement est noté pour la synchronisation.
        Instant now = Instant.now();
        var unread = repository.findByRecipientIdAndReadFalse(user.getId());
        unread.forEach(n -> {
            n.setRead(true);
            n.setReadAt(now);
        });
        return unread.size();
    }

    public void delete(User user, Long id) {
        repository.delete(own(user, id));
    }

    private Notification own(User user, Long id) {
        Notification n = repository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Notification", id));
        if (!n.getRecipient().getId().equals(user.getId())) {
            throw new ResourceNotFoundException("Notification", id);
        }
        return n;
    }
}
