package com.mealicious.api.auth;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class AuthRequest {
    private AuthRequest() {
    }

    public record Register(
            @NotBlank @Size(max = 120) String name,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = "(?=.*\\p{L})(?=.*\\d).{8,72}",
                    message = "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ cái và chữ số.")
            String password) {
    }

    public record Login(
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank String password) {
    }

    public record ProfileUpdate(
            @NotBlank @Size(max = 120) String name,
            @Size(max = 2048) String avatarUrl,
            @Size(max = 10000) String bio) {
    }

    public record EmailRequest(@NotBlank @Email @Size(max = 255) String email) {
    }

    public record PasswordReset(
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Pattern(regexp = "\\d{6}", message = "Mã OTP phải gồm 6 chữ số.") String code,
            @NotBlank @Size(min = 8, max = 72)
            @Pattern(regexp = "(?=.*\\p{L})(?=.*\\d).{8,72}",
                    message = "Mật khẩu phải có ít nhất 8 ký tự, gồm chữ cái và chữ số.")
            String password) {
    }
}
