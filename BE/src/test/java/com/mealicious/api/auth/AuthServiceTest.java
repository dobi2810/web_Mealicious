package com.mealicious.api.auth;

import com.mealicious.api.security.JwtService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentMatchers;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class AuthServiceTest {
    @Test
    void registersAccountAndReturnsLoginCredentialsWithoutSendingEmail() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        JwtService jwtService = mock(JwtService.class);
        EmailService emailService = mock(EmailService.class);
        AuthService service = new AuthService(jdbc, passwordEncoder, jwtService, emailService);
        UserDto user = new UserDto(12L, "Nguyen An", "an@example.com", "STUDENT",
                null, null, LocalDateTime.now());

        when(passwordEncoder.encode("password1")).thenReturn("hashed-password");
        when(jdbc.queryForObject(anyString(), ArgumentMatchers.<RowMapper<UserDto>>any(),
                any(Object[].class))).thenReturn(user);
        when(jwtService.issueToken(12L)).thenReturn("login-token");

        Map<String, Object> result = service.register(
                new AuthRequest.Register(" Nguyen An ", " AN@example.com ", "password1"));

        assertEquals(user, result.get("user"));
        assertEquals("login-token", result.get("token"));
        verify(jdbc).update(contains("INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)"),
                eq("Nguyen An"), eq("an@example.com"), eq("hashed-password"));
        verifyNoInteractions(emailService);
    }
}
