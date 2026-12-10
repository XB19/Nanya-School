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
     * Données pédagogiques (notes, progression, absences, emploi du temps) :
     * admin/enseignant, l'élève lui-même, ou l'un de ses parents.
     */
    @Transactional(readOnly = true)
    public User checkCanView(User viewer, Long studentId) {
        User student = loadStudent(studentId);
        if (viewer.getRole() == Role.ADMIN || viewer.getRole() == Role.TEACHER) return student;
        if (isSelfOrParent(viewer, student)) return student;
        throw new ForbiddenException("Vous n'avez pas accès aux données de cet élève");
    }

    /**
     * Données financières (frais, paiements) : admin/service financier, l'élève lui-même, ou l'un de ses parents.
     * Les enseignants n'y ont pas accès.
     */
    @Transactional(readOnly = true)
    public User checkCanViewFinance(User viewer, Long studentId) {
        User student = loadStudent(studentId);
        if (viewer.getRole() == Role.ADMIN || viewer.getRole() == Role.ACCOUNTANT) return student;
        if (isSelfOrParent(viewer, student)) return student;
        throw new ForbiddenException("Vous n'avez pas accès à la situation financière de cet élève");
    }

    private User loadStudent(Long studentId) {
        User student = userRepository.findById(studentId)
                .orElseThrow(() -> new ResourceNotFoundException("Élève", studentId));
        if (student.getRole() != Role.STUDENT) {
            throw new BadRequestException("L'utilisateur " + studentId + " n'est pas un élève");
        }
        return student;
    }

    private boolean isSelfOrParent(User viewer, User student) {
        return switch (viewer.getRole()) {
            case STUDENT -> viewer.getId().equals(student.getId());
            case PARENT -> student.getParents().stream().anyMatch(p -> p.getId().equals(viewer.getId()));
            default -> false;
        };
    }
}
