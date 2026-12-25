package com.mealicious.api.catalog;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class CatalogController {
    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/categories")
    public Map<String, Object> categories() {
        return catalogService.categories();
    }

    @GetMapping("/courses")
    public List<Map<String, Object>> courses(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String level) {
        return catalogService.courses(q, category, level);
    }

    @GetMapping("/courses/{idOrSlug}")
    public Map<String, Object> course(@AuthenticationPrincipal Long userId, @PathVariable String idOrSlug) {
        return catalogService.course(idOrSlug, userId);
    }

    @GetMapping("/chefs")
    public List<Map<String, Object>> chefs(@RequestParam(required = false) String q) {
        return catalogService.chefs(q);
    }

    @GetMapping("/chefs/{idOrSlug}")
    public Map<String, Object> chef(@PathVariable String idOrSlug) {
        return catalogService.chef(idOrSlug);
    }
}
