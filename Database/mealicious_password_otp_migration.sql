USE mealicious;

CREATE TABLE IF NOT EXISTS password_reset_codes (
    id BIGINT AUTO_INCREMENT NOT NULL,
    user_id BIGINT NOT NULL,
    code_hash VARCHAR(255) NOT NULL,
    failed_attempts TINYINT UNSIGNED NOT NULL DEFAULT 0,
    expires_at DATETIME(6) NOT NULL,
    consumed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT PK_password_reset_codes PRIMARY KEY (id),
    CONSTRAINT FK_password_reset_codes_users FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT CK_password_reset_codes_failed_attempts CHECK (failed_attempts <= 5)
);

SET @password_reset_index_exists = (
    SELECT COUNT(*)
    FROM information_schema.statistics
    WHERE table_schema = DATABASE()
      AND table_name = 'password_reset_codes'
      AND index_name = 'IX_password_reset_codes_user_created'
);

SET @password_reset_index_sql = IF(
    @password_reset_index_exists = 0,
    'CREATE INDEX IX_password_reset_codes_user_created ON password_reset_codes (user_id, created_at)',
    'SELECT 1'
);

PREPARE password_reset_index_statement FROM @password_reset_index_sql;
EXECUTE password_reset_index_statement;
DEALLOCATE PREPARE password_reset_index_statement;
