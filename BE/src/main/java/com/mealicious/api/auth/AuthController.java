package com.mealicious.api.auth;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/auth/register")
    public Map<String, Object> register(@Valid @RequestBody AuthRequest.Register request) {
        return authService.register(request);
    }

    @PostMapping("/auth/login")
    public Map<String, Object> login(@Valid @RequestBody AuthRequest.Login request) {
        return authService.login(request);
    }

    @PostMapping("/auth/forgot-password")
    public Map<String, String> forgotPassword(@Valid @RequestBody AuthRequest.EmailRequest request) {
        return authService.requestPasswordReset(request);
    }

    @PostMapping("/auth/reset-password")
    public Map<String, String> resetPassword(@Valid @RequestBody AuthRequest.PasswordReset request) {
        return authService.resetPassword(request);
    }

    @GetMapping("/auth/me")
    public UserDto currentUser(@AuthenticationPrincipal Long userId) {
        return authService.getUser(userId);
    }

    @PatchMapping("/auth/me")
    public UserDto updateProfile(@AuthenticationPrincipal Long userId,
                                 @Valid @RequestBody AuthRequest.ProfileUpdate request) {
        return authService.updateProfile(userId, request);
    }
}
