USE mealicious;

INSERT INTO recipe_categories (name, slug) VALUES
    ('Món Ý', 'mon-y'),
    ('Ăn lành mạnh', 'an-lanh-manh'),
    ('Làm bánh', 'lam-banh'),
    ('Món chính', 'mon-chinh'),
    ('Bữa sáng', 'bua-sang')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO course_categories (name, slug) VALUES
    ('Ẩm thực Ý', 'am-thuc-y'),
    ('Làm bánh', 'lam-banh'),
    ('Ăn lành mạnh', 'an-lanh-manh'),
    ('Kỹ thuật bếp', 'ky-thuat-bep'),
    ('Món chính', 'mon-chinh')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO chefs (full_name, title, bio, avatar_url, years_experience, is_featured)
SELECT 'Trần Minh Anh', 'Bếp trưởng · Ẩm thực Ý',
       'Chia sẻ kỹ thuật nấu ăn tinh tế, dễ áp dụng tại căn bếp gia đình.',
       'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=700&q=85',
       12, 1
WHERE NOT EXISTS (SELECT 1 FROM chefs WHERE full_name = 'Trần Minh Anh');

INSERT INTO chefs (full_name, title, bio, avatar_url, years_experience, is_featured)
SELECT 'Linh Phạm', 'Chuyên gia làm bánh',
       'Biến những công thức làm bánh phức tạp thành trải nghiệm thú vị.',
       'https://images.unsplash.com/photo-1583394293214-28ded15ee548?auto=format&fit=crop&w=700&q=85',
       9, 1
WHERE NOT EXISTS (SELECT 1 FROM chefs WHERE full_name = 'Linh Phạm');

INSERT INTO chefs (full_name, title, bio, avatar_url, years_experience, is_featured)
SELECT 'Hoàng Nam', 'Đầu bếp món Việt',
       'Tôn vinh nguyên liệu địa phương và hương vị Việt hiện đại.',
       'https://images.unsplash.com/photo-1581299894007-aaa50297cf16?auto=format&fit=crop&w=700&q=85',
       10, 1
WHERE NOT EXISTS (SELECT 1 FROM chefs WHERE full_name = 'Hoàng Nam');

INSERT INTO chefs (full_name, title, bio, avatar_url, years_experience, is_featured)
SELECT 'Minh Quang', 'Đầu bếp món chính',
       'Chia sẻ những món ăn ngon, thực tế cho căn bếp gia đình.',
       'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=700&q=85',
       8, 0
WHERE NOT EXISTS (SELECT 1 FROM chefs WHERE full_name = 'Minh Quang');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Pasta sốt cà chua & húng quế', 'pasta-sot-ca-chua-hung-que',
       'Món pasta đơn giản với sốt cà chua và húng quế tươi.',
       'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=900&q=85',
       'easy', 10, 15, 2, 0, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Trần Minh Anh'
WHERE rc.slug = 'mon-y' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'pasta-sot-ca-chua-hung-que');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Salad rau củ mùa hè', 'salad-rau-cu-mua-he',
       'Salad tươi mát với rau củ theo mùa.',
       'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85',
       'easy', 15, 0, 2, 0, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Linh Phạm'
WHERE rc.slug = 'an-lanh-manh' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'salad-rau-cu-mua-he');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Bánh tart trái cây', 'banh-tart-trai-cay',
       'Tart giòn thơm với kem và trái cây tươi.',
       'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85',
       'medium', 25, 30, 6, 99000, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Trần Minh Anh'
WHERE rc.slug = 'lam-banh' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'banh-tart-trai-cay');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Mì Ý sốt kem nấm', 'mi-y-sot-kem-nam',
       'Mì Ý sốt kem nấm béo thơm, dễ thực hiện.',
       'https://images.unsplash.com/photo-1645112411341-6c4fd023714a?auto=format&fit=crop&w=900&q=85',
       'easy', 10, 20, 2, 79000, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Minh Quang'
WHERE rc.slug = 'mon-y' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'mi-y-sot-kem-nam');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Cá hồi áp chảo', 'ca-hoi-ap-chao',
       'Cá hồi áp chảo vàng mặt, giữ vị ngọt tự nhiên.',
       'https://images.unsplash.com/photo-1467003909585-2f8a72700288?auto=format&fit=crop&w=900&q=85',
       'medium', 10, 25, 2, 129000, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Linh Phạm'
WHERE rc.slug = 'mon-chinh' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'ca-hoi-ap-chao');

INSERT INTO recipes
    (category_id, chef_id, title, slug, summary, image_url, difficulty,
     prep_time_minutes, cook_time_minutes, servings, price_amount, status, published_at)
SELECT rc.id, ch.id, 'Bánh mì nướng bơ', 'banh-mi-nuong-bo',
       'Bữa sáng nhanh với bánh mì nướng bơ thơm.',
       'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=900&q=85',
       'easy', 5, 7, 2, 0, 'published', CURRENT_TIMESTAMP(6)
FROM recipe_categories rc JOIN chefs ch ON ch.full_name = 'Trần Minh Anh'
WHERE rc.slug = 'bua-sang' AND NOT EXISTS
    (SELECT 1 FROM recipes WHERE slug = 'banh-mi-nuong-bo');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Bếp Ý tại gia: Pasta tươi chuẩn vị', 'bep-y-tai-gia-pasta-tuoi',
       'Tự tay làm pasta tươi và các loại sốt Ý cơ bản.',
       'Khóa học giới thiệu kỹ thuật nhào bột, cán pasta và nấu sốt.',
       'https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=900&q=85',
       'beginner', 299000, 360, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Trần Minh Anh'
