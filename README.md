# Mealicious

Mealicious là website chia sẻ công thức nấu ăn và học nấu ăn trực tuyến. Người
dùng có thể khám phá công thức, đăng ký khóa học và theo dõi tiến độ học. Đầu
bếp quản lý nội dung; quản trị viên quản lý tài khoản và duyệt nội dung.

## Tính năng

- Duyệt, tìm kiếm và lọc công thức, khóa học và đầu bếp.
- Đăng ký, đăng nhập, cập nhật hồ sơ và đặt lại mật khẩu bằng OTP email.
- Lưu công thức yêu thích, đánh giá công thức/khóa học và theo dõi đầu bếp.
- Ghi danh khóa học, xem bài học, lưu tiến độ, làm quiz và nhận chứng chỉ.
- Thanh toán khóa học có phí bằng **luồng mô phỏng**. Người dùng xác nhận trên
  website để mở khóa học; không thu tiền thật và không kết nối PayOS hay cổng
  thanh toán bên ngoài.
- Cung cấp trang quản lý nội dung cho đầu bếp và trang quản trị cho ADMIN.

## Công nghệ

- **Frontend:** HTML, CSS, JavaScript.
- **Backend:** Java 17, Spring Boot 3, Spring JDBC, Spring Security, JWT.
- **Database:** MySQL 8.0.16 trở lên.
- **Build backend:** Maven.

## Cấu trúc dự án

```text
web-cooking/
├── BE/                 Backend Spring Boot, API và kiểm thử
├── FE/                 Giao diện website
├── Database/           Dữ liệu mẫu và các migration SQL
└── README.md           Hướng dẫn chung của dự án
```

## Yêu cầu trước khi chạy

Cài đặt:

1. JDK 17 trở lên.
2. Maven 3.8 trở lên.
3. MySQL 8.0.16 trở lên.
4. VS Code Live Server để mở frontend.

### Cơ sở dữ liệu

Backend kết nối mặc định tới:

```text
jdbc:mysql://localhost:3306/mealicious
```

**Lưu ý:** Các file SQL hiện có trong `Database/` chủ yếu là dữ liệu mẫu và
migration; `mealicious_seed.sql` không tạo các bảng nền cho một database trống.
Hãy chuẩn bị/khôi phục schema MySQL nền của dự án trước khi chạy seed. Không
chạy các file seed hoặc migration trên database trống.

Sau khi đã có schema nền:

1. Chạy `Database/mealicious_seed.sql` để nạp dữ liệu mẫu.
2. Chỉ chạy các migration trong `Database/` mà database của bạn còn thiếu. Đây
   là các script nâng cấp theo phiên bản, không chạy lặp lại nếu chúng không
   được thiết kế để chạy lặp.
3. Backend tự nạp `BE/src/main/resources/schema.sql` khi khởi động để bổ sung
   các bảng quiz cho bài học. Các bảng nền như người dùng, khóa học và ghi danh
   phải tồn tại trước.

## Chạy backend trên Windows

Mở PowerShell tại thư mục `web-cooking\BE`, đặt thông tin MySQL và tạo JWT
secret ngẫu nhiên:

```powershell
$env:DB_USERNAME = "root"
$env:DB_PASSWORD = "mat_khau_mysql_cua_ban"

$secretBytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($secretBytes)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)

mvn spring-boot:run
```

Backend chạy tại `http://localhost:8080`. Kiểm tra trạng thái:

```powershell
Invoke-RestMethod http://localhost:8080/api/health
```

Kết quả thành công có `status: ok`.

### Email OTP (tùy chọn)

SMTP chỉ cần thiết nếu muốn gửi mã OTP đặt lại mật khẩu. Không cần SMTP để dùng
các chức năng khác hoặc để xác nhận thanh toán mô phỏng. Khi SMTP chưa được
cấu hình, chức năng gửi OTP sẽ báo lỗi cấu hình.

