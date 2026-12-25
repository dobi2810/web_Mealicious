USE mealicious;

-- Run once on databases created before user roles were added.
ALTER TABLE users
    ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'STUDENT' AFTER password_hash;

ALTER TABLE users
    ADD CONSTRAINT CK_users_role CHECK (role IN ('STUDENT', 'CHEF', 'ADMIN'));
