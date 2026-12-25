package com.mealicious.api.course;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Validated
@RestController
@RequestMapping("/api")
public class LearningController {
    private final LearningService learningService;

    public LearningController(LearningService learningService) {
        this.learningService = learningService;
    }

    @GetMapping("/users/me/enrollments")
    public List<Map<String, Object>> enrollments(@AuthenticationPrincipal Long userId) {
        return learningService.enrollments(userId);
    }

    @GetMapping("/users/me/certificates")
    public List<Map<String, Object>> certificates(@AuthenticationPrincipal Long userId) {
        return learningService.certificates(userId);
    }

    @GetMapping("/users/me/enrollments/{enrollmentId}/certificate")
    public Map<String, Object> certificate(@AuthenticationPrincipal Long userId,
                                           @PathVariable long enrollmentId) {
        return learningService.certificate(userId, enrollmentId);
    }

    @GetMapping("/users/me/enrollments/{enrollmentId}/progress")
    public List<Map<String, Object>> progress(@AuthenticationPrincipal Long userId,
                                              @PathVariable long enrollmentId) {
        return learningService.progress(userId, enrollmentId);
    }

    @GetMapping("/users/me/chefs")
    public List<Map<String, Object>> followedChefs(@AuthenticationPrincipal Long userId) {
        return learningService.followedChefs(userId);
    }

    @PostMapping("/courses/{courseId}/enroll")
    public Map<String, Object> enroll(@AuthenticationPrincipal Long userId, @PathVariable long courseId) {
        return learningService.enroll(userId, courseId);
    }

    @GetMapping("/courses/{courseId}/lessons/{lessonId}")
    public Map<String, Object> lesson(@AuthenticationPrincipal Long userId,
                                      @PathVariable long courseId, @PathVariable long lessonId) {
        return learningService.lesson(userId, courseId, lessonId);
    }

    @PutMapping("/courses/{courseId}/lessons/{lessonId}/progress")
    public Map<String, Object> updateProgress(@AuthenticationPrincipal Long userId,
                                              @PathVariable long courseId, @PathVariable long lessonId,
                                              @Valid @RequestBody ProgressRequest request) {
        return learningService.updateProgress(userId, courseId, lessonId, request.status(),
                request.lastPositionSeconds());
    }

    @GetMapping("/courses/{courseId}/lessons/{lessonId}/quiz")
    public Map<String, Object> quiz(@AuthenticationPrincipal Long userId,
                                    @PathVariable long courseId, @PathVariable long lessonId) {
        return learningService.quiz(userId, courseId, lessonId);
    }

    @PostMapping("/courses/{courseId}/lessons/{lessonId}/quiz/submit")
    public Map<String, Object> submitQuiz(@AuthenticationPrincipal Long userId,
                                          @PathVariable long courseId, @PathVariable long lessonId,
                                          @Valid @RequestBody QuizSubmitRequest request) {
        return learningService.submitQuiz(userId, courseId, lessonId, request.answers(),
                request.lastPositionSeconds());
    }

    @GetMapping("/courses/{courseId}/final-quiz")
    public Map<String, Object> finalQuiz(@AuthenticationPrincipal Long userId,
                                         @PathVariable long courseId) {
        return learningService.finalQuiz(userId, courseId);
    }

    @PostMapping("/courses/{courseId}/final-quiz/submit")
    public Map<String, Object> submitFinalQuiz(@AuthenticationPrincipal Long userId,
                                               @PathVariable long courseId,
                                               @Valid @RequestBody QuizSubmitRequest request) {
        return learningService.submitFinalQuiz(userId, courseId, request.answers());
    }

    @PostMapping("/courses/{courseId}/reviews")
    public Map<String, Object> review(@AuthenticationPrincipal Long userId, @PathVariable long courseId,
                                      @Valid @RequestBody CourseReviewRequest request) {
        return learningService.review(userId, courseId, request.rating(), request.content());
    }

    @PostMapping("/chefs/{chefId}/follow")
    public Map<String, String> follow(@AuthenticationPrincipal Long userId, @PathVariable long chefId) {
        learningService.followChef(userId, chefId);
        return Map.of("message", "Đã theo dõi đầu bếp.");
    }

    @DeleteMapping("/chefs/{chefId}/follow")
    public Map<String, String> unfollow(@AuthenticationPrincipal Long userId, @PathVariable long chefId) {
        learningService.unfollowChef(userId, chefId);
        return Map.of("message", "Đã hủy theo dõi đầu bếp.");
    }

    public record ProgressRequest(
            @NotBlank @Pattern(regexp = "not_started|in_progress|completed") String status,
            @NotNull @Min(0) Integer lastPositionSeconds) {
    }

    public record CourseReviewRequest(
            @NotNull @Min(1) @Max(5) Integer rating,
            @Size(max = 10000) String content) {
    }

    public record QuizSubmitRequest(
            @NotNull @Size(min = 1) List<@NotBlank @Pattern(regexp = "[A-D]") String> answers,
            @NotNull @Min(0) Integer lastPositionSeconds) {
    }
}
