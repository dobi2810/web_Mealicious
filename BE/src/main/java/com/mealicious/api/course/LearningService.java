package com.mealicious.api.course;

import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.jdbc.support.KeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.sql.PreparedStatement;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
public class LearningService {
    private final JdbcTemplate jdbc;
    private final int paymentExpirationMinutes;
    private final int maxPaymentAttempts;

    public LearningService(
            JdbcTemplate jdbc,
            @Value("${app.payment.expiration-minutes:15}") int paymentExpirationMinutes,
            @Value("${app.payment.max-attempts:3}") int maxPaymentAttempts) {
        this.jdbc = jdbc;
        this.paymentExpirationMinutes = paymentExpirationMinutes;
        this.maxPaymentAttempts = maxPaymentAttempts;
    }

    public List<Map<String, Object>> enrollments(long userId) {
        return jdbc.queryForList("""
                SELECT e.id AS enrollmentId, e.status, e.price_paid AS pricePaid,
                       e.currency, e.enrolled_at AS enrolledAt, e.completed_at AS completedAt,
                       c.id AS courseId, c.title, c.slug, c.image_url AS img,
                       (SELECT COUNT(*) FROM course_lessons cl
                        WHERE cl.course_id = c.id AND cl.is_archived = 0) AS lessonCount,
                       (SELECT COUNT(*) FROM lesson_progress lp
                        JOIN course_lessons cl ON cl.id = lp.lesson_id
                        WHERE lp.enrollment_id = e.id AND cl.course_id = c.id
                          AND cl.is_archived = 0 AND lp.status = 'completed') AS completedLessonCount,
                       p.id AS paymentId, p.status AS paymentStatus,
                       p.attempt_number AS paymentAttempt, p.expires_at AS paymentExpiresAt,
                       ? AS paymentMaxAttempts
                FROM course_enrollments e JOIN courses c ON c.id = e.course_id
                LEFT JOIN payments p ON p.id = (
                    SELECT p2.id FROM payments p2
                    WHERE p2.enrollment_id = e.id ORDER BY p2.attempt_number DESC LIMIT 1
                )
                WHERE e.user_id = ? ORDER BY e.enrolled_at DESC
                """, maxPaymentAttempts, userId);
    }

    @Transactional
    public List<Map<String, Object>> certificates(long userId) {
        List<Long> completedEnrollments = jdbc.queryForList("""
                SELECT e.id FROM course_enrollments e
                WHERE e.user_id = ? AND e.status = 'completed'
                  AND (NOT EXISTS (
                      SELECT 1 FROM course_final_quizzes fq WHERE fq.course_id = e.course_id
                  ) OR EXISTS (
                      SELECT 1 FROM course_final_quiz_attempts fa
                      WHERE fa.enrollment_id = e.id AND fa.course_id = e.course_id AND fa.passed = 1
                  ))
                """, Long.class, userId);
        completedEnrollments.forEach(this::issueCertificate);
        return jdbc.queryForList("""
                SELECT cc.enrollment_id AS enrollmentId,
                       cc.certificate_code AS certificateCode,
                       cc.issued_at AS issuedAt,
                       e.completed_at AS completedAt,
                       c.title AS courseTitle,
                       COALESCE(ch.full_name, 'Mealicious') AS chef
                FROM course_certificates cc
                JOIN course_enrollments e ON e.id = cc.enrollment_id
                JOIN courses c ON c.id = e.course_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                WHERE e.user_id = ? AND e.status = 'completed'
                ORDER BY cc.issued_at DESC
                """, userId);
    }

