package com.nanya.school.catalog;

import com.nanya.school.catalog.dto.*;
import com.nanya.school.common.exception.BadRequestException;
import com.nanya.school.common.exception.ForbiddenException;
import com.nanya.school.common.exception.ResourceNotFoundException;
import com.nanya.school.notification.NotificationService;
import com.nanya.school.notification.NotificationType;
import com.nanya.school.user.Role;
import com.nanya.school.user.User;
import com.nanya.school.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.function.Predicate;

@Service
@RequiredArgsConstructor
@Transactional
public class CatalogService {

    private final LevelRepository levelRepository;
    private final SubjectRepository subjectRepository;
    private final CourseRepository courseRepository;
    private final LessonRepository lessonRepository;
    private final ExerciseRepository exerciseRepository;
    private final ResourceRepository resourceRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    // ---------------- Niveaux ----------------

    @Transactional(readOnly = true)
    public List<LevelDto> levels(Cycle cycle) {
        var list = cycle == null ? levelRepository.findAllByOrderByPositionAsc()
                : levelRepository.findByCycleOrderByPositionAsc(cycle);
        return list.stream().map(LevelDto::from).toList();
    }

    public LevelDto saveLevel(Long id, LevelDto dto) {
        Level level = id == null ? new Level() : getLevel(id);
        level.setCode(dto.code());
        level.setName(dto.name());
        level.setCycle(dto.cycle());
        level.setPosition(dto.position());
        return LevelDto.from(levelRepository.save(level));
    }

    public void deleteLevel(Long id) {
        levelRepository.delete(getLevel(id));
    }

    public Level getLevel(Long id) {
        return levelRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Niveau", id));
    }

    // ---------------- Matières ----------------

    @Transactional(readOnly = true)
    public List<SubjectDto> subjects() {
        return subjectRepository.findAllByOrderByNameAsc().stream().map(SubjectDto::from).toList();
    }

    public SubjectDto saveSubject(Long id, SubjectDto dto) {
        Subject s = id == null ? new Subject() : getSubject(id);
        if (id == null && subjectRepository.existsByCode(dto.code())) {
            throw new BadRequestException("Une matière existe déjà avec le code " + dto.code());
        }
        s.setCode(dto.code());
        s.setName(dto.name());
        s.setDescription(dto.description());
        s.setIcon(dto.icon());
        s.setColor(dto.color());
        if (dto.coefficient() != null) s.setCoefficient(dto.coefficient());
        return SubjectDto.from(subjectRepository.save(s));
    }

    public void deleteSubject(Long id) {
        subjectRepository.delete(getSubject(id));
    }

    public Subject getSubject(Long id) {
        return subjectRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Matière", id));
    }

    // ---------------- Cours ----------------

    @Transactional(readOnly = true)
    public List<CourseSummary> searchCourses(User viewer, Long levelId, Long subjectId, String q) {
        boolean publishedOnly = !canManageContent(viewer);
        String query = (q == null || q.isBlank()) ? null : q.trim();
        Predicate<Course> visible = visibleTo(viewer);
        return courseRepository.search(levelId, subjectId, publishedOnly, query).stream()
                .filter(visible).map(CourseSummary::from).toList();
    }

    /** L'élève voit les cours de sa série, le parent ceux de la classe de ses enfants, les autres voient tout. */
    private Predicate<Course> visibleTo(User viewer) {
        if (viewer.getRole() == Role.STUDENT) return c -> Series.concerns(c, viewer);
        if (viewer.getRole() == Role.PARENT) {
            var children = userRepository.findById(viewer.getId()).orElseThrow().getChildren();
            return c -> children.stream().anyMatch(child -> Series.inProgramOf(c, child));
        }
        return c -> true;
    }

    @Transactional(readOnly = true)
    public CourseDetail courseDetail(User viewer, Long id) {
        Course c = getCourse(id);
        if (!c.isPublished() && !canManageContent(viewer)) {
            throw new ResourceNotFoundException("Cours", id);
        }
        return CourseDetail.from(c);
    }

    public CourseSummary createCourse(User author, CourseRequest req) {
        Course c = new Course();
        c.setTeacher(author);
        applyCourse(c, req);
        return CourseSummary.from(courseRepository.save(c));
    }

    public CourseSummary updateCourse(User editor, Long id, CourseRequest req) {
        Course c = getCourse(id);
        checkCanEdit(editor, c);
        boolean wasPublished = c.isPublished();
        applyCourse(c, req);
        if (!wasPublished && c.isPublished()) {
            notifyNewCourse(c);
        }
        return CourseSummary.from(c);
    }

    public CourseSummary setPublished(User editor, Long id, boolean published) {
        Course c = getCourse(id);
        checkCanEdit(editor, c);
        boolean wasPublished = c.isPublished();
        c.setPublished(published);
        if (!wasPublished && published) {
            notifyNewCourse(c);
        }
        return CourseSummary.from(c);
    }

    public void deleteCourse(User editor, Long id) {
        Course c = getCourse(id);
        checkCanEdit(editor, c);
        courseRepository.delete(c);
    }

    private void applyCourse(Course c, CourseRequest req) {
        c.setTitle(req.title());
        c.setDescription(req.description());
        c.setCoverImageUrl(req.coverImageUrl());
        c.setSubject(getSubject(req.subjectId()));
        c.setLevel(getLevel(req.levelId()));
        c.setSeries(Series.check(req.series(), c.getLevel()));
        if (req.published() != null) c.setPublished(req.published());
    }

