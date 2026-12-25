# Backend Mealicious

Tài liệu này giải thích backend của dự án Mealicious theo cách dễ theo dõi:
backend làm nhiệm vụ gì, mỗi file Java phụ trách phần nào, cách kết nối MySQL
và cách gọi API.

## 1. Backend là gì?

Backend là chương trình chạy trên máy chủ. Frontend gửi yêu cầu HTTP đến
backend; backend kiểm tra dữ liệu, đọc hoặc ghi MySQL rồi gửi kết quả JSON về.

```text
Trình duyệt (FE)
      │  HTTP + JSON
      ▼
Spring Boot (BE, cổng 8080)
      │  SQL
      ▼
MySQL (database mealicious)
```

Ví dụ khi đăng nhập:

1. Người dùng nhập email và mật khẩu ở website.
2. Frontend gửi `POST /api/auth/login` cùng dữ liệu JSON.
3. Backend tìm tài khoản trong MySQL và kiểm tra mật khẩu đã mã hóa BCrypt.
4. Nếu đúng, backend trả thông tin tài khoản và JWT.
5. Frontend gửi JWT trong những yêu cầu sau cần đăng nhập.

## 2. Cấu trúc thư mục và vai trò từng file

```text
BE/
├── pom.xml
├── README.md
└── src/
    ├── main/
    │   ├── java/com/mealicious/api/
    │   │   ├── MealiciousApiApplication.java
    │   │   ├── HealthController.java
    │   │   ├── admin/
    │   │   │   ├── AdminController.java
    │   │   │   ├── AdminRequest.java
    │   │   │   └── AdminService.java
    │   │   ├── auth/
    │   │   │   ├── AuthController.java
    │   │   │   ├── AuthRequest.java
    │   │   │   ├── AuthService.java
    │   │   │   ├── EmailService.java
    │   │   │   └── UserDto.java
    │   │   ├── catalog/
    │   │   │   ├── CatalogController.java
    │   │   │   └── CatalogService.java
    │   │   ├── chef/
    │   │   │   ├── ChefManagementController.java
    │   │   │   ├── ChefManagementService.java
    │   │   │   └── ChefRequest.java
    │   │   ├── config/
    │   │   │   ├── ApiExceptionHandler.java
    │   │   │   └── SecurityConfig.java
    │   │   ├── course/
    │   │   │   ├── LearningController.java
    │   │   │   ├── LearningService.java
    │   │   │   ├── PaymentController.java
    │   │   │   └── PaymentService.java
    │   │   ├── recipe/
    │   │   │   ├── RecipeController.java
    │   │   │   └── RecipeService.java
    │   │   └── security/
    │   │       ├── JwtAuthenticationFilter.java
    │   │       └── JwtService.java
    │   └── resources/
    │       ├── application.properties
    │       └── schema.sql
    └── test/java/com/mealicious/api/
        ├── auth/AuthServiceTest.java
        ├── course/PaymentServiceTest.java
        └── recipe/RecipeServiceTest.java
```

### Tệp cấu hình và khởi động

| File | Giải thích |
|---|---|
| `pom.xml` | Khai báo Java 17, Spring Boot, thư viện runtime và cấu hình build/test bằng Maven. |
| `MealiciousApiApplication.java` | Điểm bắt đầu của ứng dụng Spring Boot. |
| `HealthController.java` | Cung cấp `GET /api/health` để kiểm tra backend đang hoạt động. |
| `application.properties` | Cấu hình cổng, MySQL, JWT, SMTP và thời hạn/lượt thử thanh toán; có thể ghi đè bằng biến môi trường. |
| `schema.sql` | Bổ sung cấu trúc quiz bài học, quiz cuối khóa và chứng chỉ. Đây không phải schema nền đầy đủ; các bảng như `course_lessons` và `courses` phải có sẵn trước khi ứng dụng khởi động. |

### Nhóm `auth/` — tài khoản và xác thực

| File | Giải thích |
|---|---|
| `AuthController.java` | API đăng ký, đăng nhập, quên/đặt lại mật khẩu, xem và cập nhật tài khoản hiện tại. |
| `AuthRequest.java` | Các kiểu dữ liệu request và quy tắc kiểm tra đầu vào cho xác thực, hồ sơ và OTP. |
| `AuthService.java` | Xử lý tài khoản, xác thực mật khẩu, JWT, cập nhật hồ sơ và quy trình OTP đặt lại mật khẩu. |
| `EmailService.java` | Gửi email chứa mã OTP đặt lại mật khẩu qua SMTP; không gửi email biên nhận thanh toán. |
| `UserDto.java` | Định dạng dữ liệu tài khoản được phép trả về frontend, không chứa mật khẩu đã mã hóa. |