    @Transactional
    public Map<String, Object> certificate(long userId, long enrollmentId) {
        Integer completed = jdbc.queryForObject("""
                SELECT COUNT(*) FROM course_enrollments
                WHERE id = ? AND user_id = ? AND status = 'completed'
                  AND (NOT EXISTS (
                      SELECT 1 FROM course_final_quizzes fq
                      WHERE fq.course_id = course_enrollments.course_id
                  ) OR EXISTS (
                      SELECT 1 FROM course_final_quiz_attempts fa
                      WHERE fa.enrollment_id = course_enrollments.id
                        AND fa.course_id = course_enrollments.course_id AND fa.passed = 1
                  ))
                """, Integer.class, enrollmentId, userId);
        if (completed == null || completed == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Chứng chỉ chỉ được cấp sau khi hoàn thành khóa học.");
        }
        issueCertificate(enrollmentId);
        return jdbc.queryForMap("""
                SELECT cc.enrollment_id AS enrollmentId,
                       cc.certificate_code AS certificateCode,
                       cc.issued_at AS issuedAt,
                       e.completed_at AS completedAt,
                       c.title AS courseTitle,
                       COALESCE(ch.full_name, 'Mealicious') AS chef,
                       u.full_name AS studentName
                FROM course_certificates cc
                JOIN course_enrollments e ON e.id = cc.enrollment_id
                JOIN courses c ON c.id = e.course_id
                JOIN users u ON u.id = e.user_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                WHERE cc.enrollment_id = ? AND e.user_id = ? AND e.status = 'completed'
                """, enrollmentId, userId);
    }

    private void issueCertificate(long enrollmentId) {
        jdbc.update("""
                INSERT INTO course_certificates (enrollment_id, certificate_code)
                SELECT e.id, ? FROM course_enrollments e
                WHERE e.id = ? AND e.status = 'completed'
                  AND (NOT EXISTS (
                      SELECT 1 FROM course_final_quizzes fq WHERE fq.course_id = e.course_id
                  ) OR EXISTS (
                      SELECT 1 FROM course_final_quiz_attempts fa
                      WHERE fa.enrollment_id = e.id AND fa.course_id = e.course_id AND fa.passed = 1
                  ))
                ON DUPLICATE KEY UPDATE enrollment_id = enrollment_id
                """, "MLC-" + UUID.randomUUID().toString().replace("-", "").toUpperCase(),
                enrollmentId);
    }

    public List<Map<String, Object>> progress(long userId, long enrollmentId) {
        Integer owned = jdbc.queryForObject(
                "SELECT COUNT(*) FROM course_enrollments WHERE id = ? AND user_id = ?",
                Integer.class, enrollmentId, userId);
        if (owned == null || owned == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khóa học đã đăng ký.");
        }
        return jdbc.queryForList("""
                SELECT lp.lesson_id AS lessonId, cl.title, lp.status,
                       lp.last_position_seconds AS lastPositionSeconds,
                       lp.completed_at AS completedAt, lp.updated_at AS updatedAt
                FROM lesson_progress lp JOIN course_lessons cl ON cl.id = lp.lesson_id
                WHERE lp.enrollment_id = ? ORDER BY cl.position
                """, enrollmentId);
    }

    public List<Map<String, Object>> followedChefs(long userId) {
        return jdbc.queryForList("""
                SELECT ch.id, ch.full_name AS name, ch.title AS role, ch.avatar_url AS img,
                       ch.bio, cf.created_at AS followedAt
                FROM chef_follows cf JOIN chefs ch ON ch.id = cf.chef_id
                WHERE cf.user_id = ? ORDER BY cf.created_at DESC
                """, userId);
    }

