USE mealicious;

ALTER TABLE course_lessons
    ADD COLUMN is_archived BOOLEAN NOT NULL DEFAULT 0 AFTER is_preview;
