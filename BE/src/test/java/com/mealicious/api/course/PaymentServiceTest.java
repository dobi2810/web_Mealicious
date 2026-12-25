package com.mealicious.api.course;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class PaymentServiceTest {
    @Test
    void confirmsOnlyDemoPaymentAndActivatesItsEnrollment() {
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        PaymentService service = new PaymentService(
                jdbc, 3, 15);
        Map<String, Object> pendingPayment = Map.of(
                "provider", "DEMO",
                "status", "pending",
                "enrollmentId", 7L);
        Map<String, Object> succeededPayment = new HashMap<>(Map.of(
                "paymentId", 42L,
                "enrollmentId", 7L,
                "provider", "DEMO",
                "status", "succeeded"));

        when(jdbc.queryForList(anyString(), any(Object[].class))).thenReturn(List.of(pendingPayment));
        when(jdbc.update(contains("SET status = 'expired'"), any(Object[].class))).thenReturn(0);
        when(jdbc.update(contains("SET status = 'succeeded'"), any(Object[].class))).thenReturn(1);
        when(jdbc.queryForMap(anyString(), any(Object[].class))).thenReturn(succeededPayment);

        Map<String, Object> result = service.confirmDemoPayment(9L, 42L);

        assertEquals("succeeded", result.get("status"));
        assertEquals("DEMO", result.get("provider"));
        verify(jdbc).update(contains("UPDATE course_enrollments"), any(Object[].class));
    }

}