    @Transactional
    public Map<String, Object> enroll(long userId, long courseId) {
        requireStudent(userId);
        List<Map<String, Object>> courses = jdbc.queryForList(
                "SELECT id, price_amount AS priceAmount, currency FROM courses WHERE id = ? AND status = 'published'",
                courseId);
        if (courses.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khóa học.");
        }
        Map<String, Object> course = courses.get(0);
        BigDecimal price = (BigDecimal) course.get("priceAmount");
        List<Map<String, Object>> existing = jdbc.queryForList("""
                SELECT id, status FROM course_enrollments
                WHERE user_id = ? AND course_id = ? FOR UPDATE
                """, userId, courseId);
        long enrollmentId;
        if (!existing.isEmpty()) {
            enrollmentId = ((Number) existing.get(0).get("id")).longValue();
            String enrollmentStatus = (String) existing.get(0).get("status");
            if ("active".equals(enrollmentStatus) || "completed".equals(enrollmentStatus)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Bạn đã đăng ký khóa học này.");
            }
            List<Map<String, Object>> payments = latestPayment(enrollmentId);
            if (price.signum() == 0) {
                jdbc.update("""
                        UPDATE course_enrollments SET status = 'active', price_paid = 0,
                            enrolled_at = CURRENT_TIMESTAMP(6), completed_at = NULL
                        WHERE id = ?
                        """, enrollmentId);
                return enrollmentResponse(enrollmentId);
            }
            if (!payments.isEmpty()) {
                Map<String, Object> payment = payments.get(0);
                String paymentStatus = (String) payment.get("status");
                if ("pending".equals(paymentStatus)) {
                    if (paymentExpired(((Number) payment.get("id")).longValue())) {
                        jdbc.update("UPDATE payments SET status = 'expired' WHERE id = ? AND status = 'pending'",
                                payment.get("id"));
                    } else {
                        return enrollmentResponse(enrollmentId);
                    }
                } else if ("failed".equals(paymentStatus)) {
                    return enrollmentResponse(enrollmentId);
                }
            }
            int attempt = paymentAttemptCount(enrollmentId) + 1;
            if (attempt > maxPaymentAttempts) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Đã vượt quá số lần thanh toán cho phép. Vui lòng liên hệ hỗ trợ.");
            }
            jdbc.update("""
                    UPDATE course_enrollments SET status = 'pending', price_paid = ?, currency = ?,
                        enrolled_at = CURRENT_TIMESTAMP(6), completed_at = NULL
                    WHERE id = ?
                    """, price, course.get("currency"), enrollmentId);
            return createPendingPayment(enrollmentId, price, (String) course.get("currency"), attempt);
        }

