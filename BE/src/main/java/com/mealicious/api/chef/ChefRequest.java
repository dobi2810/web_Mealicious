package com.mealicious.api.chef;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public final class ChefRequest {
    private ChefRequest() {
    }

    public record Recipe(
            @NotNull @Min(1) Long categoryId,
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 200) @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*") String slug,
            @NotBlank @Size(max = 10000) String summary,
            @NotBlank @Size(max = 10000) String chefTip,
            @NotBlank @Size(max = 2048) String imageUrl,
            @Pattern(regexp = "easy|medium|hard") String difficulty,
            @Min(0) Integer prepTimeMinutes,
            @Min(0) Integer cookTimeMinutes,
            @Min(1) Integer servings,
            @Min(0) Integer caloriesKcal,
            @DecimalMin("0.0") BigDecimal priceAmount,
            @Valid List<Ingredient> ingredients,
            @Valid List<Step> steps) {
    }

    public record Ingredient(
            @NotBlank @Size(max = 180) String name,
            @DecimalMin("0.0") BigDecimal quantity,
            @Size(max = 40) String unit) {
    }

    public record Step(
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 10000) String instruction,
            @Size(max = 2048) String imageUrl,
            @Min(0) Integer durationMinutes) {
    }

    public record Course(
            @NotNull @Min(1) Long categoryId,
            @NotBlank @Size(max = 180) String title,
            @NotBlank @Size(max = 200) @Pattern(regexp = "[a-z0-9]+(?:-[a-z0-9]+)*") String slug,
            @Size(max = 10000) String summary,
            @Size(max = 20000) String description,
            @Size(max = 2048) String imageUrl,
            @Pattern(regexp = "beginner|intermediate|advanced") String level,
            @DecimalMin("0.0") BigDecimal priceAmount,
            @Min(0) Integer durationMinutes) {
    }

    public record Lesson(
            @NotBlank @Size(max = 180) String title,
            @Size(max = 10000) String description,
            @Size(max = 2048) String videoUrl,
            @Min(0) Integer durationSeconds,
            @NotNull @Min(1) Integer position,
            Boolean isPreview,
            @Valid List<QuizQuestion> quiz) {
    }

    public record QuizQuestion(
            @NotBlank @Size(max = 1000) String prompt,
            @NotBlank @Size(max = 500) String optionA,
            @NotBlank @Size(max = 500) String optionB,
            @Size(max = 500) String optionC,
            @Size(max = 500) String optionD,
            @NotBlank @Pattern(regexp = "[A-D]") String correctOption) {
    }

    public record ProfileUpdate(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Size(max = 160) String title,
            @Size(max = 10000) String bio,
            @Size(max = 2048) String avatarUrl,
            @Min(0) Integer yearsExperience) {
    }
}
