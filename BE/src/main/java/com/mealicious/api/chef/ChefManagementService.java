package com.mealicious.api.chef;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.LinkedHashMap;
import java.util.Map;

@Service
public class ChefManagementService {
    private final JdbcTemplate jdbc;

    public ChefManagementService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> dashboard(long userId) {
        Map<String, Object> chef = requireChef(userId);
        long chefId = ((Number) chef.get("id")).longValue();
        List<Map<String, Object>> courses = queryCoursesForChef(chefId);
        for (Map<String, Object> course : courses) {
            course.put("lessons", queryLessonsForCourse(((Number) course.get("id")).longValue()));
        }
        return Map.of(
                "chef", chef,
                "recipes", queryRecipesForChef(chefId),
                "courses", courses);
    }

    @Transactional
    public Map<String, Object> updateProfile(long userId, ChefRequest.ProfileUpdate request) {
        Map<String, Object> chef = requireChef(userId);
        long chefId = ((Number) chef.get("id")).longValue();
        String name = request.name().trim();
        String title = request.title().trim();
        String bio = blankToNull(request.bio());
        String avatarUrl = blankToNull(request.avatarUrl());

        jdbc.update("""
                UPDATE chefs
                SET full_name = ?, title = ?, bio = ?, avatar_url = ?, years_experience = ?,
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND user_id = ?
                """, name, title, bio, avatarUrl, request.yearsExperience(), chefId, userId);
        jdbc.update("""
                UPDATE users
                SET full_name = ?, bio = ?, avatar_url = ?, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, name, bio, avatarUrl, userId);
        return jdbc.queryForMap("""
                SELECT id, full_name AS name, title, bio, avatar_url AS avatarUrl,
                       years_experience AS yearsExperience
                FROM chefs WHERE id = ?
                """, chefId);
    }

    public List<Map<String, Object>> recipes(long userId) {
        return queryRecipesForChef(chefId(userId));
    }

    public Map<String, Object> recipe(long userId, long recipeId) {
        return findRecipeForChef(userId, recipeId);
    }

    @Transactional
    public Map<String, Object> createRecipe(long userId, ChefRequest.Recipe request) {
        long chefId = chefId(userId);
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO recipes
                        (category_id, chef_id, title, slug, summary, chef_tip, image_url, difficulty,
                         prep_time_minutes, cook_time_minutes, servings, calories_kcal,
                         price_amount, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, request.categoryId());
            statement.setLong(2, chefId);
            statement.setString(3, request.title().trim());
            statement.setString(4, request.slug().trim());
            statement.setString(5, request.summary());
            statement.setString(6, request.chefTip());
            statement.setString(7, request.imageUrl());
            statement.setString(8, valueOr(request.difficulty(), "easy"));
            statement.setInt(9, valueOr(request.prepTimeMinutes(), 0));
            statement.setInt(10, valueOr(request.cookTimeMinutes(), 0));
            statement.setInt(11, valueOr(request.servings(), 1));
            if (request.caloriesKcal() == null) statement.setNull(12, java.sql.Types.SMALLINT);
            else statement.setInt(12, request.caloriesKcal());
            statement.setBigDecimal(13, request.priceAmount() == null
                    ? java.math.BigDecimal.ZERO : request.priceAmount());
            return statement;
        }, key);
        long recipeId = key.getKey().longValue();
        insertIngredients(recipeId, request.ingredients());
        insertSteps(recipeId, request.steps());
        return jdbc.queryForMap("""
                SELECT id, title, slug, status FROM recipes WHERE id = ?
                """, recipeId);
    }

    @Transactional
    public Map<String, Object> updateRecipe(long userId, long recipeId, ChefRequest.Recipe request) {
        long chefId = chefId(userId);
        int updated = jdbc.update("""
                UPDATE recipes
                SET category_id = ?, title = ?, slug = ?, summary = ?, chef_tip = ?, image_url = ?, difficulty = ?,
                    prep_time_minutes = ?, cook_time_minutes = ?, servings = ?, calories_kcal = ?,
                    price_amount = ?, published_at = IF(status IN ('published', 'archived'), NULL, published_at),
                    status = IF(status IN ('published', 'archived'), 'draft', status),
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND chef_id = ?
                """, request.categoryId(), request.title().trim(), request.slug().trim(),
                request.summary().trim(), request.chefTip().trim(), request.imageUrl().trim(),
                valueOr(request.difficulty(), "easy"), valueOr(request.prepTimeMinutes(), 0),
                valueOr(request.cookTimeMinutes(), 0), valueOr(request.servings(), 1),
                request.caloriesKcal(), request.priceAmount() == null
                        ? java.math.BigDecimal.ZERO : request.priceAmount(),
                recipeId, chefId);
        if (updated == 0) requireOwnedRecipe(userId, recipeId);

        jdbc.update("DELETE FROM recipe_ingredients WHERE recipe_id = ?", recipeId);
        insertIngredients(recipeId, request.ingredients());
        jdbc.update("DELETE FROM recipe_steps WHERE recipe_id = ?", recipeId);
        insertSteps(recipeId, request.steps());
        return findRecipeForChef(userId, recipeId);
    }

    @Transactional
    public Map<String, Object> archiveRecipe(long userId, long recipeId) {
        requireOwnedRecipe(userId, recipeId);
        jdbc.update("""
                UPDATE recipes SET status = 'archived', published_at = NULL,
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, recipeId);
        return jdbc.queryForMap("SELECT id, title, slug, status FROM recipes WHERE id = ?", recipeId);
    }

