package com.nanya.school.catalog;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CourseRepository extends JpaRepository<Course, Long> {

    @Query("""
            select c from Course c
            where (:levelId is null or c.level.id = :levelId)
              and (:subjectId is null or c.subject.id = :subjectId)
              and (:publishedOnly = false or c.published = true)
              and (:q is null or lower(c.title) like lower(concat('%', cast(:q as string), '%')))
            order by c.level.position, c.subject.name, c.title
            """)
    List<Course> search(@Param("levelId") Long levelId, @Param("subjectId") Long subjectId,
                        @Param("publishedOnly") boolean publishedOnly, @Param("q") String q);

    List<Course> findByTeacherId(Long teacherId);
}