```powershell
$env:SMTP_HOST = "smtp.example.com"
$env:SMTP_PORT = "587"
$env:SMTP_USERNAME = "tai_khoan_smtp"
$env:SMTP_PASSWORD = "mat_khau_hoac_app_password"
$env:SMTP_FROM = "no-reply@example.com"
```

Với Gmail, dùng App Password. Không commit mật khẩu hoặc thông tin SMTP vào Git.

## Chạy frontend

1. Mở thư mục `FE/` bằng VS Code.
2. Khởi chạy `FE/index.html` bằng Live Server.
3. Giữ backend và MySQL đang chạy.

Mặc định frontend gọi API tại `http://localhost:8080`. Backend cho phép các
origin localhost phổ biến của Live Server (cổng 5500 và 5501). Nếu dùng cổng
khác, cập nhật cấu hình CORS trong `BE/src/main/java/com/mealicious/api/config/SecurityConfig.java`.

Không mở trang bằng `file://`: frontend cần HTTP để tải header, footer và gọi
API.

## Cấu trúc frontend và vai trò các file

```text
FE/
├── README.md
├── admin.html
├── certificate.html
├── chef-dashboard.html
├── chef-profile.html
├── chef.html
├── chefs.html
├── course-detail.html
├── courses.html
├── footer.html
├── forgot-password.html
├── header.html
├── index.html
├── lesson.html
├── login.html
├── payment-success.html
├── payment.html
├── profile.html
├── recipe-detail.html
├── recipes.html
├── register.html
├── reset-password.html
├── css/
│   └── style.css
├── js/
│   ├── admin.js
│   ├── chef-dashboard.js
│   ├── chef-profile.js
│   ├── chef-public.js
│   ├── lesson.js
│   ├── main.js
│   └── payment.js
```

### Các trang HTML

| File | Vai trò |
|---|---|
| `index.html` | Trang chủ, giới thiệu nền tảng và liên kết đến công thức/khóa học. |
| `recipes.html` | Duyệt, tìm kiếm và lọc danh sách công thức. |
| `recipe-detail.html` | Xem nguyên liệu, các bước nấu, đánh giá và thao tác yêu thích công thức. |
| `courses.html` | Duyệt, tìm kiếm và lọc danh sách khóa học. |
| `course-detail.html` | Xem thông tin khóa học, bài học, đánh giá, ghi danh và bắt đầu luồng thanh toán mô phỏng. |
| `lesson.html` | Giao diện học bài, xem video/tài liệu, làm quiz và theo dõi tiến độ. |
| `certificate.html` | Hiển thị chứng chỉ khóa học đã hoàn thành và chức năng in/lưu PDF. |
| `chefs.html` | Duyệt danh sách đầu bếp. |
| `chef.html` | Xem hồ sơ công khai, công thức/khóa học đã xuất bản và theo dõi đầu bếp. |
| `chef-profile.html` | Xem và chỉnh sửa hồ sơ đầu bếp của tài khoản hiện tại. |
| `chef-dashboard.html` | Bảng điều khiển để đầu bếp quản lý công thức, khóa học và bài học. |
| `admin.html` | Bảng quản trị tài khoản, đầu bếp và trạng thái duyệt nội dung. |
| `login.html` | Biểu mẫu đăng nhập. |
| `register.html` | Biểu mẫu tạo tài khoản. |
| `profile.html` | Hồ sơ học viên, khóa học đã đăng ký, tiến độ, chứng chỉ và công thức yêu thích. |
| `forgot-password.html` | Yêu cầu gửi OTP đặt lại mật khẩu qua email. |
| `reset-password.html` | Nhập OTP và mật khẩu mới. |
| `payment.html` | Xem đơn hàng và xác nhận/hủy giao dịch mô phỏng. Không xử lý tiền thật. |
| `payment-success.html` | Hiển thị kết quả giao dịch mô phỏng đã thành công. |
| `header.html` | Mảnh HTML header/navigation được các trang nạp dùng chung. |
| `footer.html` | Mảnh HTML footer được các trang nạp dùng chung. |
| `README.md` | Ghi chú và hướng dẫn riêng cho frontend. |

