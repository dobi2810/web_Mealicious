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

-- Cap nhat video va mo ta cho 12 bai hoc hien co.
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Tổng quan hành trình học, nguyên liệu, dụng cụ và quy tắc an toàn khi thực hành pasta tươi.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Nhào bột, kiểm tra độ đàn hồi, ủ bột và bước cán thành lớp bột đều.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195650/3195650-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1800
WHERE c.slug = 'bep-y-tai-gia-pasta-tuoi' AND cl.position = 2;

UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Giới thiệu dụng cụ làm bánh, nguyên liệu cơ bản, cách cân đo và quy trình làm việc sạch.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195652/3195652-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'nghe-thuat-lam-banh-hien-dai' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Phân biệt trộn nhanh, trộn cuộn và trộn chiffon; nhận biết trạng thái bột đạt chuẩn.',
    cl.video_url = 'https://videos.pexels.com/video-files/4438084/4438084-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1800
WHERE c.slug = 'nghe-thuat-lam-banh-hien-dai' AND cl.position = 2;

UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Nguyên tắc xây dựng đĩa ăn cân bằng protein, tinh bột, chất béo tốt và chất xơ.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'nau-an-lanh-manh-moi-ngay' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Lên thực đơn 7 ngày, sơ chế theo lô và bảo quản thực phẩm an toàn.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195650/3195650-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1500
WHERE c.slug = 'nau-an-lanh-manh-moi-ngay' AND cl.position = 2;

UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Nhận biết phần dao, cách cầm, tư thế đứng và quy tắc bảo quản dao.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195652/3195652-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'ky-thuat-dao-so-che' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Thực hành thái hạt lựu, lát mỏng, chẻ julienne và giữ nguyên liệu đồng đều.',
    cl.video_url = 'https://videos.pexels.com/video-files/4438084/4438084-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1500
WHERE c.slug = 'ky-thuat-dao-so-che' AND cl.position = 2;

UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Lập kế hoạch phục vụ, chuẩn bị bếp, chia bếp theo nhiệt độ và thứ tự nấu.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195394/3195394-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'bua-toi-nhanh-30-phut' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Tổ chức quy trình nấu đa công đoạn: áp chảo, luộc, xào và hoàn thiện trong 30 phút.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195650/3195650-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1500
WHERE c.slug = 'bua-toi-nhanh-30-phut' AND cl.position = 2;

UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Giới thiệu các thành phần của món tráng miệng và tiêu chí trình bày chuẩn nhà hàng.',
    cl.video_url = 'https://videos.pexels.com/video-files/3195652/3195652-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 600
WHERE c.slug = 'mon-trang-mieng-nha-hang' AND cl.position = 1;
UPDATE course_lessons cl JOIN courses c ON c.id = cl.course_id
SET cl.description = 'Hoàn thiện sốt, trang trí đĩa, cân bằng màu sắc và kiểm tra độ bền khi phục vụ.',
    cl.video_url = 'https://videos.pexels.com/video-files/4438084/4438084-hd_1920_1080_25fps.mp4',
    cl.duration_seconds = 1800
WHERE c.slug = 'mon-trang-mieng-nha-hang' AND cl.position = 2;

INSERT INTO course_lesson_quizzes (lesson_id, passing_score)
SELECT cl.id, 70 FROM course_lessons cl
WHERE NOT EXISTS (SELECT 1 FROM course_lesson_quizzes q WHERE q.lesson_id = cl.id);

