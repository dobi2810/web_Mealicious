USE mealicious;

ALTER TABLE payments
    DROP CHECK CK_payments_status,
    ADD COLUMN attempt_number TINYINT UNSIGNED NOT NULL DEFAULT 1 AFTER status,
    ADD COLUMN expires_at DATETIME(6) NULL AFTER attempt_number,
    ADD CONSTRAINT CK_payments_status
        CHECK (status IN ('pending', 'succeeded', 'failed', 'cancelled', 'expired', 'refunded')),
    ADD CONSTRAINT CK_payments_attempt_positive CHECK (attempt_number > 0),
    ADD CONSTRAINT UQ_payments_enrollment_attempt UNIQUE (enrollment_id, attempt_number);

UPDATE payments
SET expires_at = DATE_ADD(created_at, INTERVAL 15 MINUTE)
WHERE status = 'pending' AND expires_at IS NULL;