### Nhóm `catalog/` — danh mục, khóa học và đầu bếp

| File | Giải thích |
|---|---|
| `CatalogController.java` | API danh mục, danh sách/chi tiết khóa học và danh sách/chi tiết đầu bếp công khai. |
| `CatalogService.java` | Đọc danh mục và nội dung đã xuất bản từ MySQL, hỗ trợ tìm kiếm/lọc theo tham số của API. |

### Nhóm `recipe/` — công thức và yêu thích

| File | Giải thích |
|---|---|
| `RecipeController.java` | API danh sách/chi tiết công thức, đánh giá và thêm/xóa công thức yêu thích. |
| `RecipeService.java` | Đọc công thức, nguyên liệu, các bước nấu, đánh giá và danh sách yêu thích trong MySQL. |

### Nhóm `chef/` — quản lý nội dung đầu bếp

| File | Giải thích |
|---|---|
| `ChefManagementController.java` | API bảng điều khiển, hồ sơ và quản lý công thức, khóa học, bài học cho vai trò `CHEF`. |
| `ChefManagementService.java` | Xử lý nghiệp vụ quản lý nội dung, kiểm tra quyền sở hữu, lưu trữ/khôi phục và cập nhật trạng thái nội dung. |
| `ChefRequest.java` | Các kiểu dữ liệu đầu vào để cập nhật hồ sơ, công thức, khóa học, bài học và quiz. |

### Nhóm `admin/` — quản trị

| File | Giải thích |
|---|---|
| `AdminController.java` | API tổng quan, danh sách tài khoản/đầu bếp/nội dung và cập nhật trạng thái quản trị. |
| `AdminRequest.java` | Các kiểu dữ liệu request cho thay đổi vai trò, trạng thái tài khoản và trạng thái nội dung. |
| `AdminService.java` | Xử lý thống kê, phân quyền tài khoản và duyệt công thức/khóa học. |

### Nhóm `course/` — học tập và thanh toán mô phỏng

| File | Giải thích |
|---|---|
| `LearningController.java` | API ghi danh, bài học, tiến độ, quiz, chứng chỉ, đánh giá khóa học và theo dõi đầu bếp. |
| `LearningService.java` | Kiểm tra quyền học, cập nhật ghi danh/tiến độ, chấm quiz và xử lý chứng chỉ. |
| `PaymentController.java` | API xem trạng thái, chuẩn bị, xác nhận, thử lại và hủy giao dịch mô phỏng. |
| `PaymentService.java` | Quản lý giao dịch mô phỏng, thời hạn, số lần thử và kích hoạt ghi danh sau xác nhận. Không kết nối PayOS hay xử lý tiền thật. |

### Nhóm `security/` và `config/` — bảo mật và lỗi

| File | Giải thích |
|---|---|
| `JwtService.java` | Tạo và xác minh JWT; khóa ký được lấy từ biến môi trường `JWT_SECRET`. |
| `JwtAuthenticationFilter.java` | Đọc Bearer token, xác thực người dùng và gắn danh tính cho request được bảo vệ. |
| `SecurityConfig.java` | Cấu hình phân quyền theo endpoint/vai trò, CORS và chính sách session không trạng thái. |
| `ApiExceptionHandler.java` | Chuyển lỗi validation và lỗi nghiệp vụ thành phản hồi JSON nhất quán. |

### Kiểm thử

| File | Phạm vi |
|---|---|
| `AuthServiceTest.java` | Kiểm thử nghiệp vụ xác thực/tài khoản và đặt lại mật khẩu. |
| `PaymentServiceTest.java` | Kiểm thử xác nhận giao dịch mô phỏng và kích hoạt ghi danh. |
| `RecipeServiceTest.java` | Kiểm thử một số nghiệp vụ công thức. |

Chạy các kiểm thử bằng `mvn test` tại thư mục `BE`.

### SQL trong `Database/`

Thư mục `Database/` nằm cạnh `BE/`, không nằm bên trong backend:

| File | Giải thích |
|---|---|
| `mealicious_seed.sql` | Chèn dữ liệu mẫu; yêu cầu schema nền đã được tạo trước. |
| `mealicious_roles_migration.sql` | Thêm vai trò cho database cũ chưa có phân quyền người dùng. |
| `mealicious_mvp_migration.sql` | Bổ sung/cập nhật các trường và trạng thái giao dịch cho luồng thanh toán. |
| `mealicious_chef_crud_migration.sql` | Bổ sung trạng thái lưu trữ bài học. |
| `mealicious_password_otp_migration.sql` | Tạo bảng lưu mã OTP đặt lại mật khẩu. |
| `mealicious_recipe_content_migration.sql` | Bổ sung nội dung chi tiết, nguyên liệu, bước nấu và bí quyết cho công thức. |
| `mealicious_lesson_quiz_migration.sql` | Tạo cấu trúc quiz cho bài học. |
| `mealicious_course_content_completion.sql` | Bổ sung quiz cuối khóa và dữ liệu nội dung khóa học. |
| `mealicious_pasta_quiz_certificate_migration.sql` | Bổ sung quiz cuối khóa mẫu và cấu trúc/câu hỏi cấp chứng chỉ. |
| `mealicious_chef_test_accounts.sql` | Tạo/liên kết tài khoản đầu bếp phục vụ kiểm thử. |

Các migration là script nâng cấp theo trạng thái database, không phải schema nền
để khởi tạo database trống. Chỉ chạy migration phù hợp với phiên bản database
của bạn.

## 3. Công nghệ được sử dụng

- **Java 17:** ngôn ngữ chạy backend.
- **Spring Boot 3:** khởi động web server và xây dựng REST API.
- **Spring JDBC:** gửi câu SQL có tham số đến MySQL.
- **MySQL:** lưu tài khoản, công thức, khóa học và dữ liệu liên quan.
- **Spring Security + BCrypt:** bảo vệ API và mã hóa mật khẩu.
- **JWT:** xác thực người dùng cho mỗi request mà không cần lưu session.
- **Maven:** tải thư viện và build ứng dụng.

## 4. Chuẩn bị trước khi chạy

Cần cài:

1. JDK 17 trở lên.
2. Maven 3.8 trở lên.
3. MySQL 8.0.16 trở lên và một công cụ chạy SQL, ví dụ MySQL Workbench.

**Lưu ý về schema:** repository hiện không có file SQL schema nền đầy đủ như
`mealicious_mysql.sql`. Những file trong `Database/` là dữ liệu mẫu hoặc
migration; chúng không thể tạo toàn bộ bảng cần thiết từ một database trống.
Với database mới, trước tiên cần khôi phục schema nền của dự án từ bản lưu hoặc
nguồn của nhóm. Chỉ sau khi có schema nền mới chạy
`web-cooking/Database/mealicious_seed.sql` để nạp dữ liệu mẫu.

Với database đã có schema, chỉ chạy các migration trong `Database/` còn thiếu
theo phiên bản của database. Ví dụ: `mealicious_roles_migration.sql` bổ sung
vai trò; `mealicious_mvp_migration.sql` cập nhật giao dịch mô phỏng;
`mealicious_password_otp_migration.sql` bổ sung OTP; các migration recipe/course
bổ sung nội dung, quiz và chứng chỉ. Không chạy lại migration nếu nó không
được thiết kế để chạy lặp.

Khi backend khởi động, Spring tự chạy
`src/main/resources/schema.sql` để bổ sung cấu trúc quiz bài học, quiz cuối khóa
và chứng chỉ. File này cũng phụ thuộc vào các bảng nền đã tồn tại và không thay
thế schema đầy đủ. Điều kiện đạt quiz cuối khóa mẫu là ít nhất 70%; học viên cần
đạt quiz bài học và quiz cuối khóa để nhận chứng chỉ. Tại trang chứng chỉ, chọn
**In / Lưu PDF** để tải bản PDF.

Mặc định backend sử dụng:

```text
Database: mealicious
Địa chỉ MySQL: localhost:3306
Địa chỉ API: http://localhost:8080
```

Nếu MySQL của bạn dùng cổng hoặc thông tin kết nối khác, thay đổi `DB_URL`,
`DB_USERNAME` và `DB_PASSWORD` theo hướng dẫn tiếp theo.

## 5. Chạy backend trên Windows

Mở PowerShell tại thư mục backend:

```powershell
cd "C:\Users\DELL\.vscode\PBL_3\web-cooking\BE"
```

