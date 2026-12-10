package com.nanya.school.user;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRole(Role role);

    List<User> findByRoleAndLevelId(Role role, Long levelId);

    List<User> findBySchoolClassIdOrderByLastNameAscFirstNameAsc(Long schoolClassId);

    long countBySchoolClassId(Long schoolClassId);
}
