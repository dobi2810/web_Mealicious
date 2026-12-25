package com.mealicious.api.admin;

import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Validated
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private final AdminService service;

    public AdminController(AdminService service) {
        this.service = service;
    }

    @GetMapping("/overview")
    public Map<String, Object> overview() {
        return service.overview();
    }

    @GetMapping("/users")
    public List<Map<String, Object>> users() {
        return service.users();
    }

    @PatchMapping("/users/{userId}/role")
    public Map<String, Object> updateRole(@AuthenticationPrincipal Long actorId,
                                          @PathVariable long userId,
                                          @Valid @RequestBody AdminRequest.Role request) {
        return service.updateRole(actorId, userId, request);
    }

    @PatchMapping("/users/{userId}/status")
    public Map<String, Object> updateAccountStatus(@AuthenticationPrincipal Long actorId,
                                                   @PathVariable long userId,
                                                   @Valid @RequestBody AdminRequest.AccountStatus request) {
        return service.updateAccountStatus(actorId, userId, request);
    }

    @GetMapping("/chefs")
    public List<Map<String, Object>> chefs() {
        return service.chefs();
    }

    @GetMapping("/recipes")
    public List<Map<String, Object>> recipes() {
        return service.recipes();
    }

    @PatchMapping("/recipes/{recipeId}/status")
    public Map<String, Object> updateRecipeStatus(@PathVariable long recipeId,
                                                  @Valid @RequestBody AdminRequest.ContentStatus request) {
        return service.updateRecipeStatus(recipeId, request);
    }

    @GetMapping("/courses")
    public List<Map<String, Object>> courses() {
        return service.courses();
    }

    @PatchMapping("/courses/{courseId}/status")
    public Map<String, Object> updateCourseStatus(@PathVariable long courseId,
                                                  @Valid @RequestBody AdminRequest.ContentStatus request) {
        return service.updateCourseStatus(courseId, request);
    }

}
