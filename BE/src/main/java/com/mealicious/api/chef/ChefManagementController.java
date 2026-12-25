package com.mealicious.api.chef;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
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
@RequestMapping("/api/chef")
public class ChefManagementController {
    private final ChefManagementService service;

    public ChefManagementController(ChefManagementService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard(@AuthenticationPrincipal Long userId) {
        return service.dashboard(userId);
    }

    @PatchMapping("/profile")
    public Map<String, Object> updateProfile(@AuthenticationPrincipal Long userId,
                                             @Valid @RequestBody ChefRequest.ProfileUpdate request) {
        return service.updateProfile(userId, request);
    }

    @GetMapping("/recipes")
    public List<Map<String, Object>> recipes(@AuthenticationPrincipal Long userId) {
        return service.recipes(userId);
    }

    @GetMapping("/recipes/{recipeId}")
    public Map<String, Object> recipe(@AuthenticationPrincipal Long userId,
                                      @PathVariable long recipeId) {
        return service.recipe(userId, recipeId);
    }

    @PostMapping("/recipes")
    public Map<String, Object> createRecipe(@AuthenticationPrincipal Long userId,
                                            @Valid @RequestBody ChefRequest.Recipe request) {
        return service.createRecipe(userId, request);
    }

    @PutMapping("/recipes/{recipeId}")
    public Map<String, Object> updateRecipe(@AuthenticationPrincipal Long userId,
                                            @PathVariable long recipeId,
                                            @Valid @RequestBody ChefRequest.Recipe request) {
        return service.updateRecipe(userId, recipeId, request);
    }

    @DeleteMapping("/recipes/{recipeId}")
    public Map<String, Object> archiveRecipe(@AuthenticationPrincipal Long userId,
                                             @PathVariable long recipeId) {
        return service.archiveRecipe(userId, recipeId);
    }

    @PostMapping("/recipes/{recipeId}/restore")
    public Map<String, Object> restoreRecipe(@AuthenticationPrincipal Long userId,
                                             @PathVariable long recipeId) {
        return service.restoreRecipe(userId, recipeId);
    }

    @GetMapping("/courses")
    public List<Map<String, Object>> courses(@AuthenticationPrincipal Long userId) {
        return service.courses(userId);
    }

    @GetMapping("/courses/{courseId}")
    public Map<String, Object> course(@AuthenticationPrincipal Long userId,
                                      @PathVariable long courseId) {
        return service.course(userId, courseId);
    }

    @PostMapping("/courses")
    public Map<String, Object> createCourse(@AuthenticationPrincipal Long userId,
                                            @Valid @RequestBody ChefRequest.Course request) {
        return service.createCourse(userId, request);
    }

    @PutMapping("/courses/{courseId}")
    public Map<String, Object> updateCourse(@AuthenticationPrincipal Long userId,
                                            @PathVariable long courseId,
                                            @Valid @RequestBody ChefRequest.Course request) {
        return service.updateCourse(userId, courseId, request);
    }

    @DeleteMapping("/courses/{courseId}")
    public Map<String, Object> archiveCourse(@AuthenticationPrincipal Long userId,
                                             @PathVariable long courseId) {
        return service.archiveCourse(userId, courseId);
    }

    @PostMapping("/courses/{courseId}/restore")
    public Map<String, Object> restoreCourse(@AuthenticationPrincipal Long userId,
                                             @PathVariable long courseId) {
        return service.restoreCourse(userId, courseId);
    }

    @PutMapping("/courses/{courseId}/lessons/{lessonId}")
    public Map<String, Object> updateLesson(@AuthenticationPrincipal Long userId,
                                            @PathVariable long courseId,
                                            @PathVariable long lessonId,
                                            @Valid @RequestBody ChefRequest.Lesson request) {
        return service.updateLesson(userId, courseId, lessonId, request);
    }

    @DeleteMapping("/courses/{courseId}/lessons/{lessonId}")
    public Map<String, Object> deleteLesson(@AuthenticationPrincipal Long userId,
                                            @PathVariable long courseId,
                                            @PathVariable long lessonId) {
        return service.deleteLesson(userId, courseId, lessonId);
    }

    @PostMapping("/courses/{courseId}/lessons/{lessonId}/restore")
    public Map<String, Object> restoreLesson(@AuthenticationPrincipal Long userId,
                                             @PathVariable long courseId,
                                             @PathVariable long lessonId) {
        return service.restoreLesson(userId, courseId, lessonId);
    }

    @PostMapping("/courses/{courseId}/lessons")
    public Map<String, Object> addLesson(@AuthenticationPrincipal Long userId,
                                         @PathVariable long courseId,
                                         @Valid @RequestBody ChefRequest.Lesson request) {
        return service.addLesson(userId, courseId, request);
    }
}