Đặt tên đăng nhập và mật khẩu MySQL. Ví dụ sau sử dụng tài khoản `root`; thay
giá trị bằng thông tin MySQL của bạn:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "mat_khau_mysql_cua_ban"
```

Tạo khóa bí mật JWT ngẫu nhiên. Chạy các lệnh này một lần trong cửa sổ
PowerShell đang dùng để chạy backend:

```powershell
$secretBytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
```

Để đăng ký và khôi phục mật khẩu gửi email được, cấu hình SMTP từ nhà cung cấp
của bạn (ví dụ SMTP relay hoặc app password). Không lưu các giá trị thật trong
file source:

```powershell
$env:SMTP_HOST = "smtp.example.com"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "your_smtp_username"
$env:SMTP_PASSWORD = "your_smtp_password"
$env:SMTP_FROM = "no-reply@example.com"
```

Thanh toán trong hệ thống là mô phỏng. Giao dịch mang nhà cung cấp `DEMO`; học
viên bấm xác nhận trên trang thanh toán để mở khóa học. Không phát sinh giao
dịch tiền thật và không cần cấu hình cổng thanh toán ngoài. Quên mật khẩu sẽ gửi mã OTP 6 chữ số
đến email đã xác minh. Mã hết hạn sau 10 phút, chỉ dùng một lần và bị khóa sau
5 lần nhập sai; yêu cầu gửi mã mới được giới hạn tối thiểu 60 giây. Với Gmail
hãy cấu hình SMTP Gmail bằng App Password, không dùng mật khẩu đăng nhập Gmail.

Khởi động backend:

```powershell
mvn spring-boot:run
```

Khi thấy log Spring Boot báo ứng dụng đã khởi động trên cổng `8080`, mở cửa sổ
PowerShell khác và kiểm tra:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Kết quả bình thường:

```text
status
------
ok
```

Giữ cửa sổ chạy `mvn spring-boot:run` mở trong lúc sử dụng website. Các biến
môi trường chỉ tồn tại trong cửa sổ PowerShell hiện tại; nếu mở cửa sổ mới để
chạy backend, cần đặt chúng lại.

## 6. Các biến cấu hình

| Biến | Giá trị mặc định | Dùng để |
|---|---|---|
| `PORT` | `8080` | Cổng mà backend mở API. |
| `DB_URL` | `jdbc:mysql://localhost:3306/mealicious?useUnicode=true&characterEncoding=utf8&serverTimezone=UTC` | Địa chỉ JDBC kết nối MySQL. |
| `DB_USERNAME` | `root` | Tên đăng nhập MySQL. |
| `DB_PASSWORD` | Để trống | Mật khẩu MySQL. Nên đặt qua biến môi trường, không ghi mật khẩu thật vào code. |
| `JWT_SECRET` | Không có; bắt buộc phải cung cấp | Khóa Base64 dùng để ký JWT, tối thiểu 32 byte trước khi mã hóa Base64. Giữ bí mật và không đưa lên Git. |
| `JWT_EXPIRATION_MS` | `3600000` | Thời hạn JWT theo mili giây. Giá trị mặc định `3600000` tương đương 1 giờ. |
| `SMTP_HOST` | Để trống | SMTP server dùng gửi mã OTP đặt lại mật khẩu. |
| `SMTP_PORT` | `587` | Cổng SMTP, mặc định dùng STARTTLS. |
| `SMTP_USERNAME` / `SMTP_PASSWORD` | Để trống | Thông tin đăng nhập SMTP; chỉ đặt trong môi trường chạy, không đưa lên Git. |
| `SMTP_FROM` | `no-reply@mealicious.local` | Địa chỉ gửi email hiển thị. |
| `SMTP_AUTH` / `SMTP_STARTTLS` | `true` | Bật xác thực SMTP và STARTTLS. |
| `PAYMENT_EXPIRATION_MINUTES` | `15` | Thời hạn của một giao dịch mô phỏng. |
| `PAYMENT_MAX_ATTEMPTS` | `3` | Tổng số lần thử thanh toán trên một lượt ghi danh. |

Ví dụ thay đổi cổng MySQL:

```powershell
$env:DB_URL = "jdbc:mysql://localhost:3307/mealicious?useUnicode=true&characterEncoding=utf8&serverTimezone=UTC"
```

## 7. Gọi API

Địa chỉ gốc khi chạy trên máy cá nhân:

```text
http://localhost:8080
```

Các API trả dữ liệu JSON. Những API công khai có thể gọi mà không đăng nhập.
Với API được bảo vệ, lấy JWT sau khi đăng nhập và gửi header:

```http
Authorization: Bearer <JWT_TOKEN>
```

Thay `<JWT_TOKEN>` bằng giá trị `token` mà API đăng nhập trả về; không gửi
chuỗi `<JWT_TOKEN>` theo nghĩa đen.

### Kiểm tra backend

```http
GET /api/health
```

### Đăng ký và đăng nhập

Đăng ký:

```http
POST /api/auth/register
Content-Type: application/json
```

```json
{
  "name": "Nguyen Van A",
  "email": "a@example.com",
  "password": "matkhau123"
}
```

Đăng nhập:

```http
POST /api/auth/login
Content-Type: application/json
```

```json
{
  "email": "a@example.com",
  "password": "matkhau123"
}
```

Sau khi đăng ký hoặc đăng nhập thành công, API trả dữ liệu có dạng:

```json
{
  "user": {
    "id": 1,
    "name": "Nguyen Van A",
    "email": "a@example.com",
    "avatarUrl": null,
    "bio": null
  },
  "token": "JWT_DO_BACKEND_CAP"
}
```

Đăng ký tạo tài khoản và trả JWT để đăng nhập ngay; không gửi email xác minh.
Tài khoản còn hoạt động có thể đăng nhập mà không cần xác minh địa chỉ email.
Các API khôi phục mật khẩu:

| Method | Đường dẫn | Mục đích |
|---|---|---|
| `POST` | `/api/auth/forgot-password` | Gửi OTP 6 chữ số đến email tài khoản; phản hồi không tiết lộ email có tồn tại hay không. |
| `POST` | `/api/auth/reset-password` | Đặt mật khẩu mới bằng body `{ "email": "...", "code": "123456", "password": "..." }`. |

Mật khẩu mới phải có ít nhất 8 ký tự, gồm chữ cái và chữ số. Mã OTP đặt lại mật khẩu được
lưu dưới dạng BCrypt, hết hạn sau 10 phút, chỉ dùng một lần và bị khóa sau 5
lần nhập sai. Yêu cầu mã mới cách nhau ít nhất 60 giây. SMTP chưa cấu hình sẽ
trả `503 Service Unavailable` khi người dùng cần gửi email.

### Tài khoản hiện tại

- `GET /api/auth/me`: xem thông tin tài khoản; cần JWT.
- `PATCH /api/auth/me`: cập nhật hồ sơ; cần JWT.

Ví dụ body cập nhật hồ sơ:

```json
{
  "name": "Nguyen Van A",
  "avatarUrl": "https://example.com/avatar.jpg",
  "bio": "Thích nấu ăn"
}
```

### Công thức

| Method | Đường dẫn | Mục đích | Đăng nhập? |
|---|---|---|---|
| `GET` | `/api/recipes` | Danh sách tối đa 100 công thức đã xuất bản. | Không |
| `GET` | `/api/recipes?q=pasta` | Tìm theo tên công thức, danh mục hoặc tên đầu bếp. | Không |
| `GET` | `/api/recipes?category=mon-y` | Lọc theo slug danh mục. | Không |
| `GET` | `/api/recipes?difficulty=easy` | Lọc theo độ khó `easy`, `medium` hoặc `hard`. | Không |
| `GET` | `/api/recipes/{id-or-slug}` | Chi tiết công thức, nguyên liệu, các bước và đánh giá. | Không |
| `GET` | `/api/recipes/{id}/reviews` | Danh sách đánh giá công thức. | Không |
| `GET` | `/api/users/me/favorites` | Danh sách công thức đã yêu thích. | Có |
| `POST` | `/api/recipes/{id}/favorite` | Thêm công thức vào yêu thích. | Có |
| `DELETE` | `/api/recipes/{id}/favorite` | Bỏ công thức khỏi yêu thích. | Có |
| `POST` | `/api/recipes/{id}/reviews` | Tạo hoặc cập nhật đánh giá công thức. | Có |

Body tạo đánh giá:

```json
{
  "rating": 5,
  "content": "Công thức dễ làm và rất ngon."
}
```

`rating` là số từ 1 đến 5. Mỗi người dùng có một đánh giá cho một công thức;
gửi lại đánh giá sẽ cập nhật nội dung cũ.

### Khóa học và bài học

