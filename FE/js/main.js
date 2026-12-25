async function loadComponent(id, file) {
    const target = document.getElementById(id);
    if (!target) return;
    const response = await fetch(file);

    const data = await response.text();

    target.innerHTML = data;
    if (id === 'header' && document.readyState !== 'loading') updateAuthUI();
}

loadComponent("header", "header.html");
loadComponent("footer", "footer.html");

function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]) }
function recipeCard(x) { return `<article class="card recipe-card" data-recipe-id="${escapeHtml(x.id)}" data-search="${escapeHtml((x.title + ' ' + x.category + ' ' + x.chef).toLowerCase())}" data-category="${escapeHtml(x.category)}" data-level="${escapeHtml(x.level)}"><div class="card-image"><img loading="lazy" src="${escapeHtml(x.img || '')}" alt="${escapeHtml(x.title)}"><span class="tag">${escapeHtml(x.category)}</span><button class="favorite" aria-label="Yêu thích" aria-pressed="false" data-favorite>♡</button></div><div class="card-body"><span class="eyebrow">${escapeHtml(x.time)} phút · ${escapeHtml(x.level)}</span><h3><a href="recipe-detail.html?id=${encodeURIComponent(x.id)}">${escapeHtml(x.title)}</a></h3><p>Bởi ${escapeHtml(x.chef || 'Đầu bếp Mealicious')}</p><div class="card-meta"><span>${escapeHtml(x.category)}</span><span class="price">${escapeHtml(x.price)}</span></div></div></article>` }
function courseCard(x) { return `<article class="card course-card" data-search="${escapeHtml((x.title + ' ' + x.category + ' ' + x.chef).toLowerCase())}" data-category="${escapeHtml(x.category)}" data-level="${escapeHtml(x.level)}"><div class="card-image"><img loading="lazy" src="${escapeHtml(x.img || '')}" alt="${escapeHtml(x.title)}"><span class="tag">${escapeHtml(x.category)}</span></div><div class="card-body"><span class="eyebrow">${escapeHtml(x.time)} · ${escapeHtml(x.level)}</span><h3><a href="course-detail.html?id=${encodeURIComponent(x.id)}">${escapeHtml(x.title)}</a></h3><p>Giảng viên: ${escapeHtml(x.chef || 'Chưa cập nhật')}</p><div class="card-meta"><span>${escapeHtml(x.category)}</span><span class="price">${escapeHtml(x.price)}</span></div></div></article>` }
function chefCard(x) { return `<article class="card chef-card"><div class="card-image"><img loading="lazy" src="${escapeHtml(x.img || '')}" alt="${escapeHtml(x.name)}"></div><div class="card-body"><span class="eyebrow">${escapeHtml(x.role || 'Đầu bếp')}</span><h3><a href="chef.html?id=${encodeURIComponent(x.id)}">${escapeHtml(x.name)}</a></h3><p>${escapeHtml(x.bio || 'Đầu bếp chưa cập nhật phần giới thiệu.')}</p><div class="card-meta"><span>${x.yearsExperience == null ? 'Kinh nghiệm chưa cập nhật' : `${escapeHtml(x.yearsExperience)} năm kinh nghiệm`}</span><a class="text-link" href="chef.html?id=${encodeURIComponent(x.id)}">Xem hồ sơ →</a></div></div></article>` }
const dataCache = {};
async function loadData(type) {
    if (dataCache[type]) return dataCache[type];
    const url = `${API_BASE_URL}/api/${type}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Không tải được dữ liệu (${response.status}) từ ${url}`);
    const data = await response.json();
    dataCache[type] = data;
    return data;
}
async function renderCards() {
    const containers = [...document.querySelectorAll('[data-render]')];
    await Promise.all(containers.map(async el => {
        const type = el.dataset.render;
        try {
            const data = await loadData(type);
            const cardRenderer = type === 'recipes' ? recipeCard : type === 'courses' ? courseCard : chefCard;
            el.innerHTML = data.map(cardRenderer).join('');
        } catch (error) {
            console.error(error);
            el.innerHTML = type === 'recipes'
                ? '<p class="notice">Không tải được công thức từ API. Hãy kiểm tra backend Spring Boot và kết nối MySQL.</p>'
                : '<p class="notice">Không tải được dữ liệu từ API. Hãy kiểm tra backend Spring Boot và kết nối MySQL.</p>';
        }
    }));
}
async function renderCategoryFilter() {
    const filter = document.querySelector('[data-filter-type]');
    if (!filter) return;
    try {
        const categories = await loadData('categories');
        const items = categories[filter.dataset.filterType] || [];
        const label = filter.dataset.filterType === 'courses' ? 'chủ đề' : 'danh mục';
        filter.innerHTML = `<option value="all">Tất cả ${label}</option>` +
            items.map(category =>
                `<option value="${escapeHtml(category.name)}">${escapeHtml(category.name)}</option>`
            ).join('');
    } catch (error) {
        console.error(error);
        const label = filter.dataset.filterType === 'courses' ? 'chủ đề' : 'danh mục';
        filter.innerHTML = `<option value="all">Tất cả ${label}</option><option disabled>Không tải được ${label}</option>`;
    }
}
function notify(msg) { const t = document.querySelector('.toast'); if (t) { t.textContent = msg; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2200) } }
const API_BASE_URL = 'http://localhost:8080';
function safeReturnUrl(value) {
    return /^(index|profile|courses|course-detail|payment|payment-success|recipe-detail|chef|chef-dashboard|chef-profile|admin|lesson|certificate)\.html(?:\?.*)?$/.test(value || '')
        ? value
        : 'profile.html';
}
function getCurrentUser() { try { return JSON.parse(localStorage.getItem('mealiciousCurrentUser') || 'null') } catch { return null } }
function getAuthToken() { return localStorage.getItem('mealiciousAuthToken') }
function setCurrentUser(user, token) { if (user) { localStorage.setItem('mealiciousCurrentUser', JSON.stringify(user)); if (token) localStorage.setItem('mealiciousAuthToken', token) } else { localStorage.removeItem('mealiciousCurrentUser'); localStorage.removeItem('mealiciousAuthToken') } }
async function syncRecipeFavorites() {
    const token = getAuthToken();
    if (!token) return;
    const response = await fetch(`${API_BASE_URL}/api/users/me/favorites`, {
        headers: { Authorization: `Bearer ${token}` }
    });
    if (response.status === 401) {
        setCurrentUser(null);
        updateAuthUI();
        return;
    }
    if (!response.ok) throw new Error(`Không tải được công thức yêu thích (${response.status}).`);
    const favoriteIds = new Set((await response.json()).map(recipe => String(recipe.id)));
    document.querySelectorAll('.recipe-card[data-recipe-id]').forEach(card => {
        const button = card.querySelector('[data-favorite]');
        const isFavorite = favoriteIds.has(card.dataset.recipeId);
        button.classList.toggle('active', isFavorite);
        button.setAttribute('aria-pressed', String(isFavorite));
        button.textContent = isFavorite ? '♥' : '♡';
    });
    document.querySelectorAll('[data-recipe-detail-favorite]').forEach(button => {
        const isFavorite = favoriteIds.has(button.dataset.recipeId);
        button.classList.toggle('active', isFavorite);
        button.setAttribute('aria-pressed', String(isFavorite));
        button.textContent = isFavorite ? '♥ Đã lưu' : '♡ Lưu công thức';
    });
}
async function authRequest(endpoint, payload) {
    const response = await fetch(`${API_BASE_URL}/api/auth/${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || 'Không thể xác thực. Vui lòng thử lại.');
    return result;
}
function showProfileLoginRequired(main, message = 'Hồ sơ cá nhân chỉ dành cho học viên đã đăng nhập.') {
    if (main) main.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>Cậu cần đăng nhập trước</h2><p>${message}</p><a class="btn" href="login.html">Đăng nhập</a> <a class="btn btn-outline" href="register.html">Tạo tài khoản</a></div></div></section>`;
}
async function profileRequest(path, token, options = {}) {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            ...(options.body ? { 'Content-Type': 'application/json' } : {}),
            ...options.headers
        }
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
        if (response.status === 401) {
            setCurrentUser(null);
            updateAuthUI();
        }
        throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
    }
    return result;
}
function setProfileUser(user) {
    const name = document.querySelector('[data-profile-name]');
    const email = document.querySelector('[data-profile-email]');
    const bio = document.querySelector('[data-profile-bio]');
    const joined = document.querySelector('[data-profile-joined]');
    const avatar = document.querySelector('[data-profile-avatar]');
    const roleLabels = { STUDENT: 'Học viên', CHEF: 'Đầu bếp', ADMIN: 'Quản trị viên' };
    const roleLabel = roleLabels[user.role] || user.role || 'Học viên';
    if (name) name.textContent = user.name;
    if (email) email.textContent = user.email;
    if (bio) bio.textContent = user.bio || '';
    document.querySelector('[data-profile-role]').textContent = roleLabel;
    document.querySelector('[data-profile-field-name]').textContent = user.name || 'Chưa cập nhật';
    document.querySelector('[data-profile-field-email]').textContent = user.email || 'Chưa cập nhật';
    document.querySelector('[data-profile-field-bio]').textContent = user.bio || 'Chưa cập nhật';
    document.querySelector('[data-profile-field-role]').textContent = roleLabel;
    if (joined) {
        const joinedDate = user.createdAt ? new Date(user.createdAt) : null;
        joined.textContent = joinedDate && !Number.isNaN(joinedDate.getTime())
            ? new Intl.DateTimeFormat('vi-VN', {
                day: '2-digit', month: '2-digit', year: 'numeric',
                hour: '2-digit', minute: '2-digit'
            }).format(joinedDate)
            : 'Thành viên Mealicious';
    }
    if (avatar && user.avatarUrl) avatar.src = user.avatarUrl;
    const form = document.querySelector('[data-profile-form]');
    if (form) {
        form.elements.name.value = user.name || '';
        form.elements.avatarUrl.value = user.avatarUrl || '';
        form.elements.bio.value = user.bio || '';
    }
}
function renderEnrollment(enrollment) {
    const statusLabels = { pending: 'Chờ thanh toán', active: 'Đang học', completed: 'Đã hoàn thành', cancelled: 'Đã hủy' };
    return `<article class="card course-card">
        <div class="card-image"><img loading="lazy" src="${escapeHtml(enrollment.img || '')}" alt="${escapeHtml(enrollment.title)}"></div>
        <div class="card-body">
            <span class="eyebrow">${escapeHtml(statusLabels[enrollment.status] || enrollment.status)}</span>
            <h3><a href="course-detail.html?id=${encodeURIComponent(enrollment.courseId)}">${escapeHtml(enrollment.title)}</a></h3>
            <p>Đăng ký ngày ${escapeHtml(new Intl.DateTimeFormat('vi-VN').format(new Date(enrollment.enrolledAt)))}</p>
            <a class="text-link" href="course-detail.html?id=${encodeURIComponent(enrollment.courseId)}">Tiếp tục học →</a>
        </div>
    </article>`;
}
function renderEnrollmentProgress(enrollment) {
    const statusLabels = { pending: 'Chờ thanh toán', active: 'Đang học', completed: 'Đã hoàn thành' };
    const status = statusLabels[enrollment.status] || enrollment.status;
    const isCompleted = enrollment.status === 'completed';
    const lessonCount = Math.max(0, Number(enrollment.lessonCount) || 0);
    const completedLessonCount = isCompleted
        ? lessonCount
        : Math.min(lessonCount, Math.max(0, Number(enrollment.completedLessonCount) || 0));
    const percentage = isCompleted ? 100 : lessonCount
        ? Math.round(completedLessonCount / lessonCount * 100)
        : 0;
    const progressLabel = lessonCount
        ? `${completedLessonCount}/${lessonCount} bài học đã hoàn thành`
        : isCompleted ? 'Khóa học đã hoàn thành' : 'Khóa học chưa có bài học';
    return `<article class="profile-progress-item">
        <div class="profile-progress-head">
            <a href="course-detail.html?id=${encodeURIComponent(enrollment.courseId)}">${escapeHtml(enrollment.title)}</a>
            <span class="profile-progress-status ${isCompleted ? 'is-completed' : ''}">${escapeHtml(status)}</span>
        </div>
        <div class="profile-progress-track" role="progressbar" aria-label="Tiến độ khóa học ${escapeHtml(enrollment.title)}"
            aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentage}">
            <span class="profile-progress-fill" style="width: ${percentage}%"></span>
        </div>
        <div class="profile-progress-meta"><span>${escapeHtml(progressLabel)}</span><strong>${percentage}%</strong></div>
    </article>`;
}
function courseLevelLabel(level) {
    return ({ beginner: 'Cơ bản', intermediate: 'Trung cấp', advanced: 'Nâng cao' })[level] || level;
}
function coursePrice(amount, currency) {
    return Number(amount) === 0
        ? 'Miễn phí'
        : new Intl.NumberFormat('vi-VN', { style: 'currency', currency: currency || 'VND' }).format(Number(amount));
}
function renderReviews(container, reviews) {
    if (!container) return;
    container.innerHTML = reviews.length
        ? reviews.map(review => {
            const date = review.createdAt ? new Date(review.createdAt) : null;
            const dateLabel = date && !Number.isNaN(date.getTime())
                ? new Intl.DateTimeFormat('vi-VN').format(date)
                : '';
            return `<article class="content-box">
                <strong>${escapeHtml(review.userName || 'Thành viên Mealicious')}</strong>
                <span> · ${escapeHtml(review.rating == null ? 'Chưa chấm điểm' : `${review.rating}/5`)}</span>
                <small>${escapeHtml(dateLabel)}</small>
                <p>${escapeHtml(review.content || '')}</p>
            </article>`;
        }).join('')
        : '<p class="notice">Chưa có đánh giá.</p>';
}
function setReviewSummary(element, reviews) {
    if (!element) return;
    const ratings = reviews.map(review => Number(review.rating)).filter(rating => rating >= 1 && rating <= 5);
    const average = ratings.length
        ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1)
        : 'Chưa có';
    element.textContent = `${average} · ${reviews.length} đánh giá`;
}
let paymentPollTimer = null;
let paymentPollInProgress = false;
function stopPaymentPolling() {
    if (paymentPollTimer) window.clearInterval(paymentPollTimer);
    paymentPollTimer = null;
    paymentPollInProgress = false;
}
function setEnrollmentPaid(payment) {
    const enrollButton = document.querySelector('[data-course-enroll]');
    if (!enrollButton) return;
    enrollButton.dataset.enrollmentStatus = payment.enrollmentStatus || 'active';
    enrollButton.dataset.paymentStatus = 'succeeded';
    enrollButton.dataset.paymentId = payment.paymentId;
    enrollButton.textContent = 'Đã đăng ký khóa học';
    enrollButton.disabled = true;
    document.querySelector('[data-course-payment-note]').textContent =
        'Đã xác nhận thanh toán mô phỏng. Không phát sinh giao dịch hay trừ tiền thật.';
}
async function pollPaymentStatus(paymentId, dialog) {
    if (paymentPollInProgress || !dialog.open) return;
    paymentPollInProgress = true;
    try {
        const payment = await profileRequest(`/api/payments/${encodeURIComponent(paymentId)}`, getAuthToken());
        if (payment.status === 'succeeded') {
            stopPaymentPolling();
            setEnrollmentPaid(payment);
            dialog.close();
            notify('Thanh toán đã được xác nhận. Bạn có thể bắt đầu học.');
        } else if (payment.status === 'failed' || payment.status === 'expired') {
            stopPaymentPolling();
            dialog.querySelector('[data-payment-status]').textContent =
                payment.status === 'expired' ? 'Mã thanh toán đã hết hạn.' : 'Giao dịch chưa thành công.';
            dialog.querySelector('[data-payment-dialog-note]').textContent =
                'Bạn có thể đóng cửa sổ này và thử thanh toán lại.';
            const enrollButton = document.querySelector('[data-course-enroll]');
            if (enrollButton) {
                enrollButton.dataset.paymentStatus = payment.status;
                enrollButton.dataset.paymentAttempt = payment.attemptNumber;
                enrollButton.dataset.paymentMaxAttempts = payment.maxAttempts;
            }
        }
    } catch (error) {
        dialog.querySelector('[data-payment-status]').textContent =
            'Chưa kiểm tra được trạng thái. Hệ thống sẽ tiếp tục thử lại.';
        console.error('Unable to check demo payment status:', error);
    } finally {
        paymentPollInProgress = false;
    }
}
function showPaymentDialog(payment, options = {}) {
    const dialog = document.querySelector('[data-payment-dialog]');
    if (!dialog) return;
    stopPaymentPolling();
    const error = dialog.querySelector('[data-payment-dialog-error]');
    const demoConfirm = dialog.querySelector('[data-payment-demo-confirm]');
    const status = dialog.querySelector('[data-payment-status]');
    demoConfirm.hidden = true;
    demoConfirm.classList.add('hidden');
    demoConfirm.dataset.paymentId = '';
    dialog.querySelector('[data-payment-course-title]').textContent =
        document.querySelector('[data-course-title]')?.textContent || 'Khóa học';
    dialog.querySelector('[data-payment-dialog-price]').textContent =
        document.querySelector('[data-course-price]')?.textContent || '';
    dialog.querySelector('[data-payment-dialog-note]').textContent =
        options.message || 'Đang chuẩn bị phương thức thanh toán. Khóa học chỉ được mở sau khi giao dịch được xác nhận.';
    status.textContent = 'Đang chuẩn bị thanh toán mô phỏng...';
    error.textContent = '';
    error.classList.add('hidden');
    if (!dialog.open) dialog.showModal();
    const paymentId = payment.paymentId;
    profileRequest(`/api/payments/${encodeURIComponent(paymentId)}/checkout`, getAuthToken(), { method: 'POST' })
        .then(checkout => {
            if (!dialog.open) return;
            if (checkout.status === 'succeeded') {
                if (checkout.provider === 'DEMO') {
                    window.location.href = `payment-success.html?id=${encodeURIComponent(paymentId)}`;
                    return;
                }
                setEnrollmentPaid(checkout);
                dialog.close();
                notify('Thanh toán đã được xác nhận. Khóa học đã mở.');
                return;
            }
            if (checkout.demoMode) {
                window.location.href = `payment.html?id=${encodeURIComponent(paymentId)}`;
                return;
            }
            demoConfirm.dataset.paymentId = paymentId;
            demoConfirm.hidden = false;
            demoConfirm.classList.remove('hidden');
            status.textContent = 'Giao dịch mô phỏng đang chờ xác nhận.';
            dialog.querySelector('[data-payment-dialog-note]').textContent =
                'Đây là thanh toán mô phỏng để trình diễn. Bấm xác nhận bên dưới để mở khóa học; không có tiền thật được thu.';
            document.querySelector('[data-course-payment-note]').textContent =
                'Thanh toán mô phỏng đang bật. Không phát sinh giao dịch hay trừ tiền thật.';
        })
        .catch(loadError => {
            if (!dialog.open) return;
            status.textContent = 'Chưa tạo được mã thanh toán.';
            error.textContent = loadError.message;
            error.classList.remove('hidden');
        });
}
async function renderCourseDetail() {
    const title = document.querySelector('[data-course-title]');
    if (!title) return;
    const courseId = new URLSearchParams(location.search).get('id');
    if (!courseId) throw new Error('Thiếu mã khóa học trong đường dẫn.');
    const response = await fetch(`${API_BASE_URL}/api/courses/${encodeURIComponent(courseId)}`);
    const course = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(course.message || `Không tải được khóa học (${response.status}).`);

    document.querySelectorAll('[data-course-id]').forEach(element => {
        element.dataset.courseId = course.id;
    });
    document.querySelectorAll('[data-course-title]').forEach(element => {
        element.textContent = course.title;
    });
    document.querySelector('[data-detail-breadcrumb-title]').textContent = course.title;
    document.querySelector('[data-course-category]').textContent = `Khóa học · ${course.category}`;
    document.querySelector('[data-course-summary]').textContent = course.summary || course.description || '';
    document.querySelector('[data-course-description]').textContent = course.description || course.summary || '';
    document.querySelectorAll('[data-course-image]').forEach(image => {
        image.src = course.img || '';
        image.alt = course.title;
        image.classList.toggle('hidden', !course.img);
    });
    document.querySelectorAll('.page-heading .container').forEach(container =>
        container.classList.toggle('single-column', !course.img));
    document.querySelector('[data-course-chef]').textContent = course.chef || 'Chưa cập nhật';
    document.querySelector('[data-course-duration]').textContent = `${Number(course.durationMinutes || 0)} phút`;
    document.querySelector('[data-course-level]').textContent = courseLevelLabel(course.level);
    document.querySelector('[data-course-price]').textContent = coursePrice(course.priceAmount, course.currency);
    document.querySelector('[data-course-lesson-count]').textContent = `${course.lessons.length} bài`;

    const lessons = document.querySelector('[data-course-lessons]');
    lessons.innerHTML = course.lessons.length
        ? course.lessons.map((lesson, index) => {
            const durationSeconds = Number(lesson.durationSeconds || 0);
            const duration = durationSeconds % 60 === 0
                ? `${durationSeconds / 60} phút`
                : `${Math.floor(durationSeconds / 60)}:${String(durationSeconds % 60).padStart(2, '0')}`;
            return `<a class="lesson-item" href="lesson.html?courseId=${encodeURIComponent(course.id)}&lessonId=${encodeURIComponent(lesson.id)}">
                ${String(index + 1).padStart(2, '0')}. ${escapeHtml(lesson.title)}
                <small>${lesson.isPreview ? 'Học thử · ' : ''}${duration}</small>
            </a>`;
        }).join('')
        : '<p class="notice">Khóa học chưa có bài học.</p>';

    const finalQuizOpen = document.querySelector('[data-final-quiz-open]');
    const finalQuizStatus = document.querySelector('[data-final-quiz-status]');
    const finalQuizForm = document.querySelector('[data-final-quiz-form]');
    if (finalQuizOpen && finalQuizStatus && finalQuizForm) {
        const token = localStorage.getItem('mealiciousAuthToken');
        if (!token) {
            finalQuizStatus.textContent = 'Đăng nhập và đăng ký khóa học để làm quiz tổng kết.';
        } else {
            const headers = { Authorization: `Bearer ${token}` };
            fetch(`${API_BASE_URL}/api/courses/${encodeURIComponent(course.id)}/final-quiz`, { headers })
                .then(async response => {
                    const result = await response.json().catch(() => ({}));
                    if (!response.ok) {
                        const message = response.status === 404
                            ? 'Backend đang chạy chưa có API quiz tổng kết. Hãy khởi động lại backend từ mã nguồn mới.'
                            : response.status >= 500
                            ? 'Không tải được quiz từ máy chủ. Hãy kiểm tra database và chạy mealicious_pasta_quiz_certificate_migration.sql nếu chưa chạy.'
                            : result.message || 'Chưa thể mở quiz tổng kết.';
                        throw new Error(message);
                    }
                    finalQuizStatus.textContent = `Trả lời ${result.questions.length} câu hỏi. Cần đạt ${result.passingScore}% để hoàn thành khóa học.`;
                    finalQuizOpen.classList.remove('hidden');
                    finalQuizOpen.onclick = () => {
                        finalQuizForm.classList.remove('hidden');
                        finalQuizOpen.disabled = true;
                        finalQuizForm.innerHTML = result.questions.map((question, questionIndex) => `
                            <fieldset style="margin:16px 0;border:1px solid var(--line);border-radius:12px;padding:12px;">
                                <legend><strong>Câu ${questionIndex + 1}: ${escapeHtml(question.prompt)}</strong></legend>
                                ${['A','B','C','D'].map(option => {
                                    const text = question[`option${option}`];
                                    return text ? `<label style="display:block;"><input type="radio" name="final-answer-${questionIndex}" value="${option}" required> ${escapeHtml(text)}</label>` : '';
                                }).join('')}
                            </fieldset>
                        `).join('') + `<p class="form-error hidden" data-final-quiz-error role="alert"></p><button class="btn" type="submit">Nộp quiz tổng kết</button>`;
                    };
                    finalQuizForm.onsubmit = async event => {
                        event.preventDefault();
                        const submitButton = finalQuizForm.querySelector('button[type="submit"]');
                        submitButton.disabled = true;
                        const answers = result.questions.map((_, index) =>
                            finalQuizForm.querySelector(`input[name="final-answer-${index}"]:checked`)?.value || '');
                        const errorElement = finalQuizForm.querySelector('[data-final-quiz-error]');
                        try {
                            const submitResponse = await fetch(`${API_BASE_URL}/api/courses/${encodeURIComponent(course.id)}/final-quiz/submit`, {
                                method: 'POST',
                                headers: { ...headers, 'Content-Type': 'application/json' },
                                body: JSON.stringify({ answers, lastPositionSeconds: 0 })
                            });
                            const submitted = await submitResponse.json().catch(() => ({}));
                            if (!submitResponse.ok) throw new Error(submitted.message || 'Không nộp được quiz.');
                            errorElement.classList.remove('hidden');
                            const scoreSummary = ` Điểm: ${submitted.score}% (${submitted.correctAnswers}/${submitted.totalQuestions}).`;
                            if (submitted.passed) {
                                errorElement.className = 'notice';
                                errorElement.innerHTML = `${escapeHtml(submitted.message)}${scoreSummary} <a class="text-link" href="certificate.html?enrollmentId=${encodeURIComponent(submitted.enrollmentId)}">Xem chứng chỉ</a>`;
                                finalQuizForm.querySelectorAll('input, button').forEach(element => { element.disabled = true; });
                            } else {
                                errorElement.className = 'form-error';
                                errorElement.textContent = `${submitted.message}${scoreSummary}`;
                                submitButton.disabled = false;
                            }
                        } catch (error) {
                            errorElement.textContent = error.message || 'Không nộp được quiz.';
                            errorElement.classList.remove('hidden');
                            submitButton.disabled = false;
                        }
                    };
                    if (location.hash === '#course-final-quiz') {
                        finalQuizOpen.click();
                        finalQuizForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                })
                .catch(error => {
                    finalQuizStatus.textContent = error.message;
                });
        }
    }

    const courseReviews = course.reviews || [];
    renderReviews(document.querySelector('[data-course-reviews]'), courseReviews);
    setReviewSummary(document.querySelector('[data-course-review-summary]'), courseReviews);
    const courseReviewForm = document.querySelector('[data-course-review-form]');
    if (courseReviewForm) courseReviewForm.dataset.courseId = course.id;

    const button = document.querySelector('[data-course-enroll]');
    button.dataset.courseId = course.id;
    button.dataset.priceAmount = course.priceAmount || 0;
    document.querySelector('[data-confirm-course-title]').textContent = course.title;
    document.querySelector('[data-confirm-course-chef]').textContent = course.chef || 'Chưa cập nhật';
    document.querySelector('[data-confirm-course-lessons]').textContent = `${course.lessons.length} bài`;
    document.querySelector('[data-confirm-course-price]').textContent =
        coursePrice(course.priceAmount, course.currency);
    const paymentNote = document.querySelector('[data-course-payment-note]');
    const token = getAuthToken();
    if (!token) {
        button.textContent = 'Đăng nhập để đăng ký';
        button.dataset.enrollmentStatus = 'guest';
        paymentNote.textContent = 'Đăng nhập để lưu khóa học vào tài khoản.';
        button.dataset.returnUrl = `course-detail.html?id=${encodeURIComponent(course.id)}`;
        return;
    }
    button.removeAttribute('data-return-url');
    const enrollments = await profileRequest('/api/users/me/enrollments', token);
    const enrollment = enrollments.find(item => Number(item.courseId) === Number(course.id));
    if (!enrollment) {
        button.textContent = 'Đăng ký học ngay';
        button.dataset.enrollmentStatus = 'not-enrolled';
        paymentNote.textContent = Number(course.priceAmount) > 0
            ? 'Khóa học có phí; xác nhận thanh toán mô phỏng để đăng ký.'
            : 'Đăng ký khóa học miễn phí.';
        return;
    }
    button.dataset.enrollmentStatus = enrollment.status;
    button.dataset.paymentStatus = enrollment.paymentStatus || '';
    button.dataset.paymentId = enrollment.paymentId || '';
    button.dataset.paymentAttempt = enrollment.paymentAttempt || '';
    button.dataset.paymentMaxAttempts = enrollment.paymentMaxAttempts || 3;
    if (enrollment.status === 'active' || enrollment.status === 'completed') {
        button.textContent = enrollment.status === 'completed' ? 'Đã hoàn thành' : 'Đã đăng ký khóa học';
        button.disabled = true;
        paymentNote.textContent = course.status === 'archived'
            ? 'Khóa học đã được lưu trữ; bạn vẫn có thể tiếp tục truy cập nội dung đã đăng ký.'
            : 'Các bài học đã đăng ký đang có trong hồ sơ của bạn.';
    } else {
        button.disabled = false;
        if (enrollment.status === 'pending') {
            const retryAvailable = Number(enrollment.paymentAttempt || 1)
                < Number(enrollment.paymentMaxAttempts || 3);
            button.textContent = enrollment.paymentStatus === 'failed' || enrollment.paymentStatus === 'expired'
                ? (retryAvailable ? 'Tiếp tục thanh toán' : 'Hết lượt thanh toán')
                : 'Tiếp tục thanh toán';
            paymentNote.textContent = 'Đang chờ xác nhận thanh toán mô phỏng. Bạn có thể mở lại trang thanh toán.';
        } else {
            button.textContent = 'Đăng ký học ngay';
            paymentNote.textContent = enrollment.status === 'cancelled'
                ? 'Đăng ký trước đã được hủy. Bạn có thể đăng ký lại.'
                : '';
        }
    }
}
function formatQuantity(quantity) {
    if (quantity == null) return '';
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(Number(quantity));
}
async function renderRecipeDetail() {
    const favoriteButton = document.querySelector('[data-recipe-detail-favorite]');
    if (!favoriteButton) return;
    const recipeId = new URLSearchParams(location.search).get('id');
    if (!recipeId) throw new Error('Thiếu mã công thức trong đường dẫn.');
    const token = getAuthToken();
    const response = await fetch(`${API_BASE_URL}/api/recipes/${encodeURIComponent(recipeId)}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    const recipe = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(recipe.message || `Không tải được công thức (${response.status}).`);

    favoriteButton.dataset.recipeId = recipe.id;
    const image = document.querySelector('[data-recipe-image]');
    image.src = recipe.img || '';
    image.alt = recipe.title;
    document.querySelector('.recipe-hero').classList.toggle('single-column', !recipe.img);
    image.classList.toggle('hidden', !recipe.img);
    document.querySelector('[data-recipe-category]').textContent = `Công thức · ${recipe.category}`;
    document.querySelector('[data-recipe-title]').textContent = recipe.title;
    document.querySelector('[data-detail-breadcrumb-title]').textContent = recipe.title;
    document.querySelector('[data-recipe-summary]').textContent = recipe.summary || '';
    document.querySelector('[data-recipe-total-time]').textContent =
        `${Number(recipe.prepTimeMinutes || 0) + Number(recipe.cookTimeMinutes || 0)} phút`;
    document.querySelector('[data-recipe-level]').textContent = recipe.level;
    document.querySelectorAll('[data-recipe-servings]').forEach(element => {
        element.textContent = `${recipe.servings} người`;
    });
    document.querySelector('[data-recipe-prep-time]').textContent = `${recipe.prepTimeMinutes} phút`;
    document.querySelector('[data-recipe-cook-time]').textContent = `${recipe.cookTimeMinutes} phút`;
    document.querySelector('[data-recipe-calories]').textContent =
        recipe.calories == null ? 'Chưa cập nhật' : `${recipe.calories} kcal`;
    const recipeAccess = document.querySelector('[data-recipe-access]');
    const recipeContent = document.querySelector('[data-recipe-content]');
    if (recipe.requiresLogin) {
        const returnUrl = `recipe-detail.html?id=${encodeURIComponent(recipe.id)}`;
        recipeAccess.classList.remove('hidden');
        document.querySelector('[data-recipe-login]').href =
            `login.html?return=${encodeURIComponent(returnUrl)}`;
        document.querySelector('[data-recipe-register]').href =
            `register.html?return=${encodeURIComponent(returnUrl)}`;
        recipeContent.classList.add('hidden');
        document.querySelector('[data-print]').classList.add('hidden');
    }
    const recipeReviews = recipe.reviews || [];
    renderReviews(document.querySelector('[data-recipe-reviews]'), recipeReviews);
    setReviewSummary(document.querySelector('[data-recipe-review-summary]'), recipeReviews);
    const reviewForm = document.querySelector('[data-recipe-review-form]');
    if (reviewForm) reviewForm.dataset.recipeId = recipe.id;

    const ingredients = document.querySelector('[data-recipe-ingredients]');
    ingredients.innerHTML = recipe.ingredients.length
        ? recipe.ingredients.map(item => {
            const amount = item.quantity == null ? '' : `${formatQuantity(item.quantity)} `;
            return `<li class="ingredient">${escapeHtml(`${amount}${item.unit || ''}`.trim())} ${escapeHtml(item.name)}</li>`;
        }).join('')
        : '<li class="notice">Nguyên liệu chưa được cập nhật.</li>';
    const steps = document.querySelector('[data-recipe-steps]');
    steps.innerHTML = recipe.steps.length
        ? recipe.steps.map((step, index) => `<div class="step"><div class="step-number">${index + 1}</div><div><h3>${escapeHtml(step.title || `Bước ${index + 1}`)}</h3><p>${escapeHtml(step.instruction)}</p></div></div>`).join('')
        : '<p class="notice">Các bước nấu chưa được cập nhật.</p>';
    const chefTipSection = document.querySelector('[data-recipe-chef-tip-section]');
    if (recipe.chefTip) {
        document.querySelector('[data-recipe-chef-tip]').textContent = recipe.chefTip;
        chefTipSection.classList.remove('hidden');
    }
    await syncRecipeFavorites();
}
async function renderCertificatePage() {
    const page = document.querySelector('[data-certificate-page]');
    if (!page) return;
    const enrollmentId = new URLSearchParams(location.search).get('enrollmentId');
    const token = getAuthToken();
    if (!token) {
        const returnUrl = enrollmentId
            ? `certificate.html?enrollmentId=${encodeURIComponent(enrollmentId)}`
            : 'certificate.html';
        page.classList.remove('hidden');
        page.innerHTML = `<div class="empty-state"><h2>Vui lòng đăng nhập</h2><p>Đăng nhập để xem chứng chỉ của bạn.</p><a class="btn" href="login.html?return=${encodeURIComponent(returnUrl)}">Đăng nhập</a></div>`;
        return;
    }
    const error = document.querySelector('[data-certificate-error]');
    try {
        if (!enrollmentId || !/^\d+$/.test(enrollmentId)) {
            throw new Error('Thiếu mã ghi danh hợp lệ để xem chứng chỉ.');
        }
        const certificate = await profileRequest(
            `/api/users/me/enrollments/${encodeURIComponent(enrollmentId)}/certificate`, token);
        document.querySelector('[data-certificate-student]').textContent = certificate.studentName;
        document.querySelector('[data-certificate-course]').textContent = certificate.courseTitle;
        document.querySelector('[data-certificate-chef]').textContent = certificate.chef;
        document.querySelector('[data-certificate-code]').textContent = certificate.certificateCode;
        document.querySelector('[data-certificate-date]').textContent =
            new Date(certificate.issuedAt).toLocaleDateString('vi-VN');
        page.classList.remove('hidden');
        document.querySelector('[data-certificate-actions]').classList.remove('hidden');
        document.querySelector('[data-print-certificate]').addEventListener('click', () => window.print());
    } catch (requestError) {
        error.textContent = requestError.message || 'Không thể tải chứng chỉ.';
        error.classList.remove('hidden');
    }
}
async function renderProfile() {
    const main = document.querySelector('main');
    const token = getAuthToken();
    if (!token) {
        showProfileLoginRequired(main);
        return;
    }
    try {
        const user = await profileRequest('/api/auth/me', token);
        if (user.role === 'CHEF') {
            window.location.replace('chef-profile.html');
            return;
        }
        if (user.role === 'ADMIN') {
            window.location.replace('admin.html');
            return;
        }
        const [enrollments, favorites] = await Promise.all([
            profileRequest('/api/users/me/enrollments', token),
            profileRequest('/api/users/me/favorites', token)
        ]);
        let certificates = [];
        const certificateContainer = document.querySelector('[data-my-certificates]');
        const certificateTabCount = document.querySelector('[data-certificate-tab-count]');
        try {
            certificates = await profileRequest('/api/users/me/certificates', token);
            if (certificateTabCount) certificateTabCount.textContent = certificates.length;
        } catch (error) {
            certificateTabCount?.classList.add('hidden');
            if (certificateContainer) {
                certificateContainer.innerHTML = `<p class="notice">${escapeHtml(error.message || 'Không tải được chứng chỉ.')}</p>`;
            }
        }
        setCurrentUser(user);
        setProfileUser(user);
        const visibleEnrollments = enrollments.filter(enrollment => enrollment.status !== 'cancelled');
        const enrolledCount = enrollments.filter(enrollment =>
            enrollment.status === 'active' || enrollment.status === 'completed'
        ).length;
        document.querySelector('[data-enrollment-count]').textContent = enrolledCount;
        document.querySelector('[data-completed-count]').textContent =
            enrollments.filter(enrollment => enrollment.status === 'completed').length;
        document.querySelector('[data-active-course-count]').textContent =
            enrollments.filter(enrollment => enrollment.status === 'active').length;
        document.querySelector('[data-favorite-count]').textContent = favorites.length;
        document.querySelector('[data-enrollment-tab-count]').textContent = visibleEnrollments.length;
        document.querySelector('[data-favorite-tab-count]').textContent = favorites.length;

        const enrollmentContainer = document.querySelector('[data-my-enrollments]');
        enrollmentContainer.innerHTML = visibleEnrollments.length
            ? visibleEnrollments.map(renderEnrollment).join('')
            : '<p class="notice">Bạn chưa đăng ký khóa học nào.</p>';
        const progressContainer = document.querySelector('[data-profile-progress]');
        progressContainer.innerHTML = visibleEnrollments.length
            ? visibleEnrollments.map(renderEnrollmentProgress).join('')
            : '<p class="notice">Bạn chưa có tiến độ học tập nào.</p>';

        const favoriteContainer = document.querySelector('[data-my-favorites]');
        favoriteContainer.innerHTML = favorites.map(recipeCard).join('');
        favoriteContainer.querySelectorAll('[data-favorite]').forEach(button => {
            button.classList.add('active');
            button.textContent = '♥';
        });
        document.querySelector('[data-favorites-empty]').hidden = favorites.length > 0;
        if (certificateContainer && certificates.length) {
            certificateContainer.innerHTML = certificates.map(certificate => `
                <article class="certificate-list-item">
                    <div><span class="eyebrow">Chứng chỉ hoàn thành</span>
                        <h3>${escapeHtml(certificate.courseTitle)}</h3>
                        <p>Mã chứng chỉ: <strong>${escapeHtml(certificate.certificateCode)}</strong></p>
                        <p>Ngày cấp: ${escapeHtml(new Date(certificate.issuedAt).toLocaleDateString('vi-VN'))}</p>
                    </div>
                    <button class="btn btn-outline" type="button" data-view-certificate
                        data-enrollment-id="${escapeHtml(certificate.enrollmentId)}">Xem chứng chỉ</button>
                </article>`).join('');
        } else if (certificateContainer && !certificateContainer.innerHTML) {
            certificateContainer.innerHTML = `<div class="profile-empty-state">
                <span aria-hidden="true">🎓</span><h2>Chưa có chứng chỉ</h2>
                <p>Hoàn thành bài học và đạt quiz tổng kết để nhận chứng chỉ.</p>
            </div>`;
        }
    } catch (error) {
        console.error(error);
        if (!getAuthToken()) {
            showProfileLoginRequired(main, 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.');
        } else {
            const profileEmail = document.querySelector('[data-profile-email]');
            if (profileEmail) profileEmail.textContent = error.message || 'Không thể tải dữ liệu hồ sơ.';
        }
    }
}
function updateAuthUI() {
    const user = getCurrentUser();
    const isAdmin = user?.role === 'ADMIN';
    document.body.classList.toggle('admin-mode', isAdmin);
    document.querySelectorAll('#header .nav').forEach(el => el.classList.toggle('hidden', isAdmin));
    const brand = document.querySelector('#header .brand');
    if (brand) brand.href = isAdmin ? 'admin.html' : 'index.html';
    document.querySelectorAll('.profile-nav').forEach(el => {
        el.classList.toggle('hidden', !user || user.role === 'ADMIN');
        if (user) el.href = user.role === 'CHEF' ? 'chef-profile.html' : 'profile.html';
    });
    document.querySelectorAll('[data-chef-nav]').forEach(el => el.classList.toggle('hidden', user?.role !== 'CHEF'));
    document.querySelectorAll('[data-admin-nav]').forEach(el => el.classList.toggle('hidden', user?.role !== 'ADMIN'));
    document.querySelectorAll('.auth-login').forEach(el => {
        if (user) {
            el.textContent = 'Đăng xuất';
            el.href = '#logout';
            el.classList.add('auth-logout');
        } else {
            el.textContent = 'Đăng nhập';
            el.href = 'login.html';
            el.classList.remove('auth-logout');
        }
    });
    document.querySelectorAll('.auth-signup').forEach(el => el.classList.toggle('hidden', !!user));
    document.querySelectorAll('.auth-logout').forEach(el => el.addEventListener('click', e => {
        e.preventDefault();
        setCurrentUser(null);
        window.location.href = 'index.html';
    }));
}
function bindReviewForm(form, type) {
    if (!form) return;
    form.addEventListener('submit', async event => {
        event.preventDefault();
        const id = form.dataset[`${type}Id`];
        const token = getAuthToken();
        if (!id) return;
        if (!token) {
            const page = type === 'recipe' ? 'recipe-detail' : 'course-detail';
            location.href = `login.html?return=${encodeURIComponent(`${page}.html?id=${id}`)}`;
            return;
        }
        const error = form.querySelector('[data-review-error]');
        const submit = form.querySelector('[type="submit"]');
        error.textContent = '';
        error.classList.add('hidden');
        submit.disabled = true;
        try {
            const endpoint = `/api/${type === 'recipe' ? 'recipes' : 'courses'}/${encodeURIComponent(id)}`;
            await profileRequest(`${endpoint}/reviews`, token, {
                method: 'POST',
                body: JSON.stringify({
                    rating: Number(form.elements.rating.value),
                    content: form.elements.content.value.trim()
                })
            });
            const response = await fetch(`${API_BASE_URL}${endpoint}`);
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.message || 'Không thể tải lại đánh giá.');
            const reviews = type === 'recipe' ? result.reviews || [] : result.reviews || [];
            renderReviews(document.querySelector(`[data-${type}-reviews]`), reviews);
            setReviewSummary(document.querySelector(`[data-${type}-review-summary]`), reviews);
            form.reset();
            notify('Đã lưu đánh giá của bạn.');
        } catch (requestError) {
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            submit.disabled = false;
        }
    });
}
document.addEventListener('DOMContentLoaded', () => {
    localStorage.removeItem('mealiciousUsers');
    renderCards().then(() => syncRecipeFavorites().catch(error => console.error(error)));
    renderCategoryFilter();
    updateAuthUI();
    const requestedReturn = new URLSearchParams(location.search).get('return');
    if (requestedReturn && safeReturnUrl(requestedReturn) !== 'profile.html') {
        sessionStorage.setItem('mealiciousAuthReturn', requestedReturn);
    }
    document.querySelectorAll('[data-auth-return-link]').forEach(link => {
        const returnUrl = requestedReturn || sessionStorage.getItem('mealiciousAuthReturn');
        if (returnUrl && safeReturnUrl(returnUrl) !== 'profile.html') {
            link.href = `${link.getAttribute('href')}?return=${encodeURIComponent(returnUrl)}`;
        }
    });
    const toggle = document.querySelector('.menu-toggle'); if (toggle) toggle.addEventListener('click', () => document.querySelector('.nav').classList.toggle('open'));
    const paymentDialog = document.querySelector('[data-payment-dialog]');
    if (paymentDialog) {
        paymentDialog.addEventListener('cancel', event => {
            stopPaymentPolling();
        });
        paymentDialog.addEventListener('close', stopPaymentPolling);
    }
    document.addEventListener('click', async e => {
        const profileTab = e.target.closest('[data-profile-tab]');
        if (profileTab) {
            const selectedTab = profileTab.dataset.profileTab;
            document.querySelectorAll('[data-profile-tab]').forEach(tab => {
                const isSelected = tab === profileTab;
                tab.classList.toggle('active', isSelected);
                tab.setAttribute('aria-selected', String(isSelected));
                tab.tabIndex = isSelected ? 0 : -1;
            });
            document.querySelectorAll('[data-profile-panel]').forEach(panel => {
                panel.classList.toggle('hidden', panel.dataset.profilePanel !== selectedTab);
            });
            return;
        }
        const confirmEnrollment = e.target.closest('[data-enrollment-confirm-proceed]');
        if (confirmEnrollment) {
            const confirmDialog = document.querySelector('[data-enrollment-confirm-dialog]');
            const enrollButton = document.querySelector('[data-course-enroll]');
            confirmDialog.close();
            if (enrollButton) {
                enrollButton.dataset.enrollmentConfirmed = 'true';
                enrollButton.click();
            }
            return;
        }
        if (e.target.closest('[data-enrollment-confirm-cancel]')) {
            document.querySelector('[data-enrollment-confirm-dialog]').close();
            return;
        }
        const enrollButton = e.target.closest('[data-course-enroll]');
        if (enrollButton) {
            if (!getAuthToken()) {
                location.href = `login.html?return=${encodeURIComponent(enrollButton.dataset.returnUrl || 'profile.html')}`;
                return;
            }
            if (enrollButton.dataset.enrollmentStatus === 'pending') {
                if (enrollButton.dataset.paymentStatus === 'failed' || enrollButton.dataset.paymentStatus === 'expired') {
                    const attemptsUsed = Number(enrollButton.dataset.paymentAttempt || 1);
                    const maxAttempts = Number(enrollButton.dataset.paymentMaxAttempts || 3);
                    if (attemptsUsed >= maxAttempts) {
                        notify('Bạn đã hết số lần thanh toán. Vui lòng liên hệ hỗ trợ để được giúp đỡ.');
                        return;
                    }
                    enrollButton.disabled = true;
                    try {
                        const payment = await profileRequest(
                            `/api/payments/${enrollButton.dataset.paymentId}/retry`,
                            getAuthToken(),
                            { method: 'POST' }
                        );
                        enrollButton.dataset.paymentStatus = payment.status;
                        enrollButton.dataset.paymentId = payment.paymentId;
                        enrollButton.dataset.paymentAttempt = payment.attemptNumber;
                        enrollButton.dataset.paymentMaxAttempts = payment.maxAttempts;
                        showPaymentDialog(payment);
                    } catch (error) {
                        notify(error.message);
                    } finally {
                        enrollButton.disabled = false;
                    }
                } else {
                    showPaymentDialog({
                        paymentId: enrollButton.dataset.paymentId,
                        paymentStatus: enrollButton.dataset.paymentStatus,
                        paymentAttempt: enrollButton.dataset.paymentAttempt,
                        paymentMaxAttempts: enrollButton.dataset.paymentMaxAttempts
                    });
                }
                return;
            }
            if (!['not-enrolled', 'cancelled'].includes(enrollButton.dataset.enrollmentStatus)) return;
            if (Number(enrollButton.dataset.priceAmount) > 0
                && enrollButton.dataset.enrollmentConfirmed !== 'true') {
                const confirmDialog = document.querySelector('[data-enrollment-confirm-dialog]');
                if (!confirmDialog.open) confirmDialog.showModal();
                return;
            }
            delete enrollButton.dataset.enrollmentConfirmed;
            enrollButton.disabled = true;
            try {
                const enrollment = await profileRequest(
                    `/api/courses/${enrollButton.dataset.courseId}/enroll`,
                    getAuthToken(),
                    { method: 'POST' }
                );
                const status = enrollment.status;
                enrollButton.dataset.enrollmentStatus = status;
                enrollButton.dataset.paymentStatus = enrollment.paymentStatus || '';
                enrollButton.dataset.paymentId = enrollment.paymentId || '';
                enrollButton.dataset.paymentAttempt = enrollment.paymentAttempt || '';
                enrollButton.dataset.paymentMaxAttempts = enrollment.paymentMaxAttempts || 3;
                if (status === 'active' || status === 'completed') {
                    enrollButton.textContent = status === 'completed' ? 'Đã hoàn thành' : 'Đã đăng ký khóa học';
                    enrollButton.disabled = true;
                    notify('Đăng ký thành công! Khóa học đã được thêm vào hồ sơ.');
                    document.querySelector('[data-course-payment-note]').textContent =
                        'Khóa học đã có trong hồ sơ của bạn.';
                } else {
                    enrollButton.textContent = 'Tiếp tục thanh toán';
                    enrollButton.disabled = false;
                    document.querySelector('[data-course-payment-note]').textContent =
                        'Xác nhận thanh toán mô phỏng để mở quyền truy cập khóa học.';
                    showPaymentDialog({
                        paymentId: enrollment.paymentId,
                        paymentStatus: enrollment.paymentStatus,
                        paymentAttempt: enrollment.paymentAttempt,
                        paymentMaxAttempts: enrollment.paymentMaxAttempts
                    });
                }
            } catch (error) {
                notify(error.message);
                enrollButton.disabled = false;
            }
            return;
        }
        if (e.target.closest('[data-payment-dialog-close]')) {
            stopPaymentPolling();
            paymentDialog.close();
            return;
        }
        const demoConfirmButton = e.target.closest('[data-payment-demo-confirm]');
        if (demoConfirmButton) {
            demoConfirmButton.disabled = true;
            const paymentId = demoConfirmButton.dataset.paymentId;
            const error = paymentDialog.querySelector('[data-payment-dialog-error]');
            error.textContent = '';
            error.classList.add('hidden');
            try {
                const payment = await profileRequest(
                    `/api/payments/${encodeURIComponent(paymentId)}/demo-confirm`,
                    getAuthToken(),
                    { method: 'POST' }
                );
                if (payment.status !== 'succeeded') throw new Error('Thanh toán mô phỏng chưa hoàn tất.');
                window.location.href = `payment-success.html?id=${encodeURIComponent(paymentId)}`;
            } catch (requestError) {
                error.textContent = requestError.message;
                error.classList.remove('hidden');
            } finally {
                demoConfirmButton.disabled = false;
            }
            return;
        }
        const editProfile = e.target.closest('[data-edit-profile]');
        if (editProfile) {
            document.querySelector('[data-profile-tab="account"]').click();
            document.querySelector('[data-profile-modal]').showModal();
            return;
        }
        if (e.target.closest('[data-cancel-profile]')) {
            document.querySelector('[data-profile-modal]').close();
            return;
        }
        const viewCertificate = e.target.closest('[data-view-certificate]');
        if (viewCertificate) {
            const enrollmentId = viewCertificate.dataset.enrollmentId;
            const token = getAuthToken();
            const dialog = document.querySelector('[data-profile-certificate-modal]');
            const loading = dialog.querySelector('[data-profile-certificate-loading]');
            const error = dialog.querySelector('[data-profile-certificate-error]');
            const page = dialog.querySelector('[data-profile-certificate-page]');
            const actions = dialog.querySelector('[data-profile-certificate-actions]');
            error.textContent = '';
            error.classList.add('hidden');
            page.classList.add('hidden');
            actions.classList.add('hidden');
            loading.classList.remove('hidden');
            dialog.showModal();
            try {
                if (!token) throw new Error('Vui lòng đăng nhập lại để xem chứng chỉ.');
                if (!enrollmentId) throw new Error('Không tìm thấy mã ghi danh của chứng chỉ.');
                const certificate = await profileRequest(
                    `/api/users/me/enrollments/${encodeURIComponent(enrollmentId)}/certificate`, token);
                dialog.querySelector('[data-profile-certificate-student]').textContent = certificate.studentName;
                dialog.querySelector('[data-profile-certificate-course]').textContent = certificate.courseTitle;
                dialog.querySelector('[data-profile-certificate-chef]').textContent = certificate.chef;
                dialog.querySelector('[data-profile-certificate-code]').textContent = certificate.certificateCode;
                dialog.querySelector('[data-profile-certificate-date]').textContent =
                    new Date(certificate.issuedAt).toLocaleDateString('vi-VN');
                dialog.querySelector('[data-profile-certificate-print]').href =
                    `certificate.html?enrollmentId=${encodeURIComponent(enrollmentId)}`;
                loading.classList.add('hidden');
                page.classList.remove('hidden');
                actions.classList.remove('hidden');
            } catch (requestError) {
                loading.classList.add('hidden');
                error.textContent = requestError.message || 'Không thể tải chứng chỉ.';
                error.classList.remove('hidden');
            }
            return;
        }
        if (e.target.closest('[data-close-profile-certificate]')) {
            document.querySelector('[data-profile-certificate-modal]').close();
            return;
        }
        const fav = e.target.closest('[data-favorite]');
        if (!fav) return;
        const recipeId = fav.closest('[data-recipe-id]')?.dataset.recipeId;
        const token = getAuthToken();
        if (!recipeId || !token) {
            notify(token ? 'Không tìm thấy mã công thức.' : 'Đăng nhập để lưu công thức yêu thích.');
            return;
        }
        const isFavorite = fav.classList.contains('active');
        try {
            const response = await fetch(`${API_BASE_URL}/api/recipes/${recipeId}/favorite`, {
                method: isFavorite ? 'DELETE' : 'POST',
                headers: { Authorization: `Bearer ${token}` }
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok) throw new Error(result.message || 'Không thể cập nhật công thức yêu thích.');
            fav.classList.toggle('active', !isFavorite);
            fav.setAttribute('aria-pressed', String(!isFavorite));
            fav.textContent = fav.hasAttribute('data-recipe-detail-favorite')
                ? (isFavorite ? '♡ Lưu công thức' : '♥ Đã lưu')
                : (isFavorite ? '♡' : '♥');
            notify(isFavorite ? 'Đã bỏ khỏi mục yêu thích' : 'Đã lưu công thức yêu thích');
            if (location.pathname.endsWith('/profile.html')) await renderProfile();
        } catch (error) {
            notify(error.message);
        }
    });
    document.addEventListener('keydown', e => {
        const currentTab = e.target.closest('[data-profile-tab]');
        if (!currentTab) return;
        const tabs = [...document.querySelectorAll('[data-profile-tab]')];
        const currentIndex = tabs.indexOf(currentTab);
        const nextIndex = e.key === 'ArrowRight'
            ? (currentIndex + 1) % tabs.length
            : e.key === 'ArrowLeft'
                ? (currentIndex - 1 + tabs.length) % tabs.length
                : e.key === 'Home'
                    ? 0
                    : e.key === 'End'
                        ? tabs.length - 1
                        : -1;
        if (nextIndex < 0) return;
        e.preventDefault();
        tabs[nextIndex].focus();
        tabs[nextIndex].click();
    });
    const profileModal = document.querySelector('[data-profile-modal]');
    if (profileModal) {
        profileModal.addEventListener('click', event => {
            if (event.target === profileModal) profileModal.close();
        });
    }
    const profileCertificateModal = document.querySelector('[data-profile-certificate-modal]');
    if (profileCertificateModal) {
        profileCertificateModal.addEventListener('click', event => {
            if (event.target === profileCertificateModal) profileCertificateModal.close();
        });
    }
    const profileForm = document.querySelector('[data-profile-form]');
    if (profileForm) profileForm.addEventListener('submit', async e => {
        e.preventDefault();
        const token = getAuthToken();
        const error = profileForm.querySelector('[data-profile-error]');
        const button = profileForm.querySelector('button[type="submit"]');
        error.classList.add('hidden');
        button.disabled = true;
        try {
            const user = await profileRequest('/api/auth/me', token, {
                method: 'PATCH',
                body: JSON.stringify({
                    name: profileForm.elements.name.value.trim(),
                    avatarUrl: profileForm.elements.avatarUrl.value.trim(),
                    bio: profileForm.elements.bio.value.trim()
                })
            });
            setCurrentUser(user);
            setProfileUser(user);
            profileModal.close();
            notify('Đã cập nhật hồ sơ.');
        } catch (requestError) {
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            button.disabled = false;
        }
    });
    bindReviewForm(document.querySelector('[data-recipe-review-form]'), 'recipe');
    bindReviewForm(document.querySelector('[data-course-review-form]'), 'course');
    document.querySelector('[data-print]')?.addEventListener('click', () => window.print());
    const search = document.querySelector('[data-search-input]');
    const filter = document.querySelector('[data-filter]');
    const levelFilter = document.querySelector('[data-level-filter], [data-difficulty-filter]');
    function applyFilter() {
        const query = (search?.value || '').toLowerCase().trim();
        const category = filter?.value || 'all';
        const level = levelFilter?.value || 'all';
        document.querySelectorAll('.recipe-card,.course-card').forEach(card => {
            const matchesQuery = card.dataset.search.includes(query);
            const matchesCategory = category === 'all' || card.dataset.category === category;
            const matchesLevel = level === 'all' || card.dataset.level === level;
            card.classList.toggle('hidden', !(matchesQuery && matchesCategory && matchesLevel));
        });
    }
    if (search) search.addEventListener('input', applyFilter);
    if (filter) filter.addEventListener('change', applyFilter);
    if (levelFilter) levelFilter.addEventListener('change', applyFilter);
    const registerForm = document.querySelector('[data-register-form]');
    if (registerForm) registerForm.addEventListener('submit', async e => {
        e.preventDefault();
        const name = registerForm.querySelector('[name="name"]').value.trim();
        const email = registerForm.querySelector('[name="email"]').value.trim().toLowerCase();
        const password = registerForm.querySelector('[name="password"]').value;
        const confirm = registerForm.querySelector('[name="confirmPassword"]').value;
        const error = registerForm.querySelector('[data-form-error]');
        const button = registerForm.querySelector('button[type="submit"]');
        const showError = message => {
            error.textContent = message;
            error.classList.remove('hidden', 'success-message');
        };
        error.classList.add('hidden');
        if (password.length < 8 || !/\p{L}/u.test(password) || !/\d/.test(password)) {
            return showError('Mật khẩu cần có ít nhất 8 ký tự, gồm chữ cái và chữ số.');
        }
        if (password !== confirm) return showError('Mật khẩu xác nhận chưa khớp.');
        button.disabled = true;
        try {
            const result = await authRequest('register', { name, email, password });
            setCurrentUser(result.user, result.token);
            const returnTo = new URLSearchParams(location.search).get('return')
                || sessionStorage.getItem('mealiciousAuthReturn');
            const safeReturn = returnTo
                ? safeReturnUrl(returnTo)
                : result.user.role === 'CHEF' ? 'chef-dashboard.html' : 'profile.html';
            sessionStorage.removeItem('mealiciousAuthReturn');
            window.location.href = safeReturn;
        } catch (requestError) {
            showError(requestError.message);
        } finally {
            button.disabled = false;
        }
    });
    const loginForm = document.querySelector('[data-login-form]');
    if (loginForm) loginForm.addEventListener('submit', async e => {
        e.preventDefault();
        const error = loginForm.querySelector('[data-form-error]');
        const button = loginForm.querySelector('button[type="submit"]');
        error.classList.add('hidden');
        button.disabled = true;
        try {
            const result = await authRequest('login', {
                email: loginForm.querySelector('#email').value.trim().toLowerCase(),
                password: loginForm.querySelector('#password').value
            });
            setCurrentUser(result.user, result.token);
            const returnTo = new URLSearchParams(location.search).get('return')
                || sessionStorage.getItem('mealiciousAuthReturn');
            const safeReturn = returnTo
                ? safeReturnUrl(returnTo)
                : result.user.role === 'CHEF' ? 'chef-dashboard.html' : 'profile.html';
            sessionStorage.removeItem('mealiciousAuthReturn');
            window.location.href = safeReturn;
        } catch (requestError) {
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            button.disabled = false;
        }
    });
    const forgotForm = document.querySelector('[data-forgot-password-form]');
    if (forgotForm) forgotForm.addEventListener('submit', async event => {
        event.preventDefault();
        const error = forgotForm.querySelector('[data-form-error]');
        const requestFields = forgotForm.querySelector('[data-reset-request-fields]');
        const codeFields = forgotForm.querySelector('[data-reset-code-fields]');
        const isRequestStep = !requestFields.classList.contains('hidden');
        const button = event.submitter;
        error.classList.add('hidden');
        error.classList.remove('success-message');
        button.disabled = true;
        try {
            if (isRequestStep) {
                const result = await authRequest('forgot-password', {
                    email: forgotForm.elements.email.value.trim().toLowerCase()
                });
                requestFields.classList.add('hidden');
                requestFields.querySelectorAll('input').forEach(input => { input.disabled = true; });
                codeFields.classList.remove('hidden');
                codeFields.querySelectorAll('input').forEach(input => { input.disabled = false; });
                const message = forgotForm.querySelector('[data-code-message]');
                message.textContent = result.message + ' Mã có hiệu lực trong 10 phút.';
                message.classList.remove('hidden');
            } else {
                const password = forgotForm.elements.password.value;
                if (password !== forgotForm.elements.confirmPassword.value) {
                    throw new Error('Mật khẩu xác nhận chưa khớp.');
                }
                const result = await authRequest('reset-password', {
                    email: forgotForm.elements.email.value.trim().toLowerCase(),
                    code: forgotForm.elements.code.value.trim(),
                    password
                });
                error.textContent = result.message;
                error.classList.remove('hidden');
                error.classList.add('success-message');
                codeFields.querySelectorAll('input').forEach(input => { input.disabled = true; });
            }
        } catch (requestError) {
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            button.disabled = false;
        }
    });
    const resendResetCode = document.querySelector('[data-resend-reset-code]');
    if (resendResetCode && forgotForm) resendResetCode.addEventListener('click', async () => {
        const message = forgotForm.querySelector('[data-code-message]');
        const email = forgotForm.elements.email.value.trim().toLowerCase();
        resendResetCode.disabled = true;
        try {
            const result = await authRequest('forgot-password', { email });
            message.textContent = result.message + ' Nếu vừa yêu cầu mã, hãy chờ ít nhất 60 giây trước khi gửi lại.';
            message.classList.remove('hidden');
        } catch (requestError) {
            const error = forgotForm.querySelector('[data-form-error]');
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            resendResetCode.disabled = false;
        }
    });
    const changeResetEmail = document.querySelector('[data-change-reset-email]');
    if (changeResetEmail && forgotForm) changeResetEmail.addEventListener('click', () => {
        const requestFields = forgotForm.querySelector('[data-reset-request-fields]');
        const codeFields = forgotForm.querySelector('[data-reset-code-fields]');
        requestFields.classList.remove('hidden');
        requestFields.querySelectorAll('input').forEach(input => { input.disabled = false; });
        codeFields.classList.add('hidden');
        codeFields.querySelectorAll('input').forEach(input => { input.disabled = true; });
        forgotForm.querySelector('[data-code-message]').classList.add('hidden');
    });
    const resetForm = document.querySelector('[data-reset-password-form]');
    if (resetForm) resetForm.addEventListener('submit', async event => {
        event.preventDefault();
        const error = resetForm.querySelector('[data-form-error]');
        const button = resetForm.querySelector('button[type="submit"]');
        const password = resetForm.elements.password.value;
        error.classList.remove('success-message');
        error.classList.add('hidden');
        if (password !== resetForm.elements.confirmPassword.value) {
            error.textContent = 'Mật khẩu xác nhận chưa khớp.';
            error.classList.remove('hidden');
            return;
        }
        button.disabled = true;
        try {
            const result = await authRequest('reset-password', {
                email: resetForm.elements.email.value.trim().toLowerCase(),
                code: resetForm.elements.code.value.trim(),
                password
            });
            error.textContent = result.message;
            error.classList.remove('hidden');
            error.classList.add('success-message');
            resetForm.reset();
        } catch (requestError) {
            error.textContent = requestError.message;
            error.classList.remove('hidden');
        } finally {
            button.disabled = false;
        }
    });
    if (location.pathname.endsWith('/profile.html')) renderProfile();
    if (location.pathname.endsWith('/recipe-detail.html') || location.pathname.endsWith('recipe-detail.html')) {
        renderRecipeDetail().catch(error => {
            console.error(error);
            const title = document.querySelector('[data-recipe-title]');
            if (title) title.textContent = 'Không tải được công thức';
            notify(error.message);
        });
    }
    if (location.pathname.endsWith('/course-detail.html') || location.pathname.endsWith('course-detail.html')) {
        renderCourseDetail().catch(error => {
            console.error(error);
            const title = document.querySelector('[data-course-title]');
            if (title) title.textContent = 'Không tải được khóa học';
            notify(error.message);
        });
    }
    if (location.pathname.endsWith('/certificate.html') || location.pathname.endsWith('certificate.html')) {
        renderCertificatePage();
    }
});
