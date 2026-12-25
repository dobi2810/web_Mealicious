package com.mealicious.api.course;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@Validated
@RestController
@RequestMapping("/api/payments")
public class PaymentController {
    private final PaymentService paymentService;

    public PaymentController(PaymentService paymentService) {
        this.paymentService = paymentService;
    }

    @GetMapping("/{paymentId}")
    public Map<String, Object> status(@AuthenticationPrincipal Long userId, @PathVariable long paymentId) {
        return paymentService.status(userId, paymentId);
    }

    @PostMapping("/{paymentId}/checkout")
    public Map<String, Object> checkout(@AuthenticationPrincipal Long userId, @PathVariable long paymentId) {
        return paymentService.checkout(userId, paymentId);
    }

    @PostMapping("/{paymentId}/demo-confirm")
    public Map<String, Object> confirmDemoPayment(@AuthenticationPrincipal Long userId,
                                                  @PathVariable long paymentId) {
        return paymentService.confirmDemoPayment(userId, paymentId);
    }

    @PostMapping("/{paymentId}/retry")
    public Map<String, Object> retry(@AuthenticationPrincipal Long userId, @PathVariable long paymentId) {
        return paymentService.retry(userId, paymentId);
    }

    @PostMapping("/{paymentId}/cancel")
    public Map<String, Object> cancel(@AuthenticationPrincipal Long userId, @PathVariable long paymentId) {
        return paymentService.cancel(userId, paymentId);
    }
}
