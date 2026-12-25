package com.mealicious.api.recipe;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class RecipeServiceTest {
    @Test
    void hidesPaidRecipeInstructionsFromGuests() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        RecipeService service = serviceFor(jdbc, new BigDecimal("99000"));

        Map<String, Object> recipe = service.get("paid-recipe", null);

        assertEquals(true, recipe.get("requiresLogin"));
        assertEquals(List.of(), recipe.get("ingredients"));
        assertEquals(List.of(), recipe.get("steps"));
        verify(jdbc, never()).queryForList(contains("FROM recipe_ingredients"), any(Object[].class));
        verify(jdbc, never()).queryForList(contains("FROM recipe_steps"), any(Object[].class));
    }

    @Test
    void returnsPaidRecipeInstructionsToSignedInUsers() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        RecipeService service = serviceFor(jdbc, new BigDecimal("99000"));

        Map<String, Object> recipe = service.get("paid-recipe", 7L);

        assertEquals(false, recipe.get("requiresLogin"));
        assertEquals(1, ((List<?>) recipe.get("ingredients")).size());
        assertEquals(1, ((List<?>) recipe.get("steps")).size());
    }

    @Test
    void keepsFreeRecipeInstructionsPublic() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        RecipeService service = serviceFor(jdbc, BigDecimal.ZERO);

        Map<String, Object> recipe = service.get("free-recipe", null);

        assertEquals(false, recipe.get("requiresLogin"));
        assertTrue(((List<?>) recipe.get("ingredients")).size() > 0);
        assertTrue(((List<?>) recipe.get("steps")).size() > 0);
    }

    private RecipeService serviceFor(JdbcTemplate jdbc, BigDecimal price) {
        Map<String, Object> metadata = Map.of("id", 1L, "priceAmount", price);
        when(jdbc.queryForList(contains("FROM recipes r"), any(Object[].class)))
                .thenReturn(List.of(metadata));
        when(jdbc.queryForList(contains("FROM recipe_ingredients"), any(Object[].class)))
                .thenReturn(List.of(Map.of("name", "Flour")));
        when(jdbc.queryForList(contains("FROM recipe_steps"), any(Object[].class)))
                .thenReturn(List.of(Map.of("instruction", "Mix")));
        when(jdbc.queryForList(contains("FROM recipe_reviews rr"), any(Object[].class)))
                .thenReturn(List.of());
        when(jdbc.queryForObject(anyString(), eq(Integer.class), any(Object[].class))).thenReturn(1);
        return new RecipeService(jdbc);
    }
}
