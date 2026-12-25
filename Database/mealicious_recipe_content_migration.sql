USE mealicious;

SET @chef_tip_exists = (
    SELECT COUNT(*)
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'recipes'
      AND COLUMN_NAME = 'chef_tip'
);
SET @chef_tip_ddl = IF(
    @chef_tip_exists = 0,
    'ALTER TABLE recipes ADD COLUMN chef_tip LONGTEXT NULL AFTER summary',
    'SELECT 1'
);
PREPARE add_chef_tip FROM @chef_tip_ddl;
EXECUTE add_chef_tip;
DEALLOCATE PREPARE add_chef_tip;

UPDATE recipes
SET chef_tip = CASE slug
    WHEN 'pasta-sot-ca-chua-hung-que' THEN 'Luộc mì vừa chín tới và giữ lại một ít nước luộc mì để sốt bám đều. Cho húng quế vào sau cùng để giữ hương thơm.'
    WHEN 'salad-rau-cu-mua-he' THEN 'Rau cần thật ráo trước khi trộn. Rưới sốt ngay trước khi ăn để salad giòn và không bị ra nước.'
    WHEN 'banh-tart-trai-cay' THEN 'Giữ bơ lạnh khi làm đế tart và để đế nguội hẳn trước khi cho kem vào; trái cây được xếp sát giờ dùng sẽ tươi đẹp hơn.'
    WHEN 'mi-y-sot-kem-nam' THEN 'Áp chảo nấm đến khi vàng và hơi se mặt rồi mới thêm kem. Nước luộc mì giúp điều chỉnh độ sánh mà không làm sốt quá ngấy.'
    WHEN 'ca-hoi-ap-chao' THEN 'Thấm cá thật khô, làm nóng chảo trước khi áp chảo và chỉ lật một lần để mặt cá vàng đẹp, bên trong vẫn mọng.'
    WHEN 'banh-mi-nuong-bo' THEN 'Để bơ mềm ở nhiệt độ phòng để phết mỏng đều. Nướng bánh vừa vàng rồi mới thêm bơ để bánh giữ độ giòn.'
END
WHERE slug IN (
    'pasta-sot-ca-chua-hung-que', 'salad-rau-cu-mua-he', 'banh-tart-trai-cay',
    'mi-y-sot-kem-nam', 'ca-hoi-ap-chao', 'banh-mi-nuong-bo'
) AND (chef_tip IS NULL OR TRIM(chef_tip) = '');

INSERT INTO recipe_ingredients (recipe_id, name, quantity, unit, position)
SELECT r.id, content.name, content.quantity, content.unit, content.position
FROM recipes r
JOIN (
    SELECT 'pasta-sot-ca-chua-hung-que' AS slug, 'Mì spaghetti' AS name, 200 AS quantity, 'g' AS unit, 1 AS position
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Cà chua chín', 300, 'g', 2
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Tỏi', 2, 'tép', 3
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Dầu ô liu', 15, 'ml', 4
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Húng quế tươi', 10, 'g', 5
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Phô mai Parmesan', 25, 'g', 6
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Xà lách', 150, 'g', 1
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Cà chua bi', 150, 'g', 2
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Dưa leo', 1, 'quả', 3
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Ớt chuông', 0.5, 'quả', 4
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Dầu ô liu', 15, 'ml', 5
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Nước cốt chanh', 10, 'ml', 6
    UNION ALL SELECT 'banh-tart-trai-cay', 'Bột mì đa dụng', 200, 'g', 1
    UNION ALL SELECT 'banh-tart-trai-cay', 'Bơ lạt lạnh', 100, 'g', 2
    UNION ALL SELECT 'banh-tart-trai-cay', 'Đường', 70, 'g', 3
    UNION ALL SELECT 'banh-tart-trai-cay', 'Trứng gà', 1, 'quả', 4
    UNION ALL SELECT 'banh-tart-trai-cay', 'Sữa tươi', 250, 'ml', 5
    UNION ALL SELECT 'banh-tart-trai-cay', 'Bột bắp', 20, 'g', 6
    UNION ALL SELECT 'banh-tart-trai-cay', 'Trái cây tươi các loại', 200, 'g', 7
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Mì Ý', 200, 'g', 1
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Nấm mỡ hoặc nấm nâu', 200, 'g', 2
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Kem tươi', 150, 'ml', 3
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Bơ lạt', 20, 'g', 4
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Tỏi', 2, 'tép', 5
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Phô mai Parmesan', 25, 'g', 6
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Phi lê cá hồi', 300, 'g', 1
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Bơ lạt', 20, 'g', 2
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Dầu ô liu', 10, 'ml', 3
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Chanh vàng', 0.5, 'quả', 4
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Tỏi', 2, 'tép', 5
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Muối và tiêu', NULL, 'vừa đủ', 6
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Bánh mì lát', 4, 'lát', 1
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Bơ lạt mềm', 40, 'g', 2
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Mật ong', 10, 'ml', 3
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Muối mịn', 1, 'nhúm', 4
) AS content ON content.slug = r.slug
WHERE NOT EXISTS (
    SELECT 1 FROM recipe_ingredients ri
    WHERE ri.recipe_id = r.id AND ri.position = content.position
);