| Method | Đường dẫn | Mục đích | Đăng nhập? |
|---|---|---|---|
| `GET` | `/api/courses` | Danh sách khóa học đã xuất bản. | Không |
| `GET` | `/api/courses?q=pasta` | Tìm theo tên khóa học, danh mục hoặc đầu bếp. | Không |
| `GET` | `/api/courses?category=am-thuc-y` | Lọc theo slug danh mục. | Không |
| `GET` | `/api/courses?level=beginner` | Lọc theo cấp độ `beginner`, `intermediate` hoặc `advanced`. | Không |
| `GET` | `/api/courses/{id-or-slug}` | Chi tiết khóa học, danh sách bài học và đánh giá. | Không |
| `POST` | `/api/courses/{courseId}/enroll` | Ghi danh miễn phí ngay hoặc tạo giao dịch thanh toán mô phỏng. | Học viên |
| `POST` | `/api/payments/{paymentId}/checkout` | Chuẩn bị giao dịch thanh toán mô phỏng. | Chủ giao dịch |
| `POST` | `/api/payments/{paymentId}/demo-confirm` | Xác nhận giao dịch mô phỏng và mở khóa học. | Chủ giao dịch |
| `GET` | `/api/payments/{paymentId}` | Kiểm tra trạng thái giao dịch của học viên. | Chủ giao dịch |
| `POST` | `/api/payments/{paymentId}/retry` | Tạo lần thử tiếp theo sau khi giao dịch thất bại/hết hạn. | Chủ giao dịch |
| `POST` | `/api/payments/{paymentId}/cancel` | Hủy giao dịch và ghi danh đang chờ. | Chủ giao dịch |
| `GET` | `/api/courses/{courseId}/lessons/{lessonId}` | Xem bài học thử hoặc bài học của khóa đã đăng ký. | Bài thử: không; bài khác: có |
| `PUT` | `/api/courses/{courseId}/lessons/{lessonId}/progress` | Lưu tiến độ bài học. | Có |
| `POST` | `/api/courses/{courseId}/reviews` | Tạo hoặc cập nhật đánh giá khóa học. | Có |
| `GET` | `/api/users/me/enrollments` | Danh sách khóa học đã đăng ký. | Có |
| `GET` | `/api/users/me/enrollments/{enrollmentId}/progress` | Xem tiến độ của khóa học thuộc tài khoản hiện tại. | Có |

Body lưu tiến độ:

```json
{
  "status": "in_progress",
  "lastPositionSeconds": 120
}
```

`status` nhận `not_started`, `in_progress` hoặc `completed`.
`lastPositionSeconds` là vị trí xem video tính bằng giây và phải lớn hơn hoặc
bằng 0. Khi hoàn thành tất cả bài học, trạng thái đăng ký chuyển thành
`completed`.

Body đánh giá khóa học:

```json
{
  "rating": 5,
  "content": "Bài giảng dễ hiểu."
}
```

Đánh giá khóa học chỉ dành cho người đã đăng ký và có trạng thái học
`active` hoặc `completed`.

Khóa học miễn phí được kích hoạt ngay khi đăng ký. Khóa học có phí dùng thanh
toán giả lập; backend không thu tiền hoặc nhận thông tin thẻ. Giao dịch tự hết
hạn sau 15 phút và cho phép tối đa 3 lần thử. Chỉ mô phỏng `succeeded` mới kích
hoạt ghi danh.

### Quản trị viên

Các API quản trị yêu cầu tài khoản có vai trò `ADMIN`. Giao diện quản trị nằm ở
`FE/admin.html`; quản trị viên có thể xem thống kê, quản lý vai trò/trạng thái
tài khoản, xem danh sách đầu bếp và cập nhật trạng thái xuất bản của công thức/
khóa học.

| Method | Đường dẫn | Mục đích | Đăng nhập? |
|---|---|---|---|
| `GET` | `/api/admin/overview` | Thống kê tài khoản, đầu bếp, nội dung và nội dung chờ duyệt. | Có, vai trò `ADMIN` |
| `GET` | `/api/admin/users` | Danh sách tài khoản. | Có, vai trò `ADMIN` |
| `PATCH` | `/api/admin/users/{userId}/role` | Đổi vai trò; nếu là `CHEF` cần gửi `chefId`. | Có, vai trò `ADMIN` |
| `PATCH` | `/api/admin/users/{userId}/status` | Bật hoặc khóa tài khoản (`active`, `suspended`). | Có, vai trò `ADMIN` |
| `GET` | `/api/admin/chefs` | Danh sách hồ sơ đầu bếp và trạng thái liên kết tài khoản. | Có, vai trò `ADMIN` |
| `GET` | `/api/admin/recipes` | Danh sách công thức để kiểm duyệt. | Có, vai trò `ADMIN` |
| `PATCH` | `/api/admin/recipes/{recipeId}/status` | Đặt trạng thái `draft`, `published` hoặc `archived`. | Có, vai trò `ADMIN` |
| `GET` | `/api/admin/courses` | Danh sách khóa học để kiểm duyệt. | Có, vai trò `ADMIN` |
| `PATCH` | `/api/admin/courses/{courseId}/status` | Đặt trạng thái `draft`, `published` hoặc `archived`. | Có, vai trò `ADMIN` |