    private void notifyNewCourse(Course c) {
        userRepository.findByRoleAndLevelId(Role.STUDENT, c.getLevel().getId()).stream()
                .filter(student -> Series.concerns(c, student)).forEach(student ->
                notificationService.notify(student, NotificationType.NEW_CONTENT, "Nouveau cours disponible",
                        "Le cours « " + c.getTitle() + " » (" + c.getSubject().getName() + ") est disponible.",
                        "/courses/" + c.getId()));
    }

    public Course getCourse(Long id) {
        return courseRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Cours", id));
    }

    // ---------------- Leçons ----------------

    @Transactional(readOnly = true)
    public LessonDetail lessonDetail(User viewer, Long lessonId) {
        Lesson l = getLesson(lessonId);
        boolean manager = canManageContent(viewer);
        if (!l.getCourse().isPublished() && !manager) {
            throw new ResourceNotFoundException("Leçon", lessonId);
        }
        return LessonDetail.from(l, manager);
    }

    public LessonDetail addLesson(User editor, Long courseId, LessonRequest req) {
        Course c = getCourse(courseId);
        checkCanEdit(editor, c);
        Lesson l = new Lesson();
        l.setCourse(c);
        applyLesson(l, req);
        if (req.position() == null) l.setPosition((int) lessonRepository.countByCourseId(courseId) + 1);
        c.getLessons().add(l);
        return LessonDetail.from(lessonRepository.save(l), true);
    }

    public LessonDetail updateLesson(User editor, Long lessonId, LessonRequest req) {
        Lesson l = getLesson(lessonId);
        checkCanEdit(editor, l.getCourse());
        applyLesson(l, req);
        return LessonDetail.from(l, true);
    }

    public void deleteLesson(User editor, Long lessonId) {
        Lesson l = getLesson(lessonId);
        checkCanEdit(editor, l.getCourse());
        l.getCourse().getLessons().remove(l);
    }

    private void applyLesson(Lesson l, LessonRequest req) {
        l.setTitle(req.title());
        l.setSummary(req.summary());
        l.setContent(req.content());
        l.setVideoUrl(req.videoUrl());
        l.setDurationMinutes(req.durationMinutes());
        if (req.position() != null) l.setPosition(req.position());
    }

    public Lesson getLesson(Long id) {
        return lessonRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Leçon", id));
    }

    // ---------------- Exercices ----------------

    public ExerciseDto addExercise(User editor, Long lessonId, ExerciseDto dto) {
        Lesson l = getLesson(lessonId);
        checkCanEdit(editor, l.getCourse());
        Exercise e = new Exercise();
        e.setLesson(l);
        applyExercise(e, dto);
        l.getExercises().add(e);
        return ExerciseDto.from(exerciseRepository.save(e), true);
    }

    public ExerciseDto updateExercise(User editor, Long id, ExerciseDto dto) {
        Exercise e = getExercise(id);
        checkCanEdit(editor, e.getLesson().getCourse());
        applyExercise(e, dto);
        return ExerciseDto.from(e, true);
    }

    public void deleteExercise(User editor, Long id) {
        Exercise e = getExercise(id);
        checkCanEdit(editor, e.getLesson().getCourse());
        e.getLesson().getExercises().remove(e);
    }

    /** Solution d'un exercice (consultable par l'élève après avoir essayé). */
    @Transactional(readOnly = true)
    public ExerciseDto exerciseWithSolution(Long id) {
        return ExerciseDto.from(getExercise(id), true);
    }

    private void applyExercise(Exercise e, ExerciseDto dto) {
        e.setTitle(dto.title());
        e.setStatement(dto.statement());
        e.setHint(dto.hint());
        e.setSolution(dto.solution());
        if (dto.difficulty() != null) e.setDifficulty(dto.difficulty());
    }

    private Exercise getExercise(Long id) {
        return exerciseRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Exercice", id));
    }

    // ---------------- Ressources ----------------

    public ResourceDto addResource(User editor, Long courseId, ResourceDto dto) {
        Course c = getCourse(courseId);
        checkCanEdit(editor, c);
        Resource r = Resource.builder().course(c).title(dto.title()).description(dto.description())
                .type(dto.type()).url(dto.url()).build();
        c.getResources().add(r);
        return ResourceDto.from(resourceRepository.save(r));
    }

    public void deleteResource(User editor, Long id) {
        Resource r = resourceRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Ressource", id));
        checkCanEdit(editor, r.getCourse());
        r.getCourse().getResources().remove(r);
    }

    // ---------------- Droits ----------------

    public static boolean canManageContent(User u) {
        return u != null && (u.getRole() == Role.ADMIN || u.getRole() == Role.TEACHER);
    }

    /** Un enseignant ne modifie que ses propres cours ; l'admin modifie tout. */
    public static void checkCanEdit(User u, Course c) {
        if (u.getRole() == Role.ADMIN) return;
        if (u.getRole() == Role.TEACHER && c.getTeacher() != null && c.getTeacher().getId().equals(u.getId())) return;
        throw new ForbiddenException("Vous ne pouvez pas modifier ce cours");
    }
}