INSERT INTO recipe_steps (recipe_id, title, instruction, duration_minutes, position)
SELECT r.id, content.title, content.instruction, content.duration_minutes, content.position
FROM recipes r
JOIN (
    SELECT 'pasta-sot-ca-chua-hung-que' AS slug, 'Sơ chế nguyên liệu' AS title,
           'Rửa cà chua và húng quế. Băm nhỏ tỏi, cắt cà chua thành hạt lựu và bào Parmesan.' AS instruction,
           5 AS duration_minutes, 1 AS position
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Luộc mì',
           'Đun sôi nước, nêm muối rồi luộc mì theo thời gian trên bao bì đến khi vừa chín tới. Giữ lại một cốc nước luộc mì.',
           10, 2
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Nấu sốt cà chua',
           'Phi thơm tỏi với dầu ô liu, cho cà chua vào đảo đến mềm và nêm muối tiêu vừa ăn.',
           8, 3
    UNION ALL SELECT 'pasta-sot-ca-chua-hung-que', 'Trộn mì và hoàn thiện',
           'Cho mì vào chảo sốt, thêm từng ít nước luộc mì để sốt áo đều. Tắt bếp, trộn húng quế và Parmesan rồi dùng nóng.',
           2, 4
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Rửa và làm ráo rau',
           'Rửa sạch xà lách, cà chua, dưa leo và ớt chuông. Để rau thật ráo để sốt không bị loãng.',
           7, 1
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Cắt rau củ',
           'Xé xà lách vừa ăn, bổ đôi cà chua bi, thái lát dưa leo và cắt ớt chuông thành miếng mỏng.',
           5, 2
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Pha sốt',
           'Khuấy dầu ô liu với nước cốt chanh, một ít muối và tiêu cho hòa quyện.',
           2, 3
    UNION ALL SELECT 'salad-rau-cu-mua-he', 'Trộn và trình bày',
           'Trộn rau củ nhẹ tay với sốt ngay trước khi ăn. Nếm lại và điều chỉnh gia vị.',
           1, 4
    UNION ALL SELECT 'banh-tart-trai-cay', 'Làm đế tart',
           'Trộn bột mì với đường, thêm bơ lạnh cắt hạt lựu và bóp nhanh đến khi hỗn hợp giống vụn bánh. Thêm trứng, gom bột thành khối.',
           10, 1
    UNION ALL SELECT 'banh-tart-trai-cay', 'Nướng đế',
           'Bọc kín khối bột và làm lạnh 20 phút. Cán bột, lót khuôn, dùng nĩa xăm đáy rồi nướng ở 180°C đến khi vàng.',
           30, 2
    UNION ALL SELECT 'banh-tart-trai-cay', 'Nấu kem sữa',
           'Hòa bột bắp với một ít sữa. Đun phần sữa còn lại với đường, cho hỗn hợp bột bắp vào khuấy đến khi kem sánh rồi để nguội.',
           10, 3
    UNION ALL SELECT 'banh-tart-trai-cay', 'Lắp ráp bánh',
           'Cho kem đã nguội vào đế tart, xếp trái cây đã rửa và để ráo lên trên. Làm lạnh nhẹ trước khi cắt bánh.',
           5, 4
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Sơ chế và luộc mì',
           'Lau sạch nấm rồi thái lát, băm tỏi. Luộc mì trong nước muối đến vừa chín, giữ lại một ít nước luộc.',
           10, 1
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Áp chảo nấm',
           'Đun chảy bơ, cho nấm vào áp chảo đến khi vàng và hơi se mặt. Thêm tỏi, đảo nhanh cho thơm.',
           6, 2
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Nấu sốt kem',
           'Hạ lửa vừa, rót kem tươi vào chảo và khuấy nhẹ. Nêm muối tiêu, thêm Parmesan và điều chỉnh độ sánh bằng nước luộc mì.',
           5, 3
    UNION ALL SELECT 'mi-y-sot-kem-nam', 'Trộn mì và dùng nóng',
           'Cho mì vào sốt, đảo đều để mì thấm. Rắc thêm Parmesan và tiêu trước khi thưởng thức.',
           2, 4
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Chuẩn bị cá hồi',
           'Thấm khô phi lê cá hồi, kiểm tra xương dăm rồi nêm muối tiêu nhẹ ở cả hai mặt.',
           5, 1
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Áp chảo mặt da',
           'Làm nóng chảo với dầu ô liu. Đặt cá xuống chảo, mặt da áp xuống trước và giữ yên để da vàng giòn.',
           5, 2
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Lật cá và làm thơm bơ',
           'Lật cá, thêm bơ và tỏi đập dập. Nghiêng chảo, rưới bơ nóng lên mặt cá đến khi cá vừa chín.',
           4, 3
    UNION ALL SELECT 'ca-hoi-ap-chao', 'Nghỉ cá và hoàn thiện',
           'Gắp cá ra đĩa nghỉ vài phút, vắt chanh lên trên và dùng cùng rau củ hoặc món ăn kèm.',
           3, 4
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Chuẩn bị bánh mì',
           'Để bơ mềm ở nhiệt độ phòng. Phết một lớp bơ mỏng đều lên một mặt của từng lát bánh.',
           2, 1
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Nướng bánh mì',
           'Làm nóng chảo hoặc máy nướng. Nướng bánh đến khi mặt ngoài vàng giòn, lật một lần nếu dùng chảo.',
           5, 2
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Hoàn thiện vị',
           'Rưới một ít mật ong và thêm nhúm muối mịn để cân bằng vị béo ngọt.',
           1, 3
    UNION ALL SELECT 'banh-mi-nuong-bo', 'Dọn ăn',
           'Dùng bánh khi còn nóng giòn, có thể ăn kèm trái cây hoặc trứng cho bữa sáng đủ năng lượng.',
           1, 4
) AS content ON content.slug = r.slug
WHERE NOT EXISTS (
    SELECT 1 FROM recipe_steps rs
    WHERE rs.recipe_id = r.id AND rs.position = content.position
);