### Vai trò các file dùng chung

| File | Vai trò |
|---|---|
| `css/style.css` | Khai báo theme, bố cục responsive, typography và kiểu dùng chung cho card, form, modal, bảng và các thành phần giao diện. |
| `js/main.js` | Điểm khởi tạo JS chung: nạp header/footer, quản lý trạng thái đăng nhập, gọi API và xử lý danh sách/chi tiết công thức, khóa học, hồ sơ, yêu thích, đánh giá, ghi danh, quiz cuối khóa và điều hướng thanh toán. |
| `js/lesson.js` | Tải dữ liệu bài học, hiển thị video/tài liệu/quiz, gửi câu trả lời và cập nhật tiến độ xem. |
| `js/payment.js` | Đọc mã giao dịch từ URL, tải trạng thái đơn mô phỏng, xác nhận hoặc hủy giao dịch, rồi hiển thị trang kết quả. |
| `js/chef-dashboard.js` | Khởi tạo bảng điều khiển đầu bếp; tải nội dung và xử lý biểu mẫu tạo/sửa công thức, khóa học, bài học và quiz. |
| `js/chef-profile.js` | Tải hồ sơ đầu bếp hiện tại, cập nhật thông tin và nội dung hiển thị trên hồ sơ. |
| `js/chef-public.js` | Tải hồ sơ đầu bếp công khai, nội dung đã xuất bản và thao tác theo dõi/hủy theo dõi. |
| `js/admin.js` | Tải dữ liệu quản trị, thống kê và xử lý thay đổi vai trò/trạng thái tài khoản, trạng thái công thức/khóa học. |

Các trang cần nạp header/footer và gọi backend phải chạy qua HTTP server như
Live Server; mở trực tiếp bằng `file://` sẽ không đáp ứng các yêu cầu `fetch()`.

## Thanh toán mô phỏng

- Khóa học miễn phí được ghi danh ngay.
- Với khóa học có phí, frontend tạo giao dịch mô phỏng; người học phải bấm nút
  xác nhận để hệ thống mở quyền học.
- Không có giao dịch ngân hàng, thông tin thẻ, QR thanh toán hoặc email biên
  nhận thanh toán.
- Giao dịch chờ hết hạn sau 15 phút; giới hạn mặc định là 3 lần thử.
- Thanh toán mô phỏng chỉ dùng để trình diễn/kiểm thử, không được xem là thanh
  toán thật.

## Tài khoản và phân quyền

- `STUDENT`: học viên thông thường.
- `CHEF`: quản lý hồ sơ đầu bếp, công thức, khóa học và bài học của mình.
- `ADMIN`: quản lý người dùng và duyệt nội dung.

Backend kiểm tra vai trò trên API. Ẩn liên kết trên giao diện không thay thế cho
việc kiểm tra quyền ở máy chủ. Cơ sở dữ liệu mẫu không tự tạo tài khoản ADMIN;
cần cấp quyền thủ công trên database phát triển cho tài khoản phù hợp.

## Kiểm thử backend

Từ thư mục `BE/`:

```powershell
mvn test
```

## Giới hạn hiện tại

- Repository hiện không có một file SQL schema nền đầy đủ để khởi tạo database
  từ đầu; cần khôi phục schema nền từ bản lưu hoặc nguồn của nhóm.
- Video bài học và một số hình ảnh/font được tải từ Internet.
- Thanh toán là mô phỏng, không thu tiền và không tích hợp nhà cung cấp thanh
  toán.
- Email chỉ dùng cho OTP đặt lại mật khẩu; yêu cầu cấu hình SMTP để sử dụng
  chức năng này.

## Tài liệu liên quan

- Hướng dẫn giao diện: `FE/README.md`.
- Hướng dẫn API/backend: `BE/README.md`.
- Đặc tả yêu cầu: `SRS.md`.