Database mẫu hiện không tạo sẵn tài khoản `ADMIN`. Để cấp quyền ban đầu trên
môi trường phát triển, đăng nhập MySQL bằng tài khoản quản trị database, thay
email bên dưới bằng tài khoản đã đăng ký, rồi kiểm tra lại vai trò:

```sql
UPDATE users
SET role = 'ADMIN', updated_at = CURRENT_TIMESTAMP(6)
WHERE email = 'email-cua-ban@example.com';

SELECT id, full_name, email, role, status
FROM users
WHERE email = 'email-cua-ban@example.com';
```

Chỉ người có quyền quản trị MySQL mới nên chạy câu lệnh này. Không đưa tài khoản
quản trị dùng thật vào file seed hoặc Git. Sau khi đổi quyền, đăng xuất rồi đăng
nhập lại để frontend nhận thông tin tài khoản mới.

### Đầu bếp

| Method | Đường dẫn | Mục đích | Đăng nhập? |
|---|---|---|---|
| `GET` | `/api/chefs` | Danh sách đầu bếp. | Không |
| `GET` | `/api/chefs?q=Minh` | Tìm theo tên hoặc chức danh. | Không |
| `GET` | `/api/chefs/{id-or-name}` | Hồ sơ và danh sách nội dung đã xuất bản. | Không |
| `PATCH` | `/api/chef/profile` | Cập nhật hồ sơ đầu bếp và đồng bộ tên/ảnh/giới thiệu với tài khoản đăng nhập. | Có, vai trò `CHEF` |
| `GET` | `/api/chef/dashboard` | Xem hồ sơ, công thức, khóa học và bài học do đầu bếp đang đăng nhập quản lý. | Có, vai trò `CHEF` |
| `GET` | `/api/chef/recipes` | Danh sách công thức do đầu bếp đang đăng nhập tạo. | Có, vai trò `CHEF` |
| `GET` | `/api/chef/recipes/{recipeId}` | Chi tiết công thức, nguyên liệu và các bước nấu của đầu bếp. | Có, vai trò `CHEF` |
| `PUT` | `/api/chef/recipes/{recipeId}` | Cập nhật công thức và danh sách nguyên liệu/các bước. | Có, vai trò `CHEF` |
| `DELETE` | `/api/chef/recipes/{recipeId}` | Lưu trữ công thức, không xóa dữ liệu đánh giá/yêu thích. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/recipes/{recipeId}/restore` | Khôi phục công thức về bản nháp. | Có, vai trò `CHEF` |
| `GET` | `/api/chef/courses` | Danh sách khóa học do đầu bếp đang đăng nhập tạo. | Có, vai trò `CHEF` |
| `GET` | `/api/chef/courses/{courseId}` | Chi tiết khóa học và danh sách bài học. | Có, vai trò `CHEF` |
| `PUT` | `/api/chef/courses/{courseId}` | Cập nhật khóa học. | Có, vai trò `CHEF` |
| `DELETE` | `/api/chef/courses/{courseId}` | Lưu trữ khóa học, giữ dữ liệu ghi danh/thanh toán. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/courses/{courseId}/restore` | Khôi phục khóa học về bản nháp. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/recipes` | Tạo công thức ở trạng thái bản nháp. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/courses` | Tạo khóa học ở trạng thái bản nháp. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/courses/{courseId}/lessons` | Thêm bài học vào khóa học thuộc đầu bếp đang đăng nhập. | Có, vai trò `CHEF` |
| `PUT` | `/api/chef/courses/{courseId}/lessons/{lessonId}` | Cập nhật và sắp xếp bài học. | Có, vai trò `CHEF` |
| `DELETE` | `/api/chef/courses/{courseId}/lessons/{lessonId}` | Xóa vĩnh viễn bài học và dữ liệu học tập liên quan. | Có, vai trò `CHEF` |
| `POST` | `/api/chef/courses/{courseId}/lessons/{lessonId}/restore` | Khôi phục bài học. | Có, vai trò `CHEF` |
| `POST` | `/api/chefs/{chefId}/follow` | Theo dõi đầu bếp. | Có |
| `DELETE` | `/api/chefs/{chefId}/follow` | Hủy theo dõi. | Có |
| `GET` | `/api/users/me/chefs` | Danh sách đầu bếp đang theo dõi. | Có |

Đối với `{id-or-name}`, có thể truyền ID hoặc tên chính xác của đầu bếp. Ví dụ:
`/api/chefs/1` hoặc `/api/chefs/Tr%E1%BA%A7n%20Minh%20Anh`.

### Gọi thử API từ PowerShell

Kiểm tra danh sách công thức:

```powershell
Invoke-RestMethod "http://localhost:8080/api/recipes"
```

Đăng nhập và lưu token để gọi API cần xác thực:

```powershell
$login = Invoke-RestMethod `
  -Method Post `
  -Uri "http://localhost:8080/api/auth/login" `
  -ContentType "application/json" `
  -Body '{"email":"a@example.com","password":"matkhau123"}'

