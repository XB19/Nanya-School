package com.nanya.school.notification;

import com.nanya.school.notification.dto.BroadcastRequest;
import com.nanya.school.notification.dto.NotificationDto;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@Tag(name = "Notifications")
@RestController
@RequestMapping("/api/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService service;
    private final CurrentUserService currentUser;

    @Operation(summary = "Mes notifications")
    @GetMapping
    public List<NotificationDto> list(@RequestParam(defaultValue = "false") boolean unreadOnly) {
        return service.list(currentUser.get(), unreadOnly);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount() {
        return Map.of("count", service.unreadCount(currentUser.get()));
    }

    @PatchMapping("/{id}/read")
    public NotificationDto markRead(@PathVariable Long id) {
        return service.markRead(currentUser.get(), id);
    }

    @PatchMapping("/read-all")
    public Map<String, Integer> markAllRead() {
        return Map.of("updated", service.markAllRead(currentUser.get()));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(currentUser.get(), id);
    }

    @Operation(summary = "Envoyer une notification groupée (admin / enseignant)")
    @PostMapping("/broadcast")
    @PreAuthorize("hasAnyRole('ADMIN','TEACHER')")
    public Map<String, Integer> broadcast(@Valid @RequestBody BroadcastRequest req) {
        return Map.of("sent", service.broadcast(req));
    }
}
