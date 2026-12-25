USE mealicious;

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
    CONSTRAINT FK_course_certificates_enrollment FOREIGN KEY (enrollment_id)
        REFERENCES course_enrollments(id) ON DELETE CASCADE
);

INSERT INTO course_final_quizzes (course_id, passing_score)
SELECT id, 70 FROM courses WHERE slug = 'bep-y-tai-gia-pasta-tuoi'
ON DUPLICATE KEY UPDATE passing_score = VALUES(passing_score);

DELETE q
FROM course_final_quiz_questions q
JOIN courses c ON c.id = q.course_id
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi';

INSERT INTO course_final_quiz_questions
    (course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, q.position, q.prompt, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option
FROM courses c
JOIN (
    SELECT 1 AS position, 'Nguyên liệu cơ bản để làm pasta tươi kiểu trứng là gì?' AS prompt,
           'Bột mì và trứng' AS option_a, 'Gạo và sữa' AS option_b,
           'Khoai tây và kem' AS option_c, 'Bột bắp và nước ép' AS option_d, 'A' AS correct_option
    UNION ALL SELECT 2, 'Muối trong nước luộc pasta giúp ích điều gì?',
           'Làm sợi mì ngọt hơn', 'Nêm vị cho sợi mì từ bên trong',
           'Giúp nước sôi ở nhiệt độ thấp', 'Thay thế hoàn toàn nước sốt', 'B'
    UNION ALL SELECT 3, 'Sau khi nhào, vì sao nên để bột pasta nghỉ?',
           'Để bột tự chín', 'Để bột chuyển thành nước',
           'Để bột thư giãn, dễ cán và ít co lại', 'Để không cần cán bột', 'C'
    UNION ALL SELECT 4, 'Dấu hiệu bột pasta được nhào đạt là gì?',
           'Bột khô vụn hoàn toàn', 'Bột lỏng như súp',
           'Bột nóng và đổi màu', 'Khối bột tương đối mịn, đàn hồi', 'D'
    UNION ALL SELECT 5, 'Khi cán bột, nên làm gì để độ dày đồng đều?',
           'Giảm dần độ dày qua từng lượt cán', 'Cán một lượt thật mạnh',
           'Chỉ cán ở phần giữa', 'Thêm nước liên tục', 'A'
    UNION ALL SELECT 6, 'Vì sao nên áo nhẹ bột mì khi tạo hình sợi pasta?',
           'Làm sợi mì chín nhanh gấp đôi', 'Hạn chế sợi dính vào nhau',
           'Thay cho việc luộc mì', 'Tạo vị ngọt cho sợi mì', 'B'
    UNION ALL SELECT 7, 'Nên cho pasta tươi vào nồi khi nào?',
           'Khi nước còn lạnh', 'Trước khi đổ nước vào nồi',
           'Khi nước đã sôi', 'Sau khi tắt bếp và để nguội', 'C'
    UNION ALL SELECT 8, 'Cách kiểm tra pasta đã chín phù hợp nhất là gì?',
           'Chờ đến khi sợi tan ra', 'Chỉ nhìn màu nước luộc',
           'Luộc cố định một giờ', 'Nếm thử để kiểm tra độ chín và độ dai', 'D'
    UNION ALL SELECT 9, 'Để sốt bám tốt hơn lên pasta, có thể làm gì?',
           'Trộn mì với sốt khi mì vừa chín', 'Rửa mì thật lâu bằng nước lạnh',
           'Để mì khô qua đêm', 'Thêm dầu vào mì sau khi bày đĩa', 'A'
    UNION ALL SELECT 10, 'Thành phẩm pasta tươi đạt yêu cầu nên có đặc điểm nào?',
           'Sợi nhão, vỡ và không có sốt', 'Sợi chín vừa, giữ được độ dai và hòa quyện với sốt',
           'Sợi sống hoàn toàn', 'Sợi dính thành một khối lớn', 'B'
) q
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi';

DELETE qq
FROM course_lesson_quiz_questions qq
JOIN course_lessons cl ON cl.id = qq.lesson_id
JOIN courses c ON c.id = cl.course_id
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi';

INSERT INTO course_lesson_quizzes (lesson_id, passing_score)
SELECT cl.id, 70
FROM course_lessons cl
JOIN courses c ON c.id = cl.course_id
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi' AND cl.is_archived = 0
ON DUPLICATE KEY UPDATE passing_score = VALUES(passing_score);

INSERT INTO course_lesson_quiz_questions
    (lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, q.position, q.prompt, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_option
FROM course_lessons cl
JOIN courses c ON c.id = cl.course_id
JOIN (
    SELECT 1 AS lesson_position, 1 AS position,
           'Trước khi bắt đầu làm pasta, nên chuẩn bị gì?' AS prompt,
           'Nguyên liệu và dụng cụ cần dùng' AS option_a, 'Chỉ cần một chiếc đĩa' AS option_b,
           'Chỉ cần bật bếp' AS option_c, 'Không cần chuẩn bị' AS option_d, 'A' AS correct_option
    UNION ALL SELECT 1, 2, 'Nguyên liệu cơ bản của bột pasta tươi trong bài học là gì?',
           'Gạo và sữa', 'Bột mì và trứng', 'Khoai tây và kem', 'Bột bắp và nước ép', 'B'
    UNION ALL SELECT 1, 3, 'Vì sao cần cân đong nguyên liệu trước khi trộn?',
           'Để tăng thời gian nấu', 'Để không cần nhào bột',
           'Giúp tỷ lệ bột ổn định và dễ kiểm soát', 'Để thay thế việc nghỉ bột', 'C'
    UNION ALL SELECT 1, 4, 'Thói quen vệ sinh phù hợp trước khi chế biến là gì?',
           'Dùng chung dao cho mọi việc', 'Để nguyên liệu ngoài trời lâu',
           'Bỏ qua vệ sinh dụng cụ', 'Rửa tay và làm sạch mặt bàn', 'D'
    UNION ALL SELECT 1, 5, 'Dụng cụ cắt pasta nên được sử dụng như thế nào?',
           'Cẩn thận trên bề mặt ổn định', 'Đưa lưỡi dao về phía tay',
           'Cắt khi nguyên liệu đang cầm trên tay', 'Dùng dao cùn và tăng lực', 'A'
    UNION ALL SELECT 2, 1, 'Sau khi trộn, dấu hiệu nào cho thấy bột cần được nhào tiếp?',
           'Bột còn rời rạc, chưa kết thành khối', 'Bột đã mịn và đàn hồi',
           'Bột đã được cán thành lá', 'Bột đã được cắt thành sợi', 'A'
    UNION ALL SELECT 2, 2, 'Mục đích chính của việc nhào bột pasta là gì?',
           'Làm bột chín trước', 'Tạo khối bột mịn và có độ đàn hồi',
           'Làm bột tan thành chất lỏng', 'Tạo màu cho bột', 'B'
    UNION ALL SELECT 2, 3, 'Sau khi nhào, vì sao cần để bột nghỉ?',
           'Để bột tự chuyển thành sợi', 'Để làm bột đông cứng',
           'Giúp bột thư giãn để cán dễ hơn', 'Để không cần cán bột', 'C'
    UNION ALL SELECT 2, 4, 'Khi cán pasta, cách nào giúp miếng bột đều hơn?',
           'Cán thật mạnh trong một lượt', 'Chỉ cán một mép bột',
           'Thêm nước sau mỗi lượt cán', 'Cán mỏng dần qua từng lượt', 'D'
    UNION ALL SELECT 2, 5, 'Nếu bột co lại khi cán, nên làm gì?',
           'Để bột nghỉ thêm rồi cán tiếp', 'Kéo giật bột thật mạnh',
           'Ngâm bột vào nước', 'Bỏ qua và cắt ngay', 'A'
) q ON q.lesson_position = cl.position
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi' AND cl.is_archived = 0;

UPDATE lesson_progress lp
JOIN course_lessons cl ON cl.id = lp.lesson_id
JOIN courses c ON c.id = cl.course_id
SET lp.status = 'in_progress', lp.completed_at = NULL
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi'
  AND cl.is_archived = 0
  AND lp.status = 'completed'
  AND EXISTS (
      SELECT 1 FROM course_lesson_quiz_questions q WHERE q.lesson_id = cl.id
  )
  AND NOT EXISTS (
      SELECT 1 FROM course_lesson_quiz_attempts qa
      WHERE qa.enrollment_id = lp.enrollment_id AND qa.lesson_id = cl.id AND qa.passed = 1
  );

DELETE cc
FROM course_certificates cc
JOIN course_enrollments e ON e.id = cc.enrollment_id
JOIN courses c ON c.id = e.course_id
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi'
  AND NOT EXISTS (
      SELECT 1 FROM course_final_quiz_attempts fa
      WHERE fa.enrollment_id = e.id AND fa.course_id = c.id AND fa.passed = 1
  );

UPDATE course_enrollments e
JOIN courses c ON c.id = e.course_id
SET e.status = 'active', e.completed_at = NULL
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi'
  AND e.status = 'completed'
  AND NOT EXISTS (
      SELECT 1 FROM course_final_quiz_attempts fa
      WHERE fa.enrollment_id = e.id AND fa.course_id = c.id AND fa.passed = 1
  );
