# Mealicious — Website HTML/CSS/JS

Website giao diện responsive lấy cảm hứng từ các ảnh tham khảo trong file Figma bạn gửi.

## Chạy website
1. Giải nén thư mục.
2. Mở thư mục bằng Visual Studio Code.
3. Dùng tiện ích Live Server để mở website; không mở trực tiếp bằng `file://` vì trang cần `fetch()` các thành phần HTML.

## Các trang
- `index.html`: Trang chủ
- `courses.html`: Danh sách khóa học
- `course-detail.html`: Chi tiết khóa học
- `lesson.html`: Giao diện lớp học
- `chefs.html`: Danh sách đầu bếp
- `chef.html`: Hồ sơ đầu bếp
- `recipes.html`: Thư viện công thức
- `recipe-detail.html`: Chi tiết công thức
- `profile.html`: Hồ sơ học viên
- `chef-profile.html`: Hồ sơ đầu bếp và thông tin công khai có thể chỉnh sửa
- `chef-dashboard.html`: Kênh đầu bếp — quản lý công thức, khóa học và bài học
- `admin.html`: Bảng quản trị — thống kê, tài khoản/đầu bếp và duyệt công thức/khóa học
- `login.html`: Giao diện đăng nhập
- `register.html`: Giao diện đăng ký tài khoản
- `forgot-password.html`, `reset-password.html`: Khôi phục mật khẩu bằng mã OTP gửi qua email

## Lưu ý
- CSS dùng chung ở `css/style.css`; JavaScript dùng chung ở `js/main.js`. `js/chef-dashboard.js` xử lý kênh đầu bếp, `js/chef-profile.js` xử lý hồ sơ đầu bếp và `js/admin.js` xử lý trang quản trị.
- Ảnh và Google Fonts đang được tải từ internet; cần kết nối mạng để hiển thị đầy đủ.
- Đăng ký không cần xác minh email và tự đăng nhập sau khi tạo tài khoản; đăng nhập, quên/đặt lại mật khẩu, hồ sơ, khóa học đã đăng ký và công thức yêu thích được kết nối backend.
- Khi đăng ký khóa học có phí, người dùng xác nhận thanh toán trên cổng mô phỏng. Giao dịch chỉ được đánh dấu thành công sau khi người dùng bấm xác nhận. Hệ thống không thu tiền thật và không kết nối cổng thanh toán ngoài.
- Thời gian học và huy hiệu chưa được kết nối dữ liệu. Video cần URL nội dung thực tế.
- Kênh đầu bếp yêu cầu tài khoản có vai trò `CHEF`; đầu bếp có thể tạo, sửa, lưu trữ và khôi phục công thức/khóa học/bài học. Nội dung mới hoặc vừa chỉnh sửa nội dung đã xuất bản trở về bản nháp để quản trị viên duyệt. Lưu trữ là thao tác mềm để giữ lịch sử học tập và thanh toán; khôi phục nội dung sẽ đưa nội dung về bản nháp.
- Mục Hồ sơ mở hồ sơ đầu bếp khi tài khoản có vai trò `CHEF`, hồ sơ học viên với `STUDENT`; tài khoản `ADMIN` dùng trang Quản trị và không có hồ sơ/ghi danh học viên.
- Trang quản trị yêu cầu tài khoản có vai trò `ADMIN`; quyền được backend kiểm tra, không chỉ dựa vào việc ẩn/hiện liên kết trên giao diện. Database mẫu không tự tạo tài khoản quản trị.


## Cấu trúc dữ liệu
- `js/main.js`: xử lý đăng nhập/đăng ký, tìm kiếm, danh sách và chi tiết công thức/khóa học; hồ sơ học viên, yêu thích và đánh giá được lưu qua API.
- `js/chef-public.js`: tải hồ sơ đầu bếp và nội dung đã xuất bản theo ID; theo dõi/hủy theo dõi được lưu trong database.
- `js/lesson.js`: tải bài học, video, tài liệu và cập nhật tiến độ học qua API.
- `..\Database\mealicious_mysql.sql`: schema MySQL 8.0.16+ cho ứng dụng; file tự tạo và chọn database `mealicious`.
- `..\Database\mealicious_seed.sql`: dữ liệu mẫu đầu bếp, công thức và khóa học để hiển thị trên website.
- `..\Database\mealicious_mvp_migration.sql`: migration một lần cho database cũ, bổ sung các trường thanh toán.
- `..\Database\mealicious_chef_crud_migration.sql`: migration một lần cho database cũ, bổ sung trạng thái lưu trữ bài học.

Website lấy dữ liệu từ API backend và nạp header/footer bằng `fetch()`, vì vậy hãy mở dự án bằng VS Code Live Server.

## Backend Spring Boot và MySQL
- Backend Spring Boot nằm trong thư mục `..\BE`; cần JDK 17+ và Maven 3.8+ để chạy.
- Import lần lượt `web-cooking\Database\mealicious_mysql.sql` và `web-cooking\Database\mealicious_seed.sql` vào MySQL (ví dụ mở file trong MySQL Workbench và chạy). Backend kết nối tới `jdbc:mysql://localhost:3306/mealicious`. Đăng ký tạo phiên đăng nhập ngay; JWT được lưu ở localStorage với thời hạn mặc định 1 giờ:
  - `POST http://localhost:8080/api/auth/register` với JSON `{ "name": "...", "email": "...", "password": "..." }`.
  - `POST http://localhost:8080/api/auth/login` với JSON `{ "email": "...", "password": "..." }`.
  - `GET http://localhost:8080/api/auth/me` với header `Authorization: Bearer <token>` để xác thực phiên hiện tại.
- Mở PowerShell tại thư mục gốc `PBL_3`, đặt thông tin đăng nhập MySQL rồi chạy backend:
  ```powershell
  $env:DB_USERNAME = "your_mysql_username"
  $env:DB_PASSWORD = "your_mysql_password"
  $secretBytes = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  $rng.GetBytes($secretBytes)
  $rng.Dispose()
  $env:JWT_SECRET = [Convert]::ToBase64String($secretBytes)
  cd .\web-cooking\BE
  mvn spring-boot:run
  ```

- Mở website bằng Live Server. Danh mục, hồ sơ đầu bếp, công thức, khóa học, bài học, đánh giá, nội dung đã đăng ký, tiến độ học và công thức yêu thích được tải/lưu qua API backend.
- Nếu database đã tồn tại trước bản MVP này, chạy một lần `web-cooking\Database\mealicious_mvp_migration.sql` trước khi khởi động backend.
- Với database đã tồn tại, chạy một lần `web-cooking\Database\mealicious_chef_crud_migration.sql` để bật lưu trữ/khôi phục bài học. Database mới tạo từ `mealicious_mysql.sql` không cần chạy migration này.
- Thiết lập `SMTP_HOST`, `SMTP_PORT`, `SMTP_USERNAME`, `SMTP_PASSWORD`, `SMTP_FROM`, `SMTP_AUTH` và `SMTP_STARTTLS` trong PowerShell để gửi mã đặt lại mật khẩu. Với Gmail, dùng App Password. Không ghi thông tin SMTP thật vào source code.
- Các endpoint được mô tả trong [BE/README.md](../BE/README.md).