WHERE cc.slug = 'am-thuc-y' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'bep-y-tai-gia-pasta-tuoi');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Nghệ thuật làm bánh hiện đại', 'nghe-thuat-lam-banh-hien-dai',
       'Nắm vững kỹ thuật làm bánh hiện đại từ cơ bản đến nâng cao.',
       'Thực hành các kỹ thuật trộn bột, nướng bánh và trang trí.',
       'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=900&q=85',
       'intermediate', 399000, 540, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Linh Phạm'
WHERE cc.slug = 'lam-banh' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'nghe-thuat-lam-banh-hien-dai');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Nấu ăn lành mạnh mỗi ngày', 'nau-an-lanh-manh-moi-ngay',
       'Lên thực đơn cân bằng và chế biến món ăn lành mạnh.',
       'Tìm hiểu cách chọn nguyên liệu và cân bằng dinh dưỡng.',
       'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
       'beginner', 249000, 270, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Hoàng Nam'
WHERE cc.slug = 'an-lanh-manh' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'nau-an-lanh-manh-moi-ngay');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Kỹ thuật dao và sơ chế chuyên nghiệp', 'ky-thuat-dao-so-che',
       'Thực hành kỹ thuật dao và quy trình sơ chế nguyên liệu.',
       'Học cách sử dụng dao an toàn và chuẩn bị nguyên liệu.',
       'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?auto=format&fit=crop&w=900&q=85',
       'beginner', 199000, 225, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Trần Minh Anh'
WHERE cc.slug = 'ky-thuat-bep' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'ky-thuat-dao-so-che');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Bữa tối nhanh trong 30 phút', 'bua-toi-nhanh-30-phut',
       'Chuẩn bị bữa tối ngon miệng trong thời gian ngắn.',
       'Gợi ý quy trình chuẩn bị và nấu các món chính nhanh.',
       'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=900&q=85',
       'beginner', 229000, 315, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Minh Quang'
WHERE cc.slug = 'mon-chinh' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'bua-toi-nhanh-30-phut');

INSERT INTO courses
    (category_id, chef_id, title, slug, summary, description, image_url, level,
     price_amount, duration_minutes, status, published_at)
SELECT cc.id, ch.id, 'Món tráng miệng chuẩn nhà hàng', 'mon-trang-mieng-nha-hang',
       'Hoàn thiện món tráng miệng đẹp mắt theo phong cách nhà hàng.',
       'Thực hành các món tráng miệng và kỹ thuật trình bày.',
       'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=85',
       'advanced', 349000, 405, 'published', CURRENT_TIMESTAMP(6)
FROM course_categories cc JOIN chefs ch ON ch.full_name = 'Linh Phạm'
WHERE cc.slug = 'lam-banh' AND NOT EXISTS
    (SELECT 1 FROM courses WHERE slug = 'mon-trang-mieng-nha-hang');

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Giới thiệu khóa học', 'Tổng quan nội dung và dụng cụ cần chuẩn bị.', 600, 1, 1
FROM courses WHERE slug = 'bep-y-tai-gia-pasta-tuoi'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Nhào bột pasta tươi', 'Thực hành trộn và nhào bột pasta cơ bản.', 1200, 2, 0
FROM courses WHERE slug = 'bep-y-tai-gia-pasta-tuoi'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Giới thiệu khóa học', 'Tổng quan nguyên liệu và dụng cụ làm bánh.', 600, 1, 1
FROM courses WHERE slug = 'nghe-thuat-lam-banh-hien-dai'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Kỹ thuật trộn bột', 'Làm quen với các phương pháp trộn bột cơ bản.', 1500, 2, 0
FROM courses WHERE slug = 'nghe-thuat-lam-banh-hien-dai'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Giới thiệu dinh dưỡng cân bằng', 'Nguyên tắc chọn nguyên liệu cho bữa ăn lành mạnh.', 600, 1, 1
FROM courses WHERE slug = 'nau-an-lanh-manh-moi-ngay'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Chuẩn bị thực đơn trong tuần', 'Cách lên kế hoạch bữa ăn và sơ chế trước.', 1200, 2, 0
FROM courses WHERE slug = 'nau-an-lanh-manh-moi-ngay'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Giới thiệu dụng cụ bếp', 'Nhận biết các loại dao và cách sử dụng an toàn.', 600, 1, 1
FROM courses WHERE slug = 'ky-thuat-dao-so-che'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Kỹ thuật sơ chế rau củ', 'Thực hành các kiểu cắt và sơ chế rau củ.', 1200, 2, 0
FROM courses WHERE slug = 'ky-thuat-dao-so-che'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Lập kế hoạch bữa tối', 'Chuẩn bị nguyên liệu và sắp xếp thứ tự nấu.', 600, 1, 1
FROM courses WHERE slug = 'bua-toi-nhanh-30-phut'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Chế biến món chính nhanh', 'Thực hành quy trình nấu món ăn tiết kiệm thời gian.', 1200, 2, 0
FROM courses WHERE slug = 'bua-toi-nhanh-30-phut'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);

INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Giới thiệu món tráng miệng', 'Tổng quan kỹ thuật và cách chuẩn bị nguyên liệu.', 600, 1, 1
FROM courses WHERE slug = 'mon-trang-mieng-nha-hang'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 1);
INSERT INTO course_lessons (course_id, title, description, duration_seconds, position, is_preview)
SELECT id, 'Hoàn thiện và trình bày món', 'Thực hành hoàn thiện món tráng miệng đẹp mắt.', 1500, 2, 0
FROM courses WHERE slug = 'mon-trang-mieng-nha-hang'
  AND NOT EXISTS (SELECT 1 FROM course_lessons WHERE course_id = courses.id AND position = 2);