    @Transactional
    public Map<String, Object> restoreRecipe(long userId, long recipeId) {
        requireOwnedRecipe(userId, recipeId);
        int updated = jdbc.update("""
                UPDATE recipes SET status = 'draft', updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status = 'archived'
                """, recipeId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Công thức không ở trạng thái lưu trữ.");
        }
        return jdbc.queryForMap("SELECT id, title, slug, status FROM recipes WHERE id = ?", recipeId);
    }

    public List<Map<String, Object>> courses(long userId) {
        List<Map<String, Object>> courses = queryCoursesForChef(chefId(userId));
        for (Map<String, Object> course : courses) {
            course.put("lessons", queryLessonsForCourse(((Number) course.get("id")).longValue()));
        }
        return courses;
    }

    public Map<String, Object> course(long userId, long courseId) {
        return findCourseForChef(userId, courseId);
    }

    @Transactional
    public Map<String, Object> createCourse(long userId, ChefRequest.Course request) {
        long chefId = chefId(userId);
        KeyHolder key = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO courses
                        (category_id, chef_id, title, slug, summary, description, image_url,
                         level, price_amount, duration_minutes, status)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft')
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, request.categoryId());
            statement.setLong(2, chefId);
            statement.setString(3, request.title().trim());
            statement.setString(4, request.slug().trim());
            statement.setString(5, request.summary());
            statement.setString(6, request.description());
            statement.setString(7, request.imageUrl());
            statement.setString(8, valueOr(request.level(), "beginner"));
            statement.setBigDecimal(9, request.priceAmount() == null
                    ? java.math.BigDecimal.ZERO : request.priceAmount());
            statement.setInt(10, valueOr(request.durationMinutes(), 0));
            return statement;
        }, key);
        return jdbc.queryForMap("""
                SELECT id, title, slug, status FROM courses WHERE id = ?
                """, key.getKey().longValue());
    }

    @Transactional
    public Map<String, Object> updateCourse(long userId, long courseId, ChefRequest.Course request) {
        requireOwnedCourse(userId, courseId);
        jdbc.update("""
                UPDATE courses
                SET category_id = ?, title = ?, slug = ?, summary = ?, description = ?, image_url = ?,
                    level = ?, price_amount = ?, duration_minutes = ?,
                    published_at = IF(status IN ('published', 'archived'), NULL, published_at),
                    status = IF(status IN ('published', 'archived'), 'draft', status),
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, request.categoryId(), request.title().trim(), request.slug().trim(),
                blankToNull(request.summary()), blankToNull(request.description()),
                blankToNull(request.imageUrl()), valueOr(request.level(), "beginner"),
                request.priceAmount() == null ? java.math.BigDecimal.ZERO : request.priceAmount(),
                valueOr(request.durationMinutes(), 0), courseId);
        return findCourseForChef(userId, courseId);
    }

    @Transactional
    public Map<String, Object> archiveCourse(long userId, long courseId) {
        requireOwnedCourse(userId, courseId);
        jdbc.update("""
                UPDATE courses SET status = 'archived', published_at = NULL,
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, courseId);
        return jdbc.queryForMap("SELECT id, title, slug, status FROM courses WHERE id = ?", courseId);
    }

    @Transactional
    public Map<String, Object> restoreCourse(long userId, long courseId) {
        requireOwnedCourse(userId, courseId);
        int updated = jdbc.update("""
                UPDATE courses SET status = 'draft', updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status = 'archived'
                """, courseId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Khóa học không ở trạng thái lưu trữ.");
        }
        return jdbc.queryForMap("SELECT id, title, slug, status FROM courses WHERE id = ?", courseId);
    }

    @Transactional
    public Map<String, Object> addLesson(long userId, long courseId, ChefRequest.Lesson request) {
        requireOwnedCourse(userId, courseId);
        int nextPosition = nextLessonPosition(courseId);
        jdbc.update("""
                INSERT INTO course_lessons
                    (course_id, title, description, video_url, duration_seconds, position, is_preview)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, courseId, request.title().trim(), request.description(), blankToNull(request.videoUrl()),
                valueOr(request.durationSeconds(), 0), nextPosition,
                Boolean.TRUE.equals(request.isPreview()));
        Map<String, Object> lesson = jdbc.queryForMap("""
                SELECT id, course_id AS courseId, title, description, video_url AS videoUrl,
                       duration_seconds AS durationSeconds, position, is_preview AS isPreview,
                       is_archived AS archived
                FROM course_lessons WHERE course_id = ? AND position = ?
                """, courseId, nextPosition);
        saveLessonQuiz(((Number) lesson.get("id")).longValue(), request.quiz());
        lesson.put("quiz", queryLessonQuiz(((Number) lesson.get("id")).longValue()));
        return lesson;
    }

    @Transactional
    public Map<String, Object> updateLesson(long userId, long courseId, long lessonId,
                                           ChefRequest.Lesson request) {
        requireOwnedLesson(userId, courseId, lessonId);
        if (request.position() != null) reorderLessons(courseId, lessonId, request.position());
        jdbc.update("""
                UPDATE course_lessons
                SET title = ?, description = ?, video_url = ?, duration_seconds = ?,
                    is_preview = ?, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND course_id = ?
                """, request.title().trim(), blankToNull(request.description()),
                blankToNull(request.videoUrl()), valueOr(request.durationSeconds(), 0),
                Boolean.TRUE.equals(request.isPreview()), lessonId, courseId);
        saveLessonQuiz(lessonId, request.quiz());
        return queryLesson(courseId, lessonId);
    }

    @Transactional
    public Map<String, Object> deleteLesson(long userId, long courseId, long lessonId) {
        requireOwnedLesson(userId, courseId, lessonId);
        Map<String, Object> lesson = jdbc.queryForMap("""
                SELECT position FROM course_lessons WHERE id = ? AND course_id = ?
                """, lessonId, courseId);
        int deletedPosition = ((Number) lesson.get("position")).intValue();

        jdbc.update("DELETE FROM lesson_progress WHERE lesson_id = ?", lessonId);
        jdbc.update("DELETE FROM course_lessons WHERE id = ? AND course_id = ?", lessonId, courseId);

        List<Map<String, Object>> lessonsToReposition = jdbc.queryForList("""
                SELECT id, position FROM course_lessons
                WHERE course_id = ? AND position > ? ORDER BY position DESC
                """, courseId, deletedPosition);
        for (Map<String, Object> remainingLesson : lessonsToReposition) {
            jdbc.update("UPDATE course_lessons SET position = ? WHERE id = ?",
                    ((Number) remainingLesson.get("position")).intValue() - 1,
                    remainingLesson.get("id"));
        }
        refreshEnrollmentCompletion(courseId);
        return Map.of("message", "Đã xóa bài học và dữ liệu liên quan.", "lessonId", lessonId);
    }

    @Transactional
    public Map<String, Object> restoreLesson(long userId, long courseId, long lessonId) {
        requireOwnedLesson(userId, courseId, lessonId);
        int updated = jdbc.update("""
                UPDATE course_lessons SET is_archived = 0, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND course_id = ? AND is_archived = 1
                """, lessonId, courseId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Bài học không ở trạng thái lưu trữ.");
        }
        refreshEnrollmentCompletion(courseId);
        return queryLesson(courseId, lessonId);
    }

    private List<Map<String, Object>> queryRecipesForChef(long chefId) {
        return jdbc.queryForList("""
                SELECT r.id, r.title, r.slug, r.status, rc.name AS category,
                       r.updated_at AS updatedAt
                FROM recipes r JOIN recipe_categories rc ON rc.id = r.category_id
                WHERE r.chef_id = ? ORDER BY r.updated_at DESC
                """, chefId);
    }

    private List<Map<String, Object>> queryCoursesForChef(long chefId) {
        return jdbc.queryForList("""
                SELECT c.id, c.title, c.slug, c.status, cc.name AS category,
                       c.category_id AS categoryId, c.summary, c.description,
                       c.image_url AS imageUrl, c.level, c.price_amount AS priceAmount,
                       c.duration_minutes AS durationMinutes,
                       (SELECT COUNT(*) FROM course_lessons cl
                        WHERE cl.course_id = c.id AND cl.is_archived = 0) AS lessonCount,
                       c.updated_at AS updatedAt
                FROM courses c JOIN course_categories cc ON cc.id = c.category_id
                WHERE c.chef_id = ? ORDER BY c.updated_at DESC
                """, chefId);
    }

    private List<Map<String, Object>> queryLessonsForCourse(long courseId) {
        List<Map<String, Object>> lessons = jdbc.queryForList("""
                SELECT id, course_id AS courseId, title, description, video_url AS videoUrl,
                       duration_seconds AS durationSeconds, position, is_preview AS isPreview,
                       is_archived AS archived, updated_at AS updatedAt
                FROM course_lessons WHERE course_id = ? ORDER BY position
                """, courseId);
        lessons.forEach(lesson ->
                lesson.put("quiz", queryLessonQuiz(((Number) lesson.get("id")).longValue())));
        return lessons;
    }

    private Map<String, Object> queryLesson(long courseId, long lessonId) {
        List<Map<String, Object>> lessons = jdbc.queryForList("""
                SELECT id, course_id AS courseId, title, description, video_url AS videoUrl,
                       duration_seconds AS durationSeconds, position, is_preview AS isPreview,
                       is_archived AS archived, updated_at AS updatedAt
                FROM course_lessons WHERE course_id = ? AND id = ?
                """, courseId, lessonId);
        if (lessons.isEmpty()) throw notFound("Không tìm thấy bài học của bạn.");
                Map<String, Object> lesson = lessons.get(0);
                lesson.put("quiz", queryLessonQuiz(lessonId));
                return lesson;
    }

    private void saveLessonQuiz(long lessonId, List<ChefRequest.QuizQuestion> quiz) {
                jdbc.update("DELETE FROM course_lesson_quiz_questions WHERE lesson_id = ?", lessonId);
                if (quiz == null || quiz.isEmpty()) {
                    jdbc.update("DELETE FROM course_lesson_quizzes WHERE lesson_id = ?", lessonId);
                    return;
                }
                jdbc.update("""
                        INSERT INTO course_lesson_quizzes (lesson_id, passing_score)
                        VALUES (?, 70)
                        ON DUPLICATE KEY UPDATE passing_score = 70
                        """, lessonId);
                for (int i = 0; i < quiz.size(); i++) {
                    ChefRequest.QuizQuestion question = quiz.get(i);
                    String correctOption = question.correctOption().toUpperCase();
                    String correctText = switch (correctOption) {
                        case "A" -> question.optionA();
                        case "B" -> question.optionB();
                        case "C" -> question.optionC();
                        default -> question.optionD();
                    };
                    if (correctText == null || correctText.isBlank()) {
                        throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                                "Đáp án đúng của mỗi câu hỏi quiz không được để trống.");
                    }
                    jdbc.update("""
                            INSERT INTO course_lesson_quiz_questions
                                (lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                            """, lessonId, i + 1, question.prompt().trim(), question.optionA().trim(),
                            question.optionB().trim(), blankToNull(question.optionC()),
                            blankToNull(question.optionD()), question.correctOption().toUpperCase());
                }
    }

    private List<Map<String, Object>> queryLessonQuiz(long lessonId) {
                return jdbc.queryForList("""
                        SELECT position, prompt,
                               option_a AS optionA, option_b AS optionB,
                               option_c AS optionC, option_d AS optionD,
                               correct_option AS correctOption
                        FROM course_lesson_quiz_questions
                        WHERE lesson_id = ? ORDER BY position
                        """, lessonId);
    }

    private Map<String, Object> findRecipeForChef(long userId, long recipeId) {
        long chefId = chefId(userId);
        List<Map<String, Object>> recipes = jdbc.queryForList("""
                SELECT id, category_id AS categoryId, title, slug, summary, chef_tip AS chefTip,
                       image_url AS imageUrl, difficulty, prep_time_minutes AS prepTimeMinutes,
                       cook_time_minutes AS cookTimeMinutes, servings, calories_kcal AS caloriesKcal,
                       price_amount AS priceAmount, status
                FROM recipes WHERE id = ? AND chef_id = ?
                """, recipeId, chefId);
        if (recipes.isEmpty()) throw notFound("Không tìm thấy công thức của bạn.");
        Map<String, Object> recipe = new LinkedHashMap<>(recipes.get(0));
        recipe.put("ingredients", jdbc.queryForList("""
                SELECT name, quantity, unit FROM recipe_ingredients
                WHERE recipe_id = ? ORDER BY position
                """, recipeId));
        recipe.put("steps", jdbc.queryForList("""
                SELECT title, instruction, image_url AS imageUrl,
                       duration_minutes AS durationMinutes
                FROM recipe_steps WHERE recipe_id = ? ORDER BY position
                """, recipeId));
        return recipe;
    }

    private Map<String, Object> findCourseForChef(long userId, long courseId) {
        requireOwnedCourse(userId, courseId);
        Map<String, Object> course = jdbc.queryForMap("""
                SELECT id, category_id AS categoryId, title, slug, summary, description,
                       image_url AS imageUrl, level, price_amount AS priceAmount,
                       duration_minutes AS durationMinutes, status
                FROM courses WHERE id = ?
                """, courseId);
        course.put("lessons", queryLessonsForCourse(courseId));
        return course;
    }

    private void insertIngredients(long recipeId, List<ChefRequest.Ingredient> ingredients) {
        if (ingredients == null) return;
        for (int i = 0; i < ingredients.size(); i++) {
            ChefRequest.Ingredient ingredient = ingredients.get(i);
            jdbc.update("""
                    INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit, position)
                    VALUES (?, ?, ?, ?, ?)
                    """, recipeId, ingredient.name().trim(), ingredient.quantity(),
                    blankToNull(ingredient.unit()), i + 1);
        }
    }

    private void insertSteps(long recipeId, List<ChefRequest.Step> steps) {
        if (steps == null) return;
        for (int i = 0; i < steps.size(); i++) {
            ChefRequest.Step step = steps.get(i);
            jdbc.update("""
                    INSERT INTO recipe_steps
                        (recipe_id, title, instruction, image_url, duration_minutes, position)
                    VALUES (?, ?, ?, ?, ?, ?)
                    """, recipeId, step.title().trim(), step.instruction().trim(),
                    blankToNull(step.imageUrl()), step.durationMinutes(), i + 1);
        }
    }

    private void requireOwnedRecipe(long userId, long recipeId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM recipes r
                JOIN chefs ch ON ch.id = r.chef_id
                WHERE r.id = ? AND ch.user_id = ?
                """, Integer.class, recipeId, userId);
        if (count == null || count == 0) {
            throw notFound("Không tìm thấy công thức của bạn.");
        }
    }

    private void requireOwnedLesson(long userId, long courseId, long lessonId) {
        requireOwnedCourse(userId, courseId);
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM course_lessons
                WHERE id = ? AND course_id = ?
                """, Integer.class, lessonId, courseId);
        if (count == null || count == 0) {
            throw notFound("Không tìm thấy bài học của bạn.");
        }
    }

    private int nextLessonPosition(long courseId) {
        Integer maximum = jdbc.queryForObject(
                "SELECT COALESCE(MAX(position), 0) FROM course_lessons WHERE course_id = ?",
                Integer.class, courseId);
        if (maximum == null || maximum >= Short.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Khóa học đã đạt số lượng bài học tối đa.");
        }
        return maximum + 1;
    }

    private void reorderLessons(long courseId, long lessonId, int requestedPosition) {
        List<Map<String, Object>> lessons = queryLessonsForCourse(courseId);
        List<Map<String, Object>> ordered = new ArrayList<>(lessons);
        Map<String, Object> moving = ordered.stream()
                .filter(lesson -> ((Number) lesson.get("id")).longValue() == lessonId)
                .findFirst().orElseThrow(() -> notFound("Không tìm thấy bài học của bạn."));
        ordered.remove(moving);
        ordered.add(Math.min(requestedPosition - 1, ordered.size()), moving);

        int maxPosition = lessons.stream()
                .mapToInt(lesson -> ((Number) lesson.get("position")).intValue())
                .max().orElse(0);
        int offset = maxPosition + 1;
        if (maxPosition + offset > Short.MAX_VALUE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Không thể sắp xếp bài học vì thứ tự hiện tại vượt giới hạn.");
        }
        jdbc.update("UPDATE course_lessons SET position = position + ? WHERE course_id = ?",
                offset, courseId);
        for (int i = 0; i < ordered.size(); i++) {
            jdbc.update("UPDATE course_lessons SET position = ? WHERE id = ? AND course_id = ?",
                    i + 1, ordered.get(i).get("id"), courseId);
        }
    }

    private void refreshEnrollmentCompletion(long courseId) {
        Integer finalQuizTableCount = jdbc.queryForObject("""
                SELECT COUNT(*) FROM information_schema.tables
                WHERE table_schema = DATABASE()
                  AND table_name IN ('course_final_quizzes', 'course_final_quiz_attempts')
                """, Integer.class);
        String finalQuizRequirement = finalQuizTableCount != null && finalQuizTableCount == 2
                ? """
                   AND (NOT EXISTS (
                            SELECT 1 FROM course_final_quizzes fq WHERE fq.course_id = e.course_id
                        ) OR EXISTS (
                            SELECT 1 FROM course_final_quiz_attempts fqa
                            WHERE fqa.course_id = e.course_id
                              AND fqa.enrollment_id = e.id AND fqa.passed = 1
                        ))
                  """
                : "";
        jdbc.update("""
                UPDATE course_enrollments e
                SET status = CASE
                        WHEN (SELECT COUNT(*) FROM course_lessons cl
                              WHERE cl.course_id = e.course_id AND cl.is_archived = 0) > 0
                         AND (SELECT COUNT(*) FROM lesson_progress lp
                              JOIN course_lessons cl ON cl.id = lp.lesson_id
                              WHERE lp.enrollment_id = e.id AND lp.status = 'completed'
                                AND cl.is_archived = 0)
                             = (SELECT COUNT(*) FROM course_lessons cl
                                WHERE cl.course_id = e.course_id AND cl.is_archived = 0)
                         %s
                        THEN 'completed' ELSE 'active' END,
                    completed_at = CASE
                        WHEN (SELECT COUNT(*) FROM course_lessons cl
                              WHERE cl.course_id = e.course_id AND cl.is_archived = 0) > 0
                         AND (SELECT COUNT(*) FROM lesson_progress lp
                              JOIN course_lessons cl ON cl.id = lp.lesson_id
                              WHERE lp.enrollment_id = e.id AND lp.status = 'completed'
                                AND cl.is_archived = 0)
                             = (SELECT COUNT(*) FROM course_lessons cl
                                WHERE cl.course_id = e.course_id AND cl.is_archived = 0)
                         %s
                        THEN COALESCE(e.completed_at, CURRENT_TIMESTAMP(6)) ELSE NULL END
                WHERE e.course_id = ? AND e.status IN ('active', 'completed')
                """.formatted(finalQuizRequirement, finalQuizRequirement), courseId);
    }

    private Map<String, Object> requireChef(long userId) {
        List<Map<String, Object>> chefs = jdbc.queryForList(
                """
                SELECT id, full_name AS name, title, bio, avatar_url AS avatarUrl,
                       years_experience AS yearsExperience
                FROM chefs WHERE user_id = ?
                """, userId);
        if (chefs.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản đầu bếp chưa được liên kết hồ sơ đầu bếp.");
        }
        return chefs.get(0);
    }

    private long chefId(long userId) {
        return ((Number) requireChef(userId).get("id")).longValue();
    }

    private void requireOwnedCourse(long userId, long courseId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM courses c
                JOIN chefs ch ON ch.id = c.chef_id
                WHERE c.id = ? AND ch.user_id = ?
                """, Integer.class, courseId, userId);
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khóa học của bạn.");
        }
    }

    private <T> T valueOr(T value, T fallback) {
        return value == null ? fallback : value;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
