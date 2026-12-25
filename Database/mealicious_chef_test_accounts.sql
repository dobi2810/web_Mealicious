USE mealicious;

START TRANSACTION;

INSERT INTO users (full_name, email, password_hash, role, status)
SELECT ch.full_name, demo.email,
       '$2a$10$ekNLa/yZ/f4UKT8S/YTn/.RUPKw7Cx9oADkmaDOV.Qd64yMtRfu46',
       'CHEF', 'active'
FROM (
    SELECT 'Trần Minh Anh' AS full_name, 'chef.minhanh@mealicious.test' AS email
    UNION ALL SELECT 'Linh Phạm', 'chef.linhpham@mealicious.test'
    UNION ALL SELECT 'Hoàng Nam', 'chef.hoangnam@mealicious.test'
    UNION ALL SELECT 'Minh Quang', 'chef.minhquang@mealicious.test'
) AS demo
JOIN chefs ch ON ch.full_name = demo.full_name
WHERE NOT EXISTS (
    SELECT 1 FROM users u WHERE u.email = demo.email
);

UPDATE chefs ch
JOIN (
    SELECT 'Trần Minh Anh' AS full_name, 'chef.minhanh@mealicious.test' AS email
    UNION ALL SELECT 'Linh Phạm', 'chef.linhpham@mealicious.test'
    UNION ALL SELECT 'Hoàng Nam', 'chef.hoangnam@mealicious.test'
    UNION ALL SELECT 'Minh Quang', 'chef.minhquang@mealicious.test'
) AS demo ON demo.full_name = ch.full_name
JOIN users u ON u.email = demo.email
SET ch.user_id = u.id
WHERE ch.user_id IS NULL OR ch.user_id = u.id;

UPDATE users u
JOIN chefs ch ON ch.user_id = u.id
JOIN (
    SELECT 'Trần Minh Anh' AS full_name, 'chef.minhanh@mealicious.test' AS email
    UNION ALL SELECT 'Linh Phạm', 'chef.linhpham@mealicious.test'
    UNION ALL SELECT 'Hoàng Nam', 'chef.hoangnam@mealicious.test'
    UNION ALL SELECT 'Minh Quang', 'chef.minhquang@mealicious.test'
) AS demo ON demo.full_name = ch.full_name AND demo.email = u.email
SET u.role = 'CHEF', u.status = 'active';

COMMIT;

SELECT u.email, u.role, ch.full_name AS chef_name
FROM users u
JOIN chefs ch ON ch.user_id = u.id
WHERE u.email IN (
    'chef.minhanh@mealicious.test',
    'chef.linhpham@mealicious.test',
    'chef.hoangnam@mealicious.test',
    'chef.minhquang@mealicious.test'
)
ORDER BY ch.id;
