package com.mealicious.api.recipe;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Validated
@RestController
@RequestMapping("/api")
public class RecipeController {
    private final RecipeService recipeService;

    public RecipeController(RecipeService recipeService) {
        this.recipeService = recipeService;
    }

    @GetMapping("/recipes")
    public List<Map<String, Object>> list(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String difficulty) {
        return recipeService.list(q, category, difficulty);
    }

    @GetMapping("/recipes/{idOrSlug}")
    public Map<String, Object> get(@AuthenticationPrincipal Long userId, @PathVariable String idOrSlug) {
        return recipeService.get(idOrSlug, userId);
    }

    @GetMapping("/recipes/{recipeId}/reviews")
    public List<Map<String, Object>> reviews(@PathVariable long recipeId) {
        return recipeService.reviews(recipeId);
    }

    @PostMapping("/recipes/{recipeId}/reviews")
    public Map<String, Object> review(@AuthenticationPrincipal Long userId,
                                      @PathVariable long recipeId,
                                      @Valid @RequestBody ReviewRequest request) {
        return recipeService.saveReview(userId, recipeId, request.rating(), request.content());
    }

    @GetMapping("/users/me/favorites")
    public List<Map<String, Object>> favorites(@AuthenticationPrincipal Long userId) {
        return recipeService.favorites(userId);
    }

    @PostMapping("/recipes/{recipeId}/favorite")
    public Map<String, String> addFavorite(@AuthenticationPrincipal Long userId, @PathVariable long recipeId) {
        recipeService.addFavorite(userId, recipeId);
        return Map.of("message", "Đã thêm công thức vào yêu thích.");
    }

    @DeleteMapping("/recipes/{recipeId}/favorite")
    public Map<String, String> removeFavorite(@AuthenticationPrincipal Long userId, @PathVariable long recipeId) {
        recipeService.removeFavorite(userId, recipeId);
        return Map.of("message", "Đã xóa công thức khỏi yêu thích.");
    }

    public record ReviewRequest(@Min(1) @Max(5) Integer rating, @NotBlank @Size(max = 10000) String content) {
    }
}
