package com.nanya.school.user;

import com.nanya.school.catalog.LevelRepository;
import com.nanya.school.catalog.Series;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.user.dto.CreateUserRequest;
import com.nanya.school.user.dto.UpdateProfileRequest;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final LevelRepository levelRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public User create(CreateUserRequest req) {
        if (req.role() == Role.SUPER_ADMIN) {
            throw new BadRequestException("Un compte plateforme ne peut pas être créé depuis une école");
        }
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new BadRequestException("Un compte existe déjà avec cet email");
        }
        User user = User.builder()
                .firstName(req.firstName())
                .lastName(req.lastName())
                .email(req.email().toLowerCase())
                .password(passwordEncoder.encode(req.password()))
                .phone(req.phone())
                .role(req.role())
                .birthDate(req.birthDate())
                .build();
        if (req.levelId() != null) {
            user.setLevel(levelRepository.findById(req.levelId())
                    .orElseThrow(() -> new ResourceNotFoundException("Niveau", req.levelId())));
            user.setSeries(Series.check(req.series(), user.getLevel()));
        }
        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public User getById(Long id) {
        return userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Utilisateur", id));
    }

    @Transactional(readOnly = true)
    public List<User> list(Role role) {
        return role == null ? userRepository.findAll() : userRepository.findByRole(role);
    }

    @Transactional
    public User updateProfile(User user, UpdateProfileRequest req) {
        if (req.firstName() != null) user.setFirstName(req.firstName());
        if (req.lastName() != null) user.setLastName(req.lastName());
        if (req.phone() != null) user.setPhone(req.phone());
        if (req.birthDate() != null) user.setBirthDate(req.birthDate());
        return userRepository.save(user);
    }

    /** Changement de mot de passe par l'utilisateur (ex. mot de passe provisoire remis à l'inscription). */
    @Transactional
    public void changePassword(User user, String currentPassword, String newPassword) {
        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new BadRequestException("Le mot de passe actuel est incorrect");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
    }

    @Transactional
    public User setEnabled(Long id, boolean enabled) {
        User user = getById(id);
        user.setEnabled(enabled);
        return user;
    }

    @Transactional
    public User assignLevel(Long studentId, Long levelId, String series) {
        User student = getById(studentId);
        if (student.getRole() != Role.STUDENT) {
            throw new BadRequestException("Seul un élève peut être rattaché à un niveau");
        }
        student.setLevel(levelRepository.findById(levelId)
                .orElseThrow(() -> new ResourceNotFoundException("Niveau", levelId)));
        student.setSeries(Series.check(series, student.getLevel()));
        return student;
    }

    /** Rattache un élève à un parent. */
    @Transactional
    public void linkParentToChild(Long parentId, Long childId) {
        User parent = getById(parentId);
        User child = getById(childId);
        if (parent.getRole() != Role.PARENT) throw new BadRequestException("L'utilisateur " + parentId + " n'est pas un parent");
        if (child.getRole() != Role.STUDENT) throw new BadRequestException("L'utilisateur " + childId + " n'est pas un élève");
        parent.getChildren().add(child);
        child.getParents().add(parent);
    }

    @Transactional
    public void unlinkParentFromChild(Long parentId, Long childId) {
        User parent = getById(parentId);
        User child = getById(childId);
        parent.getChildren().remove(child);
        child.getParents().remove(parent);
    }
}
