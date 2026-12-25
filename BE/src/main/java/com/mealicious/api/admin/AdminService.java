package com.mealicious.api.admin;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Map;

@Service
public class AdminService {
    private final JdbcTemplate jdbc;

    public AdminService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Object> overview() {
        return Map.of(
                "users", count("SELECT COUNT(*) FROM users"),
                "chefs", count("SELECT COUNT(*) FROM chefs"),
                "recipes", count("SELECT COUNT(*) FROM recipes"),
                "courses", count("SELECT COUNT(*) FROM courses"),
                "pendingRecipes", count("SELECT COUNT(*) FROM recipes WHERE status = 'draft'"),
                "pendingCourses", count("SELECT COUNT(*) FROM courses WHERE status = 'draft'"));
    }

    public List<Map<String, Object>> users() {
        return jdbc.queryForList("""
                SELECT u.id, u.full_name AS name, u.email, u.role, u.status,
                       u.created_at AS createdAt, ch.id AS chefId, ch.full_name AS chefName
                FROM users u LEFT JOIN chefs ch ON ch.user_id = u.id
                ORDER BY u.created_at DESC LIMIT 500
                """);
    }

    @Transactional
    public Map<String, Object> updateRole(long actorId, long targetId, AdminRequest.Role request) {
        requireUser(targetId);
        if (actorId == targetId) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Không thể thay đổi vai trò của chính tài khoản đang đăng nhập.");
        }
        String role = request.role();
        if ("CHEF".equals(role)) {
            if (request.chefId() == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Chọn hồ sơ đầu bếp cần liên kết với tài khoản.");
            }
            Integer available = jdbc.queryForObject("""
                    SELECT COUNT(*) FROM chefs WHERE id = ? AND (user_id IS NULL OR user_id = ?)
                    """, Integer.class, request.chefId(), targetId);
            if (available == null || available == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Hồ sơ đầu bếp không tồn tại hoặc đã liên kết với tài khoản khác.");
            }
        } else if (request.chefId() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Chỉ vai trò CHEF mới được liên kết hồ sơ đầu bếp.");
        }

        jdbc.update("UPDATE chefs SET user_id = NULL WHERE user_id = ?", targetId);
        if ("CHEF".equals(role)) {
            jdbc.update("UPDATE chefs SET user_id = ? WHERE id = ?", targetId, request.chefId());
        }
        jdbc.update("UPDATE users SET role = ?, updated_at = CURRENT_TIMESTAMP(6) WHERE id = ?", role, targetId);
        return jdbc.queryForMap("""
                SELECT u.id, u.full_name AS name, u.email, u.role, u.status,
                       ch.id AS chefId, ch.full_name AS chefName
                FROM users u LEFT JOIN chefs ch ON ch.user_id = u.id
                WHERE u.id = ?
                """, targetId);
    }

    @Transactional
    public Map<String, Object> updateAccountStatus(long actorId, long targetId, AdminRequest.AccountStatus request) {
        requireUser(targetId);
        if (actorId == targetId && "suspended".equals(request.status())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Không thể khóa tài khoản quản trị đang đăng nhập.");
        }
        jdbc.update("UPDATE users SET status = ?, updated_at = CURRENT_TIMESTAMP(6) WHERE id = ?",
                request.status(), targetId);
        return jdbc.queryForMap("""
                SELECT id, full_name AS name, email, role, status
                FROM users WHERE id = ?
                """, targetId);
    }

    public List<Map<String, Object>> recipes() {
        return jdbc.queryForList("""
                SELECT r.id, r.title, r.slug, r.status, rc.name AS category,
                       ch.full_name AS chef, r.updated_at AS updatedAt
                FROM recipes r JOIN recipe_categories rc ON rc.id = r.category_id
                LEFT JOIN chefs ch ON ch.id = r.chef_id
                ORDER BY r.updated_at DESC LIMIT 500
                """);
    }

    public List<Map<String, Object>> courses() {
        return jdbc.queryForList("""
                SELECT c.id, c.title, c.slug, c.status, cc.name AS category,
                       ch.full_name AS chef, c.updated_at AS updatedAt
                FROM courses c JOIN course_categories cc ON cc.id = c.category_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                ORDER BY c.updated_at DESC LIMIT 500
                """);
    }

    @Transactional
    public Map<String, Object> updateRecipeStatus(long recipeId, AdminRequest.ContentStatus request) {
        int updated = jdbc.update("""
                UPDATE recipes SET status = ?,
                    published_at = CASE
                        WHEN ? = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP(6))
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, request.status(), request.status(), recipeId);
        if (updated == 0) throw notFound("Không tìm thấy công thức.");
        return jdbc.queryForMap("SELECT id, title, status FROM recipes WHERE id = ?", recipeId);
    }

    @Transactional
    public Map<String, Object> updateCourseStatus(long courseId, AdminRequest.ContentStatus request) {
        int updated = jdbc.update("""
                UPDATE courses SET status = ?,
                    published_at = CASE
                        WHEN ? = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP(6))
                        ELSE NULL
                    END,
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ?
                """, request.status(), request.status(), courseId);
        if (updated == 0) throw notFound("Không tìm thấy khóa học.");
        return jdbc.queryForMap("SELECT id, title, status FROM courses WHERE id = ?", courseId);
    }

    public List<Map<String, Object>> chefs() {
        return jdbc.queryForList("""
                SELECT ch.id, ch.full_name AS name, ch.title, ch.user_id AS userId,
                       u.email AS accountEmail
                FROM chefs ch LEFT JOIN users u ON u.id = ch.user_id
                ORDER BY ch.full_name
                """);
    }

    private long count(String sql) {
        Long result = jdbc.queryForObject(sql, Long.class);
        return result == null ? 0 : result;
    }

    private void requireUser(long userId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM users WHERE id = ?", Integer.class, userId);
        if (count == null || count == 0) throw notFound("Không tìm thấy tài khoản.");
    }

    private ResponseStatusException notFound(String message) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, message);
    }
}
