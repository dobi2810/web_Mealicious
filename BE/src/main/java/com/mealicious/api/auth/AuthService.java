package com.mealicious.api.auth;

import com.mealicious.api.security.JwtService;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.security.SecureRandom;
import java.util.List;
import java.util.Map;

@Service
public class AuthService {
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int PASSWORD_RESET_CODE_TTL_MINUTES = 10;
    private static final int PASSWORD_RESET_CODE_MAX_ATTEMPTS = 5;
    private static final int PASSWORD_RESET_RESEND_COOLDOWN_SECONDS = 60;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final EmailService emailService;

    public AuthService(JdbcTemplate jdbc, PasswordEncoder passwordEncoder, JwtService jwtService,
                       EmailService emailService) {
        this.jdbc = jdbc;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.emailService = emailService;
    }

    @Transactional
    public Map<String, Object> register(AuthRequest.Register request) {
        String email = request.email().trim().toLowerCase();
        try {
            jdbc.update("INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)",
                    request.name().trim(), email, passwordEncoder.encode(request.password()));
        } catch (DuplicateKeyException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email này đã được đăng ký.");
        }
        UserDto user = findUserByEmail(email);
        return authResponse(user);
    }

    public Map<String, Object> login(AuthRequest.Login request) {
        String email = request.email().trim().toLowerCase();
        Map<String, Object> account = jdbc.query(
                "SELECT id, password_hash, status FROM users WHERE email = ?",
                result -> result.next()
                        ? Map.of("id", result.getLong("id"),
                                "password_hash", result.getString("password_hash"),
                                "status", result.getString("status"))
                        : null,
                email);
        if (account == null || !passwordEncoder.matches(request.password(), (String) account.get("password_hash"))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Email hoặc mật khẩu không chính xác.");
        }
        if (!"active".equals(account.get("status"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Tài khoản đã bị khóa. Vui lòng liên hệ bộ phận hỗ trợ.");
        }
        return authResponse(findUserById(((Number) account.get("id")).longValue()));
    }

    @Transactional
    public Map<String, String> requestPasswordReset(AuthRequest.EmailRequest request) {
        String email = normalizeEmail(request.email());
        var users = jdbc.query("""
                SELECT id, full_name, email FROM users
                WHERE email = ? AND status = 'active'
                """, (result, row) -> Map.<String, Object>of(
                "id", result.getLong("id"),
                "name", result.getString("full_name"),
                "email", result.getString("email")), email);
        if (!users.isEmpty()) {
            Map<String, Object> user = users.get(0);
            long userId = ((Number) user.get("id")).longValue();
            Integer recentRequests = jdbc.queryForObject("""
                    SELECT COUNT(*) FROM password_reset_codes
                    WHERE user_id = ? AND created_at >
                        DATE_SUB(CURRENT_TIMESTAMP(6), INTERVAL ? SECOND)
                    """, Integer.class, userId, PASSWORD_RESET_RESEND_COOLDOWN_SECONDS);
            if (recentRequests == null || recentRequests == 0) {
                jdbc.update("""
                        UPDATE password_reset_codes SET consumed_at = CURRENT_TIMESTAMP(6)
                        WHERE user_id = ? AND consumed_at IS NULL
                        """, userId);
                String code = String.format("%06d", SECURE_RANDOM.nextInt(1_000_000));
                jdbc.update("""
                        INSERT INTO password_reset_codes (user_id, code_hash, expires_at)
                        VALUES (?, ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL ? MINUTE))
                        """, userId, passwordEncoder.encode(code), PASSWORD_RESET_CODE_TTL_MINUTES);
                emailService.sendPasswordResetCode((String) user.get("email"), (String) user.get("name"), code);
            }
        }
        return Map.of("message", "Nếu email đã đăng ký, mã OTP sẽ được gửi đến hộp thư của bạn.");
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Map<String, String> resetPassword(AuthRequest.PasswordReset request) {
        List<Map<String, Object>> codes = jdbc.query("""
                SELECT c.id, c.user_id, c.code_hash, c.failed_attempts,
                       c.consumed_at, c.expires_at > CURRENT_TIMESTAMP(6) AS not_expired
                FROM password_reset_codes c
                JOIN users u ON u.id = c.user_id
                WHERE u.email = ? AND u.status = 'active'
                ORDER BY c.created_at DESC
                LIMIT 1
                FOR UPDATE
                """, (result, row) -> Map.<String, Object>of(
                "id", result.getLong("id"),
                "userId", result.getLong("user_id"),
                "codeHash", result.getString("code_hash"),
                "failedAttempts", result.getInt("failed_attempts"),
                "consumed", result.getTimestamp("consumed_at") != null,
                "notExpired", result.getBoolean("not_expired")),
                normalizeEmail(request.email()));
        if (codes.isEmpty()) {
            throw invalidResetCode();
        }
        Map<String, Object> resetCode = codes.get(0);
        long codeId = ((Number) resetCode.get("id")).longValue();
        int failedAttempts = ((Number) resetCode.get("failedAttempts")).intValue();
        if (Boolean.TRUE.equals(resetCode.get("consumed")) ||
                !Boolean.TRUE.equals(resetCode.get("notExpired")) ||
                failedAttempts >= PASSWORD_RESET_CODE_MAX_ATTEMPTS) {
            throw invalidResetCode();
        }
        if (!passwordEncoder.matches(request.code(), (String) resetCode.get("codeHash"))) {
            jdbc.update("""
                    UPDATE password_reset_codes
                    SET failed_attempts = failed_attempts + 1,
                        consumed_at = CASE WHEN failed_attempts + 1 >= ?
                            THEN CURRENT_TIMESTAMP(6) ELSE consumed_at END
                    WHERE id = ?
                    """, PASSWORD_RESET_CODE_MAX_ATTEMPTS, codeId);
            throw invalidResetCode();
        }
        long userId = ((Number) resetCode.get("userId")).longValue();
        int updated = jdbc.update("""
                UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status = 'active'
                """, passwordEncoder.encode(request.password()), userId);
        if (updated == 0) {
            throw invalidResetCode();
        }
        jdbc.update("""
                UPDATE password_reset_codes SET consumed_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND consumed_at IS NULL
                """, codeId);
        return Map.of("message", "Mật khẩu đã được cập nhật. Hãy đăng nhập lại.");
    }

    private ResponseStatusException invalidResetCode() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Mã OTP không hợp lệ, đã hết hạn hoặc đã được sử dụng.");
    }

    public UserDto getUser(long userId) {
        return findUserById(userId);
    }

    @Transactional
    public UserDto updateProfile(long userId, AuthRequest.ProfileUpdate request) {
        int updated = jdbc.update(
                "UPDATE users SET full_name = ?, avatar_url = ?, bio = ?, updated_at = CURRENT_TIMESTAMP(6) WHERE id = ? AND status = 'active'",
                request.name().trim(), blankToNull(request.avatarUrl()), blankToNull(request.bio()), userId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản.");
        }
        return findUserById(userId);
    }

    private Map<String, Object> authResponse(UserDto user) {
        return Map.of("user", user, "token", jwtService.issueToken(user.id()));
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase();
    }

    private UserDto findUserByEmail(String email) {
        return jdbc.queryForObject(
                "SELECT id, full_name, email, role, avatar_url, bio, created_at FROM users WHERE email = ?",
                (result, row) -> new UserDto(result.getLong("id"), result.getString("full_name"),
                        result.getString("email"), result.getString("role"), result.getString("avatar_url"),
                        result.getString("bio"), result.getTimestamp("created_at").toLocalDateTime()),
                email);
    }

    private UserDto findUserById(long userId) {
        return jdbc.query(
                "SELECT id, full_name, email, role, avatar_url, bio, created_at FROM users WHERE id = ? AND status = 'active'",
                result -> {
                    if (!result.next()) {
                        throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy tài khoản.");
                    }
                    return new UserDto(result.getLong("id"), result.getString("full_name"),
                            result.getString("email"), result.getString("role"), result.getString("avatar_url"),
                            result.getString("bio"), result.getTimestamp("created_at").toLocalDateTime());
                },
                userId);
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
