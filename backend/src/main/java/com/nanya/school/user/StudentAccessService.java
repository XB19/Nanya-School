package com.nanya.school.user;

import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Règles d'accès aux données d'un élève. */
@Service
@RequiredArgsConstructor
public class StudentAccessService {

    private final UserRepository userRepository;

    /**
     * Retourne l'élève si le lecteur peut consulter ses données :
     * admin/enseignant, l'élève lui-même, ou l'un de ses parents.
     */
    @Transactional(readOnly = true)
    public User checkCanView(User viewer, Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Élève", studentId));
        if (student.getRole() != Role.STUDENT) {
            throw new BadRequestException("L'utilisateur " + studentId + " n'est pas un élève");
        }
        switch (viewer.getRole()) {
            case ADMIN, TEACHER -> {
                return student;
            }
            case STUDENT -> {
                if (viewer.getId().equals(studentId)) return student;
            }
            case PARENT -> {
                boolean isChild = student.getParents().stream().anyMatch(p -> p.getId().equals(viewer.getId()));
                if (isChild) return student;
            }
        }
        throw new ForbiddenException("Vous n'avez pas accès aux données de cet élève");
    }
}
