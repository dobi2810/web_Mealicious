package com.mealicious.api.catalog;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class CatalogService {
    private final JdbcTemplate jdbc;

    public CatalogService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> categories() {
        return Map.of(
                "recipes", jdbc.queryForList(
                        "SELECT id, name, slug FROM recipe_categories ORDER BY name"),
                "courses", jdbc.queryForList(
                        "SELECT id, name, slug FROM course_categories ORDER BY name"));
    }

    public List<Map<String, Object>> courses(String search, String category, String level) {
        StringBuilder sql = new StringBuilder("""
                SELECT c.id, c.title, cc.name AS category,
                       CONCAT(c.duration_minutes, ' phút') AS `time`,
                       CASE c.level WHEN 'beginner' THEN 'Cơ bản'
                            WHEN 'intermediate' THEN 'Trung cấp' ELSE 'Nâng cao' END AS level,
                       CASE WHEN c.price_amount = 0 THEN 'Miễn phí'
                            ELSE CONCAT(FORMAT(c.price_amount, 0), 'đ') END AS price,
                       c.image_url AS img, COALESCE(ch.full_name, '') AS chef
                FROM courses c
                JOIN course_categories cc ON cc.id = c.category_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                WHERE c.status = 'published'
                """);
        List<Object> parameters = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (c.title LIKE ? OR cc.name LIKE ? OR ch.full_name LIKE ?)");
            String pattern = "%" + search.trim() + "%";
            parameters.add(pattern);
            parameters.add(pattern);
            parameters.add(pattern);
        }
        if (category != null && !category.isBlank()) {
            sql.append(" AND cc.slug = ?");
            parameters.add(category.trim());
        }
        if (level != null && !level.isBlank()) {
            sql.append(" AND c.level = ?");
            parameters.add(level.trim().toLowerCase());
        }
        sql.append(" ORDER BY c.published_at DESC, c.id DESC LIMIT 100");
        return jdbc.queryForList(sql.toString(), parameters.toArray());
    }

    public Map<String, Object> course(String idOrSlug) {
        return course(idOrSlug, null);
    }

    public Map<String, Object> course(String idOrSlug, Long userId) {
        String condition;
        Object key;
        try {
            key = Long.parseLong(idOrSlug);
            condition = "c.id = ?";
        } catch (NumberFormatException exception) {
            key = idOrSlug;
            condition = "c.slug = ?";
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT c.id, c.title, c.slug, c.status, cc.name AS category, cc.slug AS categorySlug,
                       c.summary, c.description, c.image_url AS img, c.level,
                       c.price_amount AS priceAmount, c.currency, c.duration_minutes AS durationMinutes,
                       COALESCE(ch.id, 0) AS chefId, COALESCE(ch.full_name, '') AS chef,
                       COALESCE(ch.title, '') AS chefTitle
                FROM courses c
                JOIN course_categories cc ON cc.id = c.category_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                WHERE (c.status = 'published' OR (? IS NOT NULL AND EXISTS (
                    SELECT 1 FROM course_enrollments e
                    WHERE e.course_id = c.id AND e.user_id = ?
                      AND e.status IN ('active', 'completed')
                )))
                """ + " AND " + condition, userId, userId, key);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy khóa học.");
        }
        Map<String, Object> result = new LinkedHashMap<>(rows.get(0));
        result.put("lessons", jdbc.queryForList("""
                SELECT id, title, description, duration_seconds AS durationSeconds,
                       position, is_preview AS isPreview
                FROM course_lessons WHERE course_id = ? AND is_archived = 0 ORDER BY position
                """, result.get("id")));
        result.put("reviews", courseReviews(((Number) result.get("id")).longValue()));
        return result;
    }

    public List<Map<String, Object>> chefs(String search) {
        String sql = """
                SELECT ch.id, ch.full_name AS name, ch.title AS role, ch.avatar_url AS img,
                       ch.bio, ch.years_experience AS yearsExperience, ch.is_featured AS isFeatured
                FROM chefs ch
                WHERE (? IS NULL OR ch.full_name LIKE ? OR ch.title LIKE ?)
                ORDER BY ch.is_featured DESC, ch.full_name
                LIMIT 100
                """;
        String pattern = search == null || search.isBlank() ? null : "%" + search.trim() + "%";
        return jdbc.queryForList(sql, pattern, pattern, pattern);
    }

    public Map<String, Object> chef(String idOrSlug) {
        String condition;
        Object key;
        try {
            key = Long.parseLong(idOrSlug);
            condition = "ch.id = ?";
        } catch (NumberFormatException exception) {
            key = idOrSlug;
            condition = "ch.full_name = ?";
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT ch.id, ch.full_name AS name, ch.title AS role, ch.avatar_url AS img, ch.bio,
                       ch.years_experience AS yearsExperience, ch.is_featured AS isFeatured
                FROM chefs ch
                """ + " WHERE " + condition, key);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy đầu bếp.");
        }
        Map<String, Object> result = new LinkedHashMap<>(rows.get(0));
        result.put("recipes", jdbc.queryForList("""
                SELECT r.id, r.title, rc.name AS category, r.image_url AS img
                FROM recipes r JOIN recipe_categories rc ON rc.id = r.category_id
                WHERE r.chef_id = ? AND r.status = 'published'
                ORDER BY r.published_at DESC, r.id DESC
                """, result.get("id")));
        result.put("courses", jdbc.queryForList("""
                SELECT c.id, c.title, cc.name AS category, c.image_url AS img
                FROM courses c JOIN course_categories cc ON cc.id = c.category_id
                WHERE c.chef_id = ? AND c.status = 'published'
                ORDER BY c.published_at DESC, c.id DESC
                """, result.get("id")));
        return result;
    }

    private List<Map<String, Object>> courseReviews(long courseId) {
        return jdbc.queryForList("""
                SELECT cr.id, cr.rating, cr.content, cr.created_at AS createdAt,
                       u.id AS userId, u.full_name AS userName, u.avatar_url AS userAvatar
                FROM course_reviews cr JOIN users u ON u.id = cr.user_id
                WHERE cr.course_id = ? ORDER BY cr.created_at DESC LIMIT 100
                """, courseId);
    }
}
