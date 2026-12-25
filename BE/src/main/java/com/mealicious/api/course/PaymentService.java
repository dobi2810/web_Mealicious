package com.mealicious.api.course;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Service
public class PaymentService {

    private final JdbcTemplate jdbc;
    private final int maxAttempts;
    private final int expirationMinutes;
    public PaymentService(
            JdbcTemplate jdbc,
            @Value("${app.payment.max-attempts:3}") int maxAttempts,
            @Value("${app.payment.expiration-minutes:15}") int expirationMinutes) {
        this.jdbc = jdbc;
        this.maxAttempts = maxAttempts;
        this.expirationMinutes = expirationMinutes;
    }

    public Map<String, Object> status(long userId, long paymentId) {
        return paymentResponse(userId, paymentId);
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Map<String, Object> checkout(long userId, long paymentId) {
        Map<String, Object> payment = lockPayment(userId, paymentId);
        if (!"pending".equals(payment.get("status"))) {
            return paymentResponse(userId, paymentId);
        }
        if (expireIfNeeded(paymentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Mã thanh toán đã hết hạn. Hãy tạo lần thanh toán mới.");
        }
        Map<String, Object> checkout = jdbc.queryForMap("""
                SELECT p.amount, p.currency, p.provider, p.expires_at AS expiresAt,
                       p.provider_transaction_id AS providerTransactionId,
                       e.course_id AS courseId, c.title AS courseTitle,
                       u.full_name AS buyerName, u.email AS buyerEmail
                FROM payments p
                JOIN course_enrollments e ON e.id = p.enrollment_id
                JOIN courses c ON c.id = e.course_id
                JOIN users u ON u.id = e.user_id
                WHERE p.id = ?
                """, paymentId);
        Object provider = checkout.get("provider");
        if (provider == null) {
            int updated = jdbc.update("""
                    UPDATE payments SET provider = 'DEMO', updated_at = CURRENT_TIMESTAMP(6)
                    WHERE id = ? AND status = 'pending' AND provider IS NULL
                    """, paymentId);
            if (updated == 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "Không thể chuyển giao dịch hiện tại sang chế độ mô phỏng.");
            }
        } else if (!"DEMO".equals(provider)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Giao dịch này không thuộc cổng thanh toán mô phỏng.");
        }
        Map<String, Object> response = paymentResponse(userId, paymentId);
        response.put("demoMode", true);
        return response;
    }

    @Transactional(noRollbackFor = ResponseStatusException.class)
    public Map<String, Object> confirmDemoPayment(long userId, long paymentId) {
        Map<String, Object> payment = lockPayment(userId, paymentId);
        if (!"DEMO".equals(payment.get("provider"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Giao dịch này không được tạo ở chế độ demo.");
        }
        if (!"pending".equals(payment.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Giao dịch demo không còn ở trạng thái chờ thanh toán.");
        }
        if (expireIfNeeded(paymentId)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Giao dịch demo đã hết hạn. Hãy tạo lần thanh toán mới.");
        }

        int updated = jdbc.update("""
                UPDATE payments
                SET status = 'succeeded', paid_at = CURRENT_TIMESTAMP(6),
                    updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status = 'pending' AND provider = 'DEMO'
                """, paymentId);
        if (updated == 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Không thể xác nhận giao dịch demo hiện tại.");
        }
        long enrollmentId = ((Number) payment.get("enrollmentId")).longValue();
        jdbc.update("""
                UPDATE course_enrollments
                SET status = CASE WHEN status = 'completed' THEN 'completed' ELSE 'active' END,
                    enrolled_at = CASE WHEN status IN ('pending', 'cancelled')
                        THEN CURRENT_TIMESTAMP(6) ELSE enrolled_at END,
                    completed_at = CASE WHEN status IN ('pending', 'cancelled') THEN NULL ELSE completed_at END
                WHERE id = ?
                """, enrollmentId);
        return paymentResponseById(paymentId);
    }

    @Transactional
    public Map<String, Object> retry(long userId, long paymentId) {
        Map<String, Object> payment = lockPayment(userId, paymentId);
        if ("pending".equals(payment.get("status"))) {
            expireIfNeeded(paymentId);
            payment = lockPayment(userId, paymentId);
        }
        if (!"failed".equals(payment.get("status")) && !"expired".equals(payment.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Chỉ có thể thử lại giao dịch thất bại hoặc hết hạn.");
        }
        long enrollmentId = ((Number) payment.get("enrollmentId")).longValue();
        requireLatestPayment(enrollmentId, paymentId);
        int nextAttempt = ((Number) payment.get("attemptNumber")).intValue() + 1;
        if (nextAttempt > maxAttempts) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Bạn đã sử dụng hết số lần thử thanh toán.");
        }

        jdbc.update("UPDATE course_enrollments SET status = 'pending' WHERE id = ?", enrollmentId);
        jdbc.update("""
                INSERT INTO payments (enrollment_id, amount, currency, status, attempt_number,
                                      expires_at)
                VALUES (?, ?, ?, 'pending', ?, DATE_ADD(CURRENT_TIMESTAMP(6), INTERVAL ? MINUTE))
                """, enrollmentId, payment.get("amount"), payment.get("currency"), nextAttempt,
                expirationMinutes);
        return latestPaymentResponse(enrollmentId);
    }

    @Transactional
    public Map<String, Object> cancel(long userId, long paymentId) {
        Map<String, Object> payment = lockPayment(userId, paymentId);
        if (!List.of("pending", "failed", "expired").contains(payment.get("status"))) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Giao dịch này không thể hủy.");
        }
        long enrollmentId = ((Number) payment.get("enrollmentId")).longValue();
        requireLatestPayment(enrollmentId, paymentId);
        jdbc.update("""
                UPDATE payments SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status IN ('pending', 'failed', 'expired')
                """, paymentId);
        jdbc.update("""
                UPDATE course_enrollments SET status = 'cancelled'
                WHERE id = ? AND status = 'pending'
                """, enrollmentId);
        return paymentResponse(userId, paymentId);
    }

    @Scheduled(fixedDelayString = "${app.payment.expiration-check-ms:60000}")
    @Transactional
    public void expirePendingPayments() {
        jdbc.update("""
                UPDATE payments SET status = 'expired', updated_at = CURRENT_TIMESTAMP(6)
                WHERE status = 'pending' AND expires_at <= CURRENT_TIMESTAMP(6)
                """);
    }

    private Map<String, Object> lockPayment(long userId, long paymentId) {
        List<Map<String, Object>> payments = jdbc.queryForList("""
                SELECT p.id, p.enrollment_id AS enrollmentId, p.amount, p.currency, p.status,
                       p.attempt_number AS attemptNumber, p.expires_at AS expiresAt,
                       p.provider
                FROM payments p JOIN course_enrollments e ON e.id = p.enrollment_id
                WHERE p.id = ? AND e.user_id = ? FOR UPDATE
                """, paymentId, userId);
        if (payments.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy giao dịch.");
        }
        return payments.get(0);
    }

    private boolean expireIfNeeded(long paymentId) {
        return jdbc.update("""
                UPDATE payments SET status = 'expired', updated_at = CURRENT_TIMESTAMP(6)
                WHERE id = ? AND status = 'pending' AND expires_at <= CURRENT_TIMESTAMP(6)
                """, paymentId) > 0;
    }

    private void requireLatestPayment(long enrollmentId, long paymentId) {
        Long latestId = jdbc.query("""
                SELECT id FROM payments WHERE enrollment_id = ?
                ORDER BY attempt_number DESC LIMIT 1
                """, result -> result.next() ? result.getLong("id") : null, enrollmentId);
        if (latestId == null || latestId != paymentId) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Giao dịch không còn là lần thanh toán hiện tại.");
        }
    }

    private Map<String, Object> paymentResponse(long userId, long paymentId) {
        List<Map<String, Object>> rows = jdbc.queryForList("""
                SELECT p.id AS paymentId, p.enrollment_id AS enrollmentId, p.status,
                       p.amount, p.currency, p.attempt_number AS attemptNumber,
                       p.expires_at AS expiresAt, p.paid_at AS paidAt,
                       p.provider,
                       e.status AS enrollmentStatus, e.course_id AS courseId,
                       c.title AS courseTitle, COALESCE(ch.full_name, '') AS chef,
                       (SELECT COUNT(*) FROM course_lessons cl
                        WHERE cl.course_id = c.id AND cl.is_archived = 0) AS lessonCount,
                       u.email AS buyerEmail
                FROM payments p
                JOIN course_enrollments e ON e.id = p.enrollment_id
                JOIN courses c ON c.id = e.course_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                JOIN users u ON u.id = e.user_id
                WHERE p.id = ? AND e.user_id = ?
                """, paymentId, userId);
        if (rows.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy giao dịch.");
        }
        Map<String, Object> response = rows.get(0);
        response.put("maxAttempts", maxAttempts);
        return response;
    }

    private Map<String, Object> paymentResponseById(long paymentId) {
        Map<String, Object> response = jdbc.queryForMap("""
                SELECT p.id AS paymentId, p.enrollment_id AS enrollmentId, p.status,
                       p.amount, p.currency, p.attempt_number AS attemptNumber,
                       p.expires_at AS expiresAt, p.paid_at AS paidAt, p.provider,
                       e.status AS enrollmentStatus, e.course_id AS courseId,
                       c.title AS courseTitle, COALESCE(ch.full_name, '') AS chef,
                       (SELECT COUNT(*) FROM course_lessons cl
                        WHERE cl.course_id = c.id AND cl.is_archived = 0) AS lessonCount,
                       u.email AS buyerEmail
                FROM payments p
                JOIN course_enrollments e ON e.id = p.enrollment_id
                JOIN courses c ON c.id = e.course_id
                LEFT JOIN chefs ch ON ch.id = c.chef_id
                JOIN users u ON u.id = e.user_id
                WHERE p.id = ?
                """, paymentId);
        response.put("maxAttempts", maxAttempts);
        return response;
    }

    private Map<String, Object> latestPaymentResponse(long enrollmentId) {
        Map<String, Object> response = jdbc.queryForMap("""
                SELECT p.id AS paymentId, p.enrollment_id AS enrollmentId, p.status,
                       p.amount, p.currency, p.attempt_number AS attemptNumber,
                       p.expires_at AS expiresAt, e.status AS enrollmentStatus
                FROM payments p JOIN course_enrollments e ON e.id = p.enrollment_id
                WHERE p.enrollment_id = ?
                ORDER BY p.attempt_number DESC LIMIT 1
                """, enrollmentId);
        response.put("maxAttempts", maxAttempts);
        return response;
    }

}
