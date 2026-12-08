package com.nanya.school.tutor;

import com.nanya.school.tutor.dto.ConversationDto;
import com.nanya.school.tutor.dto.SendMessageRequest;
import com.nanya.school.tutor.dto.StartConversationRequest;
import com.nanya.school.tutor.dto.TutorMessageDto;
import com.nanya.school.user.CurrentUserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Tuteur intelligent (IA)")
@RestController
@RequestMapping("/api/tutor/conversations")
@PreAuthorize("hasRole('STUDENT')")
@RequiredArgsConstructor
public class TutorController {

    private final TutorService service;
    private final CurrentUserService currentUser;

    @Operation(summary = "Démarrer une conversation (option : liée à une leçon ou un exercice)")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public ConversationDto start(@Valid @RequestBody StartConversationRequest req) {
        return service.start(currentUser.get(), req);
    }

    @Operation(summary = "Envoyer un message au tuteur")
    @PostMapping("/{id}/messages")
    public TutorMessageDto send(@PathVariable Long id, @Valid @RequestBody SendMessageRequest req) {
        return service.send(currentUser.get(), id, req.message());
    }

    @GetMapping
    public List<ConversationDto> list() {
        return service.list(currentUser.get());
    }

    @GetMapping("/{id}")
    public ConversationDto get(@PathVariable Long id) {
        return service.get(currentUser.get(), id);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        service.delete(currentUser.get(), id);
    }
}
