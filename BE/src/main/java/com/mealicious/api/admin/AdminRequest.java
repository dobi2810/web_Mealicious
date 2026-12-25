package com.mealicious.api.admin;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AdminRequest {
    private AdminRequest() {
    }

    public record Role(
            @NotBlank @Pattern(regexp = "STUDENT|CHEF|ADMIN") String role,
            Long chefId) {
    }

    public record AccountStatus(
            @NotBlank @Pattern(regexp = "active|suspended") String status) {
    }

    public record ContentStatus(
            @NotBlank @Pattern(regexp = "draft|published|archived") String status) {
    }
}
