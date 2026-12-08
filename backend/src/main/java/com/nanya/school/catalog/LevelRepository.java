package com.nanya.school.catalog;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LevelRepository extends JpaRepository<Level, Long> {
    List<Level> findAllByOrderByPositionAsc();

    List<Level> findByCycleOrderByPositionAsc(Cycle cycle);

    Optional<Level> findByCode(String code);
}