$headers = @{ Authorization = "Bearer $($login.token)" }
Invoke-RestMethod `
  -Uri "http://localhost:8080/api/users/me/favorites" `
  -Headers $headers
```

## 8. Quy tắc xử lý lỗi

API lỗi trả JSON có trường `message`. Một số mã trạng thái thường gặp:

| Mã | Ý nghĩa |
|---|---|
| `400 Bad Request` | Thiếu dữ liệu bắt buộc hoặc dữ liệu không hợp lệ. |
| `401 Unauthorized` | Chưa đăng nhập, JWT không hợp lệ/hết hạn hoặc thông tin đăng nhập sai. |
| `403 Forbidden` | Đã đăng nhập nhưng chưa có quyền truy cập, ví dụ chưa đăng ký khóa học. |
| `404 Not Found` | Không tìm thấy công thức, khóa học, bài học hoặc tài khoản. |
| `409 Conflict` | Email đã tồn tại, đã đăng ký khóa học hoặc có dữ liệu vi phạm ràng buộc. |
| `500 Internal Server Error` | Có lỗi máy chủ; kiểm tra log trong cửa sổ đang chạy backend. |

Ví dụ lỗi kiểm tra dữ liệu:

```json
{
  "message": "Dữ liệu không hợp lệ.",
  "errors": {
    "email": "must be a well-formed email address"
  }
}
```

## 9. Kết nối với frontend

Frontend lấy địa chỉ backend từ hằng `API_BASE_URL` trong
`FE/js/main.js`:

```javascript
const API_BASE_URL = 'http://localhost:8080';
```

Mở frontend bằng VS Code Live Server, sau đó chạy backend và MySQL. Cấu hình
CORS mặc định chấp nhận các origin `localhost` và `127.0.0.1` tại cổng `5500`,
`5501` và `3000`. Nếu Live Server chạy bằng cổng khác, thêm origin đó trong
`SecurityConfig.java`.

Danh sách công thức, khóa học và đầu bếp của trang web được đọc từ API. Dữ
liệu trong `FE/data/` là dữ liệu JSON mẫu cũ; dữ liệu thực tế trả về từ backend
được đọc từ database.

## 10. Những giới hạn hiện tại

- Đầu bếp có thể tạo công thức/khóa học ở trạng thái bản nháp và chỉnh sửa hồ sơ
  cá nhân. Việc duyệt và xuất bản nội dung do quản trị viên thực hiện trong
  `FE/admin.html`.
  và SMTP trước khi có thể xác nhận giao dịch thật/gửi email.
- Video bài học cần được cập nhật URL thật trong MySQL; dữ liệu mẫu chưa có
  video.
- Backend dùng JWT lưu phía frontend. Không đưa khóa JWT, mật khẩu database
  hoặc thông tin nhạy cảm vào Git.
- Chưa có file test tự động trong dự án backend.

### Tài khoản đầu bếp demo

Chạy `..\Database\mealicious_chef_test_accounts.sql` một lần trên database
`mealicious` để tạo hoặc liên kết bốn tài khoản đầu bếp mẫu. Tất cả tài khoản
dùng mật khẩu `ChefTest123!` và có thể đăng nhập ngay.
Đây là thông tin chỉ dành cho database phát triển/test; không dùng trên môi
trường thật.
