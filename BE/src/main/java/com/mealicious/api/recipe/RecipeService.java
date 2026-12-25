package com.mealicious.api.recipe;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

@Service
public class RecipeService {
    private final JdbcTemplate jdbc;

    public RecipeService(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public List<Map<String, Object>> list(String search, String category, String difficulty) {
        StringBuilder sql = new StringBuilder("""
                SELECT r.id, r.title, rc.name AS category,
                       r.prep_time_minutes + r.cook_time_minutes AS `time`,
                       CASE r.difficulty WHEN 'easy' THEN 'Dễ' WHEN 'medium' THEN 'Trung bình' ELSE 'Khó' END AS level,
                       CASE WHEN r.price_amount = 0 THEN 'Miễn phí'
                            ELSE CONCAT(FORMAT(r.price_amount, 0), 'đ') END AS price,
                       r.image_url AS img, COALESCE(ch.full_name, '') AS chef
                FROM recipes r
                JOIN recipe_categories rc ON rc.id = r.category_id
                LEFT JOIN chefs ch ON ch.id = r.chef_id
                WHERE r.status = 'published'
                """);
        List<Object> parameters = new ArrayList<>();
        if (search != null && !search.isBlank()) {
            sql.append(" AND (r.title LIKE ? OR rc.name LIKE ? OR ch.full_name LIKE ?)");
            String pattern = "%" + search.trim() + "%";
            parameters.add(pattern);
            parameters.add(pattern);
            parameters.add(pattern);
        }
        if (category != null && !category.isBlank()) {
            sql.append(" AND rc.slug = ?");
            parameters.add(category.trim());
        }
        if (difficulty != null && !difficulty.isBlank()) {
            sql.append(" AND r.difficulty = ?");
            parameters.add(difficulty.trim().toLowerCase());
        }
        sql.append(" ORDER BY r.published_at DESC, r.id DESC LIMIT 100");
        return jdbc.queryForList(Objects.requireNonNull(sql.toString()), parameters.toArray());
    }

    public Map<String, Object> get(String idOrSlug, Long userId) {
        String condition;
        Object key;
        try {
            key = Long.parseLong(idOrSlug);
            condition = "r.id = ?";
        } catch (NumberFormatException exception) {
            key = idOrSlug;
            condition = "r.slug = ?";
        }
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT r.id, r.title, r.slug, rc.name AS category, rc.slug AS categorySlug,
                       r.summary, r.chef_tip AS chefTip, r.image_url AS img, r.difficulty,
                       CASE r.difficulty WHEN 'easy' THEN 'Dễ' WHEN 'medium' THEN 'Trung bình' ELSE 'Khó' END AS level,
                       r.prep_time_minutes AS prepTimeMinutes, r.cook_time_minutes AS cookTimeMinutes,
                       r.servings, r.calories_kcal AS calories, r.price_amount AS priceAmount, r.currency,
                       COALESCE(ch.full_name, '') AS chef, ch.id AS chefId,
                       COALESCE(ch.avatar_url, '') AS chefAvatar
                FROM recipes r
                JOIN recipe_categories rc ON rc.id = r.category_id
                LEFT JOIN chefs ch ON ch.id = r.chef_id
                WHERE r.status = 'published'
                """ + " AND " + condition, key);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy công thức.");
        }
        Map<String, Object> recipe = new LinkedHashMap<>(rows.get(0));
        boolean requiresLogin = ((Number) recipe.get("priceAmount")).doubleValue() > 0 && userId == null;
        recipe.put("requiresLogin", requiresLogin);
        recipe.put("ingredients", requiresLogin ? List.of() : jdbc.queryForList(
                "SELECT name, quantity, unit, position FROM recipe_ingredients WHERE recipe_id = ? ORDER BY position",
                recipe.get("id")));
        recipe.put("steps", requiresLogin ? List.of() : jdbc.queryForList(
                "SELECT title, instruction, image_url AS imageUrl, duration_minutes AS durationMinutes, position " +
                        "FROM recipe_steps WHERE recipe_id = ? ORDER BY position",
                recipe.get("id")));
        recipe.put("reviews", reviews(((Number) recipe.get("id")).longValue()));
        return recipe;
    }

    public List<Map<String, Object>> reviews(long recipeId) {
        requirePublishedRecipe(recipeId);
        return jdbc.queryForList("""
                SELECT rr.id, rr.rating, rr.content, rr.created_at AS createdAt,
                       u.id AS userId, u.full_name AS userName, u.avatar_url AS userAvatar
                FROM recipe_reviews rr JOIN users u ON u.id = rr.user_id
                WHERE rr.recipe_id = ? ORDER BY rr.created_at DESC LIMIT 100
                """, recipeId);
    }

    public List<Map<String, Object>> favorites(long userId) {
        return jdbc.queryForList("""
                SELECT r.id, r.title, rc.name AS category,
                       r.prep_time_minutes + r.cook_time_minutes AS `time`,
                       CASE r.difficulty WHEN 'easy' THEN 'Dễ' WHEN 'medium' THEN 'Trung bình' ELSE 'Khó' END AS level,
                       CASE WHEN r.price_amount = 0 THEN 'Miễn phí'
                            ELSE CONCAT(FORMAT(r.price_amount, 0), 'đ') END AS price,
                       r.image_url AS img, COALESCE(ch.full_name, '') AS chef
                FROM recipe_favorites f
                JOIN recipes r ON r.id = f.recipe_id
                JOIN recipe_categories rc ON rc.id = r.category_id
                LEFT JOIN chefs ch ON ch.id = r.chef_id
                WHERE f.user_id = ? AND r.status = 'published'
                ORDER BY f.created_at DESC
                """, userId);
    }

    @Transactional
    public void addFavorite(long userId, long recipeId) {
        requirePublishedRecipe(recipeId);
        jdbc.update("INSERT INTO recipe_favorites (user_id, recipe_id) VALUES (?, ?) " +
                "ON DUPLICATE KEY UPDATE created_at = created_at", userId, recipeId);
    }

    @Transactional
    public void removeFavorite(long userId, long recipeId) {
        jdbc.update("DELETE FROM recipe_favorites WHERE user_id = ? AND recipe_id = ?", userId, recipeId);
    }

    @Transactional
    public Map<String, Object> saveReview(long userId, long recipeId, Integer rating, String content) {
        requirePublishedRecipe(recipeId);
        jdbc.update("""
                INSERT INTO recipe_reviews (user_id, recipe_id, rating, content)
                VALUES (?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE rating = VALUES(rating), content = VALUES(content),
                                        updated_at = CURRENT_TIMESTAMP(6)
                """, userId, recipeId, rating, content.trim());
        return jdbc.queryForMap("""
                SELECT id, rating, content, created_at AS createdAt, updated_at AS updatedAt
                FROM recipe_reviews WHERE user_id = ? AND recipe_id = ?
                """, userId, recipeId);
    }

    private void requirePublishedRecipe(long recipeId) {
        Integer count = jdbc.queryForObject(
                "SELECT COUNT(*) FROM recipes WHERE id = ? AND status = 'published'",
                Integer.class, recipeId);
        if (count == null || count == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy công thức.");
        }
    }
}
