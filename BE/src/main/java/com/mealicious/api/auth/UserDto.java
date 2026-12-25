package com.mealicious.api.auth;

import java.time.LocalDateTime;

public record UserDto(Long id, String name, String email, String role, String avatarUrl, String bio,
                      LocalDateTime createdAt) {
}
