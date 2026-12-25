CREATE TABLE IF NOT EXISTS course_lesson_quizzes (
    lesson_id BIGINT NOT NULL,
    passing_score TINYINT NOT NULL DEFAULT 70,
    CONSTRAINT PK_course_lesson_quizzes PRIMARY KEY (lesson_id),
    CONSTRAINT FK_course_lesson_quizzes_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_lesson_quizzes_passing_score CHECK (passing_score BETWEEN 1 AND 100)
);

CREATE TABLE IF NOT EXISTS course_lesson_quiz_questions (
    id BIGINT AUTO_INCREMENT NOT NULL,
    lesson_id BIGINT NOT NULL,
    position SMALLINT NOT NULL,
    prompt VARCHAR(1000) NOT NULL,
    option_a VARCHAR(500) NOT NULL,
    option_b VARCHAR(500) NOT NULL,
    option_c VARCHAR(500) NULL,
    option_d VARCHAR(500) NULL,
    correct_option CHAR(1) NOT NULL,
    CONSTRAINT PK_course_lesson_quiz_questions PRIMARY KEY (id),
    CONSTRAINT FK_course_lesson_quiz_questions_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_lesson_quiz_questions_position CHECK (position > 0),
    CONSTRAINT CK_course_lesson_quiz_questions_correct CHECK (correct_option IN ('A', 'B', 'C', 'D'))
);

CREATE TABLE IF NOT EXISTS course_lesson_quiz_attempts (
    id BIGINT AUTO_INCREMENT NOT NULL,
    enrollment_id BIGINT NOT NULL,
    lesson_id BIGINT NOT NULL,
    score TINYINT NOT NULL,
    passed BOOLEAN NOT NULL,
    answers JSON NULL,
    attempted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT PK_course_lesson_quiz_attempts PRIMARY KEY (id),
    CONSTRAINT FK_course_lesson_quiz_attempts_enrollment FOREIGN KEY (enrollment_id) REFERENCES course_enrollments(id) ON DELETE CASCADE,
    CONSTRAINT FK_course_lesson_quiz_attempts_lesson FOREIGN KEY (lesson_id) REFERENCES course_lessons(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_lesson_quiz_attempts_score CHECK (score BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS course_final_quizzes (
    course_id BIGINT NOT NULL,
    passing_score TINYINT NOT NULL DEFAULT 70,
    CONSTRAINT PK_course_final_quizzes PRIMARY KEY (course_id),
    CONSTRAINT FK_course_final_quizzes_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_final_quizzes_passing_score CHECK (passing_score BETWEEN 1 AND 100)
);

CREATE TABLE IF NOT EXISTS course_final_quiz_questions (
    id BIGINT AUTO_INCREMENT NOT NULL,
    course_id BIGINT NOT NULL,
    position SMALLINT NOT NULL,
    prompt VARCHAR(1000) NOT NULL,
    option_a VARCHAR(500) NOT NULL,
    option_b VARCHAR(500) NOT NULL,
    option_c VARCHAR(500) NULL,
    option_d VARCHAR(500) NULL,
    correct_option CHAR(1) NOT NULL,
    CONSTRAINT PK_course_final_quiz_questions PRIMARY KEY (id),
    CONSTRAINT FK_course_final_quiz_questions_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_final_quiz_questions_position CHECK (position > 0),
    CONSTRAINT CK_course_final_quiz_questions_correct CHECK (correct_option IN ('A','B','C','D'))
);

CREATE TABLE IF NOT EXISTS course_final_quiz_attempts (
    id BIGINT AUTO_INCREMENT NOT NULL,
    enrollment_id BIGINT NOT NULL,
    course_id BIGINT NOT NULL,
    score TINYINT NOT NULL,
    passed BOOLEAN NOT NULL,
    answers JSON NULL,
    attempted_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT PK_course_final_quiz_attempts PRIMARY KEY (id),
    CONSTRAINT FK_course_final_quiz_attempts_enrollment FOREIGN KEY (enrollment_id) REFERENCES course_enrollments(id) ON DELETE CASCADE,
    CONSTRAINT FK_course_final_quiz_attempts_course FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE,
    CONSTRAINT CK_course_final_quiz_attempts_score CHECK (score BETWEEN 0 AND 100)
);

CREATE TABLE IF NOT EXISTS course_certificates (
    id BIGINT AUTO_INCREMENT NOT NULL,
    enrollment_id BIGINT NOT NULL,
    certificate_code VARCHAR(40) NOT NULL,
    issued_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT PK_course_certificates PRIMARY KEY (id),
    CONSTRAINT UQ_course_certificates_enrollment UNIQUE (enrollment_id),
    CONSTRAINT UQ_course_certificates_code UNIQUE (certificate_code),
    CONSTRAINT FK_course_certificates_enrollment FOREIGN KEY (enrollment_id) REFERENCES course_enrollments(id) ON DELETE CASCADE
);