-- Quiz cho tung bai hoc.
INSERT INTO course_lesson_quiz_questions (lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 1, 'Trước khi nhào pasta tươi nên chuẩn bị điều gì đầu tiên?', 'Nguyên liệu và dụng cụ', 'Chỉ cần lò nướng', 'Chỉ cần nước', 'Không cần chuẩn bị', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE c.slug='bep-y-tai-gia-pasta-tuoi' AND cl.position=1
  AND NOT EXISTS (SELECT 1 FROM course_lesson_quiz_questions qq WHERE qq.lesson_id=cl.id);
INSERT INTO course_lesson_quiz_questions (lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 2, 'Quy tắc an toàn quan trọng nhất khi làm việc trong bếp là gì?', 'Giữ khu vực sạch và bếp ổn định', 'Mở tất cả cửa bếp', 'Dùng tay không với dao', 'Bỏ qua hướng dẫn', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE c.slug='bep-y-tai-gia-pasta-tuoi' AND cl.position=1
  AND NOT EXISTS (SELECT 1 FROM course_lesson_quiz_questions qq WHERE qq.lesson_id=cl.id);

DELETE qq FROM course_lesson_quiz_questions qq
JOIN course_lessons cl ON cl.id = qq.lesson_id
JOIN courses c ON c.id = cl.course_id
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay',
                 'ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

-- Moi bai hoc co 5 cau hoi theo noi dung.
INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 1,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Muc tieu cua bai gioi thieu khoa hoc pasta la gi?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Buoc dau tien khi lam banh can on dinh la gi?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Noi dung cot loi cua bai dinh duong la gi?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Muc dich cua bai gioi thieu dung cu bếp la gi?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Yeu to dau tien cua ke hoach bua toi nhanh la gi?'
 ELSE 'Trinh bay mon trang mieng can dat tien tieu chi nao?' END,
'Chuan bi va to chuc dung cu', 'Can bang cac buoc va nguon nguyen lieu',
'Chi can tang toc', 'Bo qua kiem tra', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=1;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 3,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Tai sao can danh muc nguyen lieu truoc khi nau?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Vi sao can can dung luong nguyen lieu?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Vi sao nen phan chia bua an trong tuan?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Vi sao vi tri tay cam dao can on dinh?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Vi sao can uoc luong thoi gian tung mon?'
 ELSE 'Vi sao can quan tam den ty le mau sac tren dia?' END,
'Giam sai sot va giu tien trinh lien tuc', 'Lam tang so dung cu',
'Tang luong bot', 'Khong co tac dung', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=1;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 4,
'Yeu cau quan trong ve ve sinh khi thuc hanh la gi?',
'Ru tay va lam sach mat bang', 'Chi can ru nguyen lieu',
'Khong can lam sach', 'Dung chung dao cho moi nguyen lieu', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=1;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 5,
'Muc dich cua viec kiem tra ket qua cuoi moi buoc la gi?',
'Phat hien som loi va dieu chinh', 'Bo qua quy trinh',
'Lam giam chat luong', 'Tang nguy co sai sot', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=1;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 1,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Pasta duoc thanh form tot khi nao?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Trang thai bột đạt sau khi trộn là gì?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Lên thực đơn trong tuần cần ưu tiên điều gì?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Khi thái rau củ, nguyên liệu nên đồng đều để làm gì?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Quy trình nấu nhanh cần thực hiện theo thứ tự nào?'
 ELSE 'Trình bày món tráng miệng cần giữ nguyên tắc gì?' END,
'Dong deu va co chu trinh ro rang', 'Lam dong loat khong kiem tra',
'Tang so cong doan', 'Bo qua thu tu', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=2;

INSERT INTO course_final_quizzes (course_id, passing_score)
SELECT c.id, 70 FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay',
                 'ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang')
ON DUPLICATE KEY UPDATE passing_score = VALUES(passing_score);

DELETE qq FROM course_final_quiz_questions qq
JOIN courses c ON c.id=qq.course_id
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay',
                 'ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_final_quiz_questions
(course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, 1,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Quy trình pasta tươi bắt đầu bằng bước nào?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Nguyên tắc cơ bản để làm bánh ổn định là gì?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Bữa ăn lành mạnh nên cân bằng những nhóm nào?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Khi dùng dao, tư thế tay không cầm dao cần làm gì?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Chìa khóa để hoàn thành bữa tối trong 30 phút là gì?'
 ELSE 'Một món tráng miệng chuẩn nhà hàng cần đáp ứng điều gì?' END,
'Chuẩn bị, thực hành theo thứ tự và kiểm tra kết quả', 'Làm theo cảm tính',
'Bỏ qua cân đo', 'Chỉ tập trung trang trí', 'A'
FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_final_quiz_questions
(course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, 2, 'Vệ sinh khu vực làm bếp có vai trò gì?',
'Ngăn chéo nguồn lây nhiễm và giữ trật tự', 'Chỉ làm đẹp khu vực',
'Không cần thiết', 'Làm tăng thời gian nấu', 'A'
FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_final_quiz_questions
(course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, 3, 'Khi kiểm tra sản phẩm, tiêu chí nào quan trọng?',
'Đồng đều, an toàn và đạt yêu cầu kỹ thuật', 'Chỉ cần đẹp',
'Chỉ cần nhanh', 'Chỉ cần nhiều nguyên liệu', 'A'
FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_final_quiz_questions
(course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, 4, 'Khi thực hiện sai bước, người học nên làm gì?',
'Dừng, xác định nguyên nhân và điều chỉnh', 'Tăng nhiệt và tiếp tục',
'Bỏ qua sai lệch', 'Thay toàn bộ công thức', 'A'
FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_final_quiz_questions
(course_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT c.id, 5, 'Điều kiện hoàn thành khóa học trên Mealicious là gì?',
'Hoàn thành tất cả bài học và đạt ít nhất 70% Quiz tổng kết', 'Chỉ xem video',
'Chỉ đăng ký khóa học', 'Chỉ làm một bài quiz', 'A'
FROM courses c
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang');

INSERT INTO course_lesson_materials (lesson_id, title, file_url, position)
SELECT cl.id,
       CONCAT(c.title, ' - Hinh thanh pham'),
       c.image_url,
       1
FROM courses c JOIN course_lessons cl ON cl.course_id=c.id
WHERE c.slug IN ('bep-y-tai-gia-pasta-tuoi','nghe-thuat-lam-banh-hien-dai','nau-an-lanh-manh-moi-ngay','ky-thuat-dao-so-che','bua-toi-nhanh-30-phut','mon-trang-mieng-nha-hang')
  AND cl.position=2
  AND c.image_url IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM course_lesson_materials cm
      WHERE cm.lesson_id=cl.id AND cm.title LIKE '%Hinh thanh pham%'
  );

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 2,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Vi sao bot pasta can u bot truoc khi can?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Vi sao khong nen trộn bột quá lâu?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Vi sao thuc pham can giu theo lo?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Vi sao can giu dao tron va sach?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Vi sao can chuan bi nguyen lieu truoc khi bat bep?'
 ELSE 'Vi sao sot va trang tri can thuc hien khi mon con am?' END,
'Giữ kết cấu và kiểm soát kết quả', 'Lam tăng nhiệt độ',
'Lam bot nhanh hon', 'Giam gioi han nguyen lieu', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=2;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 3,
'Kiểm tra giữa quy trình nên tập trung vào điều gì?',
'Độ đồng đều, độ chín và vệ sinh', 'Chỉ về tốc độ',
'Chỉ về màu sắc', 'Không cần kiểm tra', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=2;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 4,
'Khi gặp sai lệch trong kỹ thuật thực hành, bước phù hợp là gì?',
'Dừng lại, phân tích nguyên nhân và điều chỉnh', 'Thêm nguyên liệu tùy ý',
'Bỏ qua và tiếp tục', 'Tăng lửa tối đa', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=2;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 5,
'Để hoàn thành bài thực hành, người học cần đạt điều gì?',
'Kiểm tra bài thực hành theo tiêu chí và đạt quiz', 'Chỉ xem video',
'Không làm quiz', 'Chỉ ghi nhớ tên nguyên liệu', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=2;

INSERT INTO course_lesson_quiz_questions
(lesson_id, position, prompt, option_a, option_b, option_c, option_d, correct_option)
SELECT cl.id, 2,
CASE c.slug
 WHEN 'bep-y-tai-gia-pasta-tuoi' THEN 'Buoc quan trong truoc khi can bot pasta la gi?'
 WHEN 'nghe-thuat-lam-banh-hien-dai' THEN 'Muc dich cua viec trộn bot la gi?'
 WHEN 'nau-an-lanh-manh-moi-ngay' THEN 'Quy trinh so che san giup ich dieu gi?'
 WHEN 'ky-thuat-dao-so-che' THEN 'Truoc khi so che, dau dao can o trang thai nao?'
 WHEN 'bua-toi-nhanh-30-phut' THEN 'Cach sap xep cong viec giup tiet kiem thoi gian la gi?'
 ELSE 'Trong trang tri mon an, yeu to nao can den dau tien?' END,
'Can bang quy trinh va do sach', 'Lam nhanh tuy tien',
'Khong can kiem tra', 'Chi dung mot nguyen lieu', 'A'
FROM course_lessons cl JOIN courses c ON c.id=cl.course_id
WHERE cl.position=1;