        String status = price.signum() == 0 ? "active" : "pending";
        KeyHolder keyHolder = new GeneratedKeyHolder();
        jdbc.update(connection -> {
            PreparedStatement statement = connection.prepareStatement("""
                    INSERT INTO course_enrollments (user_id, course_id, status, price_paid, currency)
                    VALUES (?, ?, ?, ?, ?)
                    """, Statement.RETURN_GENERATED_KEYS);
            statement.setLong(1, userId);
            statement.setLong(2, courseId);
            statement.setString(3, status);
            statement.setBigDecimal(4, price);
            statement.setString(5, (String) course.get("currency"));
            return statement;
        }, keyHolder);
        enrollmentId = keyHolder.getKey().longValue();
        return price.signum() == 0
                ? enrollmentResponse(enrollmentId)
                : createPendingPayment(enrollmentId, price, (String) course.get("currency"), 1);
    }

    public Map<String, Object> lesson(Long userId, long courseId, long lessonId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT cl.id, cl.course_id AS courseId, cl.title, cl.description,
                       cl.video_url AS videoUrl, cl.duration_seconds AS durationSeconds,
                       cl.position, cl.is_preview AS isPreview
                FROM course_lessons cl
                JOIN courses c ON c.id = cl.course_id
                  AND (c.status = 'published' OR (? IS NOT NULL AND EXISTS (
                      SELECT 1 FROM course_enrollments e
                      WHERE e.course_id = c.id AND e.user_id = ?
                        AND e.status IN ('active', 'completed')
                  )))
                WHERE cl.id = ? AND cl.course_id = ? AND cl.is_archived = 0
                """, userId, userId, lessonId, courseId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy bài học.");
        }
        Map<String, Object> result = rows.get(0);
        Boolean preview = (Boolean) result.get("isPreview");
        if (!Boolean.TRUE.equals(preview) && (userId == null || !hasActiveEnrollment(userId, courseId))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn cần đăng ký khóa học để xem bài học này.");
        }
        result.put("materials", jdbc.queryForList("""
                SELECT title, file_url AS fileUrl, position
                FROM course_lesson_materials WHERE lesson_id = ? ORDER BY position
                """, lessonId));
        return result;
    }

    public Map<String, Object> quiz(Long userId, long courseId, long lessonId) {
        long enrollmentId = requireQuizEnrollment(userId, courseId, lessonId);
        List<Map<String, Object>> questions = jdbc.queryForList("""
                SELECT position, prompt,
                       option_a AS optionA, option_b AS optionB,
                       option_c AS optionC, option_d AS optionD
                FROM course_lesson_quiz_questions
                WHERE lesson_id = ? ORDER BY position
                """, lessonId);
        if (questions.isEmpty()) {
            return Map.of("hasQuiz", false, "passingScore", 70, "questions", List.of());
        }
        Integer passingScore = jdbc.queryForObject(
                "SELECT passing_score FROM course_lesson_quizzes WHERE lesson_id = ?",
                Integer.class, lessonId);
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("hasQuiz", true);
        result.put("passingScore", passingScore == null ? 70 : passingScore);
        result.put("questions", questions);
        result.put("enrollmentId", enrollmentId);
        return result;
    }

    @Transactional
    public Map<String, Object> submitQuiz(long userId, long courseId, long lessonId,
                                          List<String> answers, int lastPositionSeconds) {
        long enrollmentId = requireQuizEnrollment(userId, courseId, lessonId);
        List<Map<String, Object>> questions = jdbc.queryForList("""
                SELECT correct_option AS correctOption
                FROM course_lesson_quiz_questions
                WHERE lesson_id = ? ORDER BY position
                """, lessonId);
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bài học này chưa có quiz.");
        }
        if (answers.size() != questions.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn cần trả lời đầy đủ tất cả câu hỏi.");
        }
        int correct = 0;
        for (int i = 0; i < questions.size(); i++) {
            if (answers.get(i).equalsIgnoreCase(String.valueOf(questions.get(i).get("correctOption")))) {
                correct++;
            }
        }
        int score = (int) Math.round(correct * 100.0 / questions.size());
        Integer passingScore = jdbc.queryForObject(
                "SELECT passing_score FROM course_lesson_quizzes WHERE lesson_id = ?",
                Integer.class, lessonId);
        boolean passed = score >= (passingScore == null ? 70 : passingScore);
        jdbc.update("""
                INSERT INTO course_lesson_quiz_attempts
                    (enrollment_id, lesson_id, score, passed, answers)
                VALUES (?, ?, ?, ?, NULL)
                """, enrollmentId, lessonId, score, passed);
        if (passed) {
            updateProgress(userId, courseId, lessonId, "completed", lastPositionSeconds);
        }
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("score", score);
        result.put("passed", passed);
        result.put("passingScore", passingScore == null ? 70 : passingScore);
        result.put("correctAnswers", correct);
        result.put("totalQuestions", questions.size());
        result.put("message", passed
                ? "Chúc mừng! Bạn đã hoàn thành bài học."
                : "Chưa đạt điểm tối thiểu. Hãy xem lại bài học và làm lại.");
        return result;
    }

    public Map<String, Object> finalQuiz(Long userId, long courseId) {
        long enrollmentId = requireFinalQuizEnrollment(userId, courseId);
        ensureAllLessonsCompleted(enrollmentId, courseId);
        List<Map<String, Object>> questions = jdbc.queryForList("""
                SELECT position, prompt,
                       option_a AS optionA, option_b AS optionB,
                       option_c AS optionC, option_d AS optionD
                FROM course_final_quiz_questions
                WHERE course_id = ? ORDER BY position
                """, courseId);
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Khóa học chưa có quiz tổng kết.");
        }
        Integer passingScore = jdbc.queryForObject(
                "SELECT passing_score FROM course_final_quizzes WHERE course_id = ?",
                Integer.class, courseId);
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("hasQuiz", true);
        result.put("passingScore", passingScore == null ? 70 : passingScore);
        result.put("questions", questions);
        result.put("enrollmentId", enrollmentId);
        return result;
    }

    @Transactional
    public Map<String, Object> submitFinalQuiz(long userId, long courseId, List<String> answers) {
        long enrollmentId = requireFinalQuizEnrollment(userId, courseId);
        ensureAllLessonsCompleted(enrollmentId, courseId);
        List<Map<String, Object>> questions = jdbc.queryForList("""
                SELECT correct_option AS correctOption
                FROM course_final_quiz_questions
                WHERE course_id = ? ORDER BY position
                """, courseId);
        if (questions.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Khóa học chưa có quiz tổng kết.");
        }
        if (answers.size() != questions.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn cần trả lời đầy đủ tất cả câu hỏi.");
        }
        int correct = 0;
        for (int i = 0; i < questions.size(); i++) {
            if (answers.get(i).equalsIgnoreCase(String.valueOf(questions.get(i).get("correctOption")))) {
                correct++;
            }
        }
        int score = (int) Math.round(correct * 100.0 / questions.size());
        Integer passingScore = jdbc.queryForObject(
                "SELECT passing_score FROM course_final_quizzes WHERE course_id = ?",
                Integer.class, courseId);
        int required = passingScore == null ? 70 : passingScore;
        boolean passed = score >= required;
        jdbc.update("""
                INSERT INTO course_final_quiz_attempts
                    (enrollment_id, course_id, score, passed, answers)
                VALUES (?, ?, ?, ?, NULL)
                """, enrollmentId, courseId, score, passed);
        if (passed) {
            jdbc.update("""
                    UPDATE course_enrollments
                    SET status = 'completed', completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP(6))
                    WHERE id = ?
                    """, enrollmentId);
            issueCertificate(enrollmentId);
        } else {
            jdbc.update("""
                    UPDATE course_enrollments
                    SET status = 'active', completed_at = NULL
                    WHERE id = ? AND status != 'completed'
                    """, enrollmentId);
        }
        return Map.of(
                "score", score,
                "passed", passed,
                "passingScore", required,
                "correctAnswers", correct,
                "totalQuestions", questions.size(),
                "enrollmentId", enrollmentId,
                "message", passed
                        ? "Chúc mừng! Bạn đã hoàn thành khóa học."
                        : "Chưa đạt điểm tối thiểu. Hãy ôn lại các bài học và làm lại."
        );
    }

    private long requireFinalQuizEnrollment(Long userId, long courseId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT id FROM course_enrollments
                WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')
                """, userId, courseId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Bạn cần đăng ký khóa học để làm quiz tổng kết.");
        }
        return ((Number) rows.get(0).get("id")).longValue();
    }

    private void ensureAllLessonsCompleted(long enrollmentId, long courseId) {
        Integer lessonCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM course_lessons WHERE course_id = ? AND is_archived = 0",
                Integer.class, courseId);
        Integer completedCount = jdbc.queryForObject("""
                SELECT COUNT(*)
                FROM lesson_progress lp JOIN course_lessons cl ON cl.id = lp.lesson_id
                WHERE lp.enrollment_id = ? AND lp.status = 'completed'
                  AND cl.course_id = ? AND cl.is_archived = 0
                """, Integer.class, enrollmentId, courseId);
        if (lessonCount == null || lessonCount == 0
                || completedCount == null || !lessonCount.equals(completedCount)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn cần hoàn thành tất cả bài học và quiz từng bài trước khi làm quiz tổng kết.");
        }
        Integer missingQuizCount = jdbc.queryForObject("""
                SELECT COUNT(*) FROM course_lessons cl
                WHERE cl.course_id = ? AND cl.is_archived = 0
                  AND EXISTS (
                      SELECT 1 FROM course_lesson_quiz_questions q WHERE q.lesson_id = cl.id
                  )
                  AND NOT EXISTS (
                      SELECT 1 FROM course_lesson_quiz_attempts qa
                      WHERE qa.enrollment_id = ? AND qa.lesson_id = cl.id AND qa.passed = 1
                  )
                """, Integer.class, courseId, enrollmentId);
        if (missingQuizCount != null && missingQuizCount > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Bạn cần đạt quiz của từng bài học trước khi làm quiz tổng kết.");
        }
    }

    private long requireQuizEnrollment(Long userId, long courseId, long lessonId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập.");
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT e.id
                FROM course_enrollments e
                JOIN course_lessons cl ON cl.course_id = e.course_id
                WHERE e.user_id = ? AND e.course_id = ? AND cl.id = ?
                  AND e.status IN ('active', 'completed') AND cl.is_archived = 0
                """, userId, courseId, lessonId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Bạn cần đăng ký khóa học để làm quiz.");
        }
        return ((Number) rows.get(0).get("id")).longValue();
    }

    @Transactional
    public Map<String, Object> updateProgress(long userId, long courseId, long lessonId,
                                              String status, int lastPositionSeconds) {
        List<Map<String, Object>> enrollments = jdbc.queryForList("""
                SELECT e.id FROM course_enrollments e
                JOIN course_lessons cl ON cl.course_id = e.course_id
                WHERE e.user_id = ? AND e.course_id = ? AND cl.id = ?
                  AND e.status IN ('active', 'completed') AND cl.is_archived = 0
                """, userId, courseId, lessonId);
        if (enrollments.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Bạn cần đăng ký khóa học để cập nhật tiến độ.");
        }
        long enrollmentId = ((Number) enrollments.get(0).get("id")).longValue();
        if (!List.of("not_started", "in_progress", "completed").contains(status)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái tiến độ không hợp lệ.");
        }
        jdbc.update("""
                INSERT INTO lesson_progress
                    (enrollment_id, lesson_id, status, last_position_seconds, completed_at, updated_at)
                VALUES (?, ?, ?, ?, IF(? = 'completed', CURRENT_TIMESTAMP(6), NULL), CURRENT_TIMESTAMP(6))
                ON DUPLICATE KEY UPDATE status = VALUES(status),
                    last_position_seconds = VALUES(last_position_seconds),
                    completed_at = IF(VALUES(status) = 'completed', CURRENT_TIMESTAMP(6), NULL),
                    updated_at = CURRENT_TIMESTAMP(6)
                """, enrollmentId, lessonId, status, lastPositionSeconds, status);
        Integer lessonCount = jdbc.queryForObject(
                "SELECT COUNT(*) FROM course_lessons WHERE course_id = ? AND is_archived = 0",
                Integer.class, courseId);
        Integer completedCount = jdbc.queryForObject("""
                SELECT COUNT(*) FROM lesson_progress lp
                JOIN course_lessons cl ON cl.id = lp.lesson_id
                WHERE lp.enrollment_id = ? AND lp.status = 'completed' AND cl.is_archived = 0
                """, Integer.class, enrollmentId);
        if (lessonCount != null && lessonCount > 0) {
            Integer finalQuizCount = jdbc.queryForObject(
                    "SELECT COUNT(*) FROM course_final_quizzes WHERE course_id = ?",
                    Integer.class, courseId);
            boolean hasFinalQuiz = finalQuizCount != null && finalQuizCount > 0;
            if (lessonCount.equals(completedCount) && !hasFinalQuiz) {
                jdbc.update("""
                        UPDATE course_enrollments
                        SET status = 'completed', completed_at = COALESCE(completed_at, CURRENT_TIMESTAMP(6))
                        WHERE id = ?
                        """, enrollmentId);
                issueCertificate(enrollmentId);
            } else {
                jdbc.update("""
                        UPDATE course_enrollments
                        SET status = 'active', completed_at = NULL
                        WHERE id = ? AND status = 'completed'
                        """, enrollmentId);
            }
        }
        return jdbc.queryForMap("""
                SELECT enrollment_id AS enrollmentId, lesson_id AS lessonId, status,
                       last_position_seconds AS lastPositionSeconds, completed_at AS completedAt
                FROM lesson_progress WHERE enrollment_id = ? AND lesson_id = ?
                """, enrollmentId, lessonId);
    }

    @Transactional
    public Map<String, Object> review(long userId, long courseId, int rating, String content) {
        Integer enrolled = jdbc.queryForObject("""
                SELECT COUNT(*) FROM course_enrollments
                WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')
                """, Integer.class, userId, courseId);
        if (enrolled == null || enrolled == 0) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Bạn cần đăng ký khóa học để đánh giá.");
        }
        jdbc.update("""
                INSERT INTO course_reviews (user_id, course_id, rating, content)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE rating = VALUES(rating), content = VALUES(content),
                                        updated_at = CURRENT_TIMESTAMP(6)
                """, userId, courseId, rating, content == null || content.isBlank() ? null : content.trim());
        return jdbc.queryForMap("""
                SELECT id, rating, content, created_at AS createdAt, updated_at AS updatedAt
                FROM course_reviews WHERE user_id = ? AND course_id = ?
                """, userId, courseId);
    }

    @Transactional
    public void followChef(long userId, long chefId) {
        Integer exists = jdbc.queryForObject("SELECT COUNT(*) FROM chefs WHERE id = ?", Integer.class, chefId);
        if (exists == null || exists == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đầu bếp.");
        }
        jdbc.update("INSERT INTO chef_follows (user_id, chef_id) VALUES (?, ?) " +
                "ON DUPLICATE KEY UPDATE created_at = created_at", userId, chefId);
    }

    @Transactional
    public void unfollowChef(long userId, long chefId) {
        jdbc.update("DELETE FROM chef_follows WHERE user_id = ? AND chef_id = ?", userId, chefId);
    }

    private boolean hasActiveEnrollment(long userId, long courseId) {
        Integer count = jdbc.queryForObject("""
                SELECT COUNT(*) FROM course_enrollments
                WHERE user_id = ? AND course_id = ? AND status IN ('active', 'completed')
                """, Integer.class, userId, courseId);
        return count != null && count > 0;
    }

    private void requireStudent(long userId) {
        String role = jdbc.query("""
                SELECT role FROM users WHERE id = ? AND status = 'active'
                """, result -> result.next() ? result.getString("role") : null, userId);
        if (!"STUDENT".equals(role)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Chỉ học viên mới có thể đăng ký khóa học.");
        }
    }

    private List<Map<String, Object>> latestPayment(long enrollmentId) {
        return jdbc.queryForList("""
                SELECT id, status, attempt_number AS attemptNumber, expires_at AS expiresAt
                FROM payments WHERE enrollment_id = ? ORDER BY attempt_number DESC LIMIT 1
                """, enrollmentId);
    }

    private boolean paymentExpired(long paymentId) {
        Integer expired = jdbc.queryForObject("""
                SELECT CASE WHEN expires_at <= CURRENT_TIMESTAMP(6) THEN 1 ELSE 0 END
                FROM payments WHERE id = ?
                """, Integer.class, paymentId);
        return expired != null && expired == 1;
    }

    private int paymentAttemptCount(long enrollmentId) {
        Integer attempts = jdbc.queryForObject(
                "SELECT COUNT(*) FROM payments WHERE enrollment_id = ?", Integer.class, enrollmentId);
        return attempts == null ? 0 : attempts;
    }

    private Map<String, Object> createPendingPayment(long enrollmentId, BigDecimal amount,
                                                     String currency, int attempt) {
        jdbc.update("""
                INSERT INTO payments (enrollment_id, amount, currency, status, attempt_number, expires_at)
                VALUES (?, ?, ?, 'pending', ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL ? MINUTE))
                """, enrollmentId, amount, currency, attempt, paymentExpirationMinutes);
        return enrollmentResponse(enrollmentId);
    }

    private Map<String, Object> enrollmentResponse(long enrollmentId) {
        Map<String, Object> response = jdbc.queryForMap("""
                SELECT e.id AS enrollmentId, e.course_id AS courseId, e.status,
                       e.price_paid AS pricePaid, e.currency, e.enrolled_at AS enrolledAt,
                       p.id AS paymentId, p.status AS paymentStatus,
                       p.attempt_number AS paymentAttempt, p.expires_at AS paymentExpiresAt
                FROM course_enrollments e
                LEFT JOIN payments p ON p.id = (
                    SELECT p2.id FROM payments p2
                    WHERE p2.enrollment_id = e.id ORDER BY p2.attempt_number DESC LIMIT 1
                )
                WHERE e.id = ?
                """, enrollmentId);
        response.put("paymentMaxAttempts", maxPaymentAttempts);
        return response;
    }
}
