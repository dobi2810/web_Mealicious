(() => {
    const API_BASE_URL = 'http://localhost:8080';
    const token = () => localStorage.getItem('mealiciousAuthToken');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);

    async function request(path, options = {}) {
        const headers = { ...options.headers };
        if (token()) headers.Authorization = `Bearer ${token()}`;
        if (options.body) headers['Content-Type'] = 'application/json';
        const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
        return result;
    }

    function durationLabel(seconds) {
        const minutes = Math.floor(Number(seconds || 0) / 60);
        return `${String(minutes).padStart(2, '0')}:${String(Number(seconds || 0) % 60).padStart(2, '0')}`;
    }

    function safeHttpUrl(value) {
        try {
            const url = new URL(value, location.href);
            return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
        } catch {
            return '';
        }
    }

    function youtubeEmbedUrl(value) {
        try {
            const url = new URL(value);
            const host = url.hostname.toLowerCase();
            if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be',
                'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) return '';

            const segments = url.pathname.split('/').filter(Boolean);
            const videoId = host === 'youtu.be'
                ? segments[0]
                : url.pathname === '/watch'
                    ? url.searchParams.get('v')
                    : ['embed', 'shorts', 'live'].includes(segments[0]) ? segments[1] : '';
            if (!/^[A-Za-z0-9_-]{11}$/.test(videoId || '')) return '';

            const time = url.searchParams.get('start') || url.searchParams.get('t') || '';
            let start = /^\d+$/.test(time) ? Number(time) : 0;
            if (!start) {
                const match = time.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
                if (match && (match[1] || match[2] || match[3])) {
                    start = Number(match[1] || 0) * 3600
                        + Number(match[2] || 0) * 60
                        + Number(match[3] || 0);
                }
            }
            const embed = new URL(`https://www.youtube-nocookie.com/embed/${videoId}`);
            if (start > 0) embed.searchParams.set('start', String(start));
            return embed.href;
        } catch {
            return '';
        }
    }

    function renderLessonList(course, currentLessonId) {
        const container = document.querySelector('[data-course-lessons]');
        container.innerHTML = course.lessons.length
            ? course.lessons.map((lesson, index) => {
                const current = Number(lesson.id) === Number(currentLessonId);
                return `<a class="lesson-item${current ? ' active' : ''}"
                    href="lesson.html?courseId=${encodeURIComponent(course.id)}&lessonId=${encodeURIComponent(lesson.id)}"
                    ${current ? 'aria-current="page"' : ''}>
                    ${String(index + 1).padStart(2, '0')}. ${escapeHtml(lesson.title)}
                    <small>${lesson.isPreview ? 'Học thử · ' : ''}${durationLabel(lesson.durationSeconds)}</small>
                </a>`;
            }).join('')
            : '<p class="notice">Khóa học chưa có bài học.</p>';
    }

    function renderMaterials(materials) {
        const container = document.querySelector('[data-lesson-materials]');
        const validMaterials = materials.map(material => ({
            ...material,
            url: safeHttpUrl(material.fileUrl)
        }));
        container.innerHTML = validMaterials.length
            ? `<h3>Tài liệu bài học</h3><ul>${validMaterials.map(material => material.url
                ? `<li><a href="${escapeHtml(material.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(material.title)}</a></li>`
                : `<li>${escapeHtml(material.title)}</li>`
            ).join('')}</ul>`
            : '';
    }

    function renderQuiz(quiz, course, lesson, completeButton, progressLabel, errorElement) {
        const container = document.querySelector('[data-lesson-quiz]');
        container.classList.remove('hidden');
        container.innerHTML = `
            <h3>Kiểm tra sau bài học</h3>
            <p>Đạt ít nhất ${quiz.passingScore}% để hoàn thành bài học.</p>
            <form data-quiz-form>
                ${quiz.questions.map((question, questionIndex) => `
                    <fieldset style="margin: 16px 0; border: 1px solid var(--line); border-radius: 12px; padding: 12px;">
                        <legend><strong>Câu ${questionIndex + 1}: ${escapeHtml(question.prompt)}</strong></legend>
                        ${['A', 'B', 'C', 'D'].map(option => {
                            const text = question[`option${option}`];
                            return text ? `
                                <label style="display:block;">
                                    <input type="radio" name="answer-${questionIndex}" value="${option}" required>
                                    ${escapeHtml(text)}
                                </label>` : '';
                        }).join('')}
                    </fieldset>
                `).join('')}
                <p class="form-error hidden" data-quiz-error role="alert"></p>
                <button class="btn" type="submit">Nộp quiz</button>
            </form>`;
        container.scrollIntoView({ behavior: 'smooth', block: 'start' });

        const form = container.querySelector('[data-quiz-form]');
        form.addEventListener('submit', async event => {
            event.preventDefault();
            const submitButton = form.querySelector('button[type="submit"]');
            submitButton.disabled = true;
            const quizError = container.querySelector('[data-quiz-error]');
            quizError.classList.add('hidden');
            const answers = quiz.questions.map((_, index) =>
                form.querySelector(`input[name="answer-${index}"]:checked`)?.value || '');
            try {
                const result = await request(
                    `/api/courses/${encodeURIComponent(course.id)}/lessons/${encodeURIComponent(lesson.id)}/quiz/submit`,
                    {
                        method: 'POST',
                        body: JSON.stringify({
                            answers,
                            lastPositionSeconds: 0
                        })
                    }
                );
                quizError.textContent = `${result.message} Điểm: ${result.score}% (${result.correctAnswers}/${result.totalQuestions})`;
                quizError.classList.toggle('hidden', result.passed);
                if (result.passed) {
                    quizError.className = 'notice';
                    quizError.textContent = `${result.message} Điểm: ${result.score}% (${result.correctAnswers}/${result.totalQuestions})`;
                    completeButton.disabled = true;
                    completeButton.textContent = '✓ Đã hoàn thành';
                    progressLabel.textContent = 'Tiến độ đã được lưu.';
                    const lastLesson = course.lessons[course.lessons.length - 1];
                    if (Number(lastLesson?.id) === Number(lesson.id)) {
                        const finalQuizLink = document.createElement('a');
                        finalQuizLink.className = 'btn btn-outline';
                        finalQuizLink.href = `course-detail.html?id=${encodeURIComponent(course.id)}#course-final-quiz`;
                        finalQuizLink.textContent = 'Làm quiz tổng kết để nhận chứng chỉ';
                        quizError.after(finalQuizLink);
                    }
                    form.querySelectorAll('input, button').forEach(element => { element.disabled = true; });
                } else {
                    quizError.classList.remove('hidden');
                    submitButton.disabled = false;
                }
            } catch (error) {
                quizError.textContent = error.message;
                quizError.classList.remove('hidden');
                submitButton.disabled = false;
            }
        });
    }

    async function initialize() {
        const params = new URLSearchParams(location.search);
        const courseId = params.get('courseId');
        const lessonId = params.get('lessonId');
        const errorElement = document.querySelector('[data-lesson-error]');
        const title = document.querySelector('[data-lesson-title]');
        if (!courseId || !lessonId) {
            title.textContent = 'Chưa chọn bài học';
            errorElement.textContent = 'Mở bài học từ trang chi tiết khóa học để tiếp tục.';
            errorElement.classList.remove('hidden');
            return;
        }

        try {
            const course = await request(`/api/courses/${encodeURIComponent(courseId)}`);
            document.title = `Bài học · ${course.title} | Mealicious`;
            document.querySelector('[data-lesson-course]').textContent = course.title;
            document.querySelector('[data-course-link]').href = `course-detail.html?id=${encodeURIComponent(course.id)}`;
            renderLessonList(course, lessonId);

            const lesson = await request(
                `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}`
            );
            title.textContent = lesson.title;
            document.querySelector('[data-lesson-description]').textContent = lesson.description || '';
            document.querySelector('[data-lesson-heading]').textContent = lesson.title;
            document.querySelector('[data-lesson-body]').textContent = lesson.description || 'Bài học chưa có mô tả.';
            document.querySelector('[data-lesson-position]').textContent =
                `${lesson.isPreview ? 'Bài học thử' : 'Bài học'} ${lesson.position} · ${durationLabel(lesson.durationSeconds)}`;
            renderMaterials(lesson.materials || []);

            const youtubeFrame = document.querySelector('[data-lesson-youtube]');
            const videoEmpty = document.querySelector('[data-video-empty]');
            const youtubeUrl = youtubeEmbedUrl(lesson.videoUrl || '');
            if (youtubeUrl) {
                youtubeFrame.src = youtubeUrl;
                youtubeFrame.classList.remove('hidden');
                videoEmpty.classList.add('hidden');
            }

            const progressLabel = document.querySelector('[data-lesson-progress]');
            if (!token()) {
                if (lesson.isPreview) progressLabel.textContent = 'Đăng nhập và đăng ký khóa học để lưu tiến độ.';
                return;
            }
            const enrollments = await request('/api/users/me/enrollments');
            const enrollment = enrollments.find(item =>
                Number(item.courseId) === Number(course.id) && ['active', 'completed'].includes(item.status)
            );
            if (!enrollment) {
                progressLabel.textContent = 'Đăng ký khóa học để lưu tiến độ học.';
                return;
            }

            const progressRows = await request(`/api/users/me/enrollments/${enrollment.enrollmentId}/progress`);
            const progress = progressRows.find(item => Number(item.lessonId) === Number(lesson.id));
            const completeButton = document.querySelector('[data-lesson-complete]');
            completeButton.classList.remove('hidden');
            if (progress?.status !== 'completed') {
                completeButton.textContent = 'Kiểm tra & hoàn thành';
            }
            if (progress?.status === 'completed') {
                completeButton.disabled = true;
                completeButton.textContent = '✓ Đã hoàn thành';
                progressLabel.textContent = 'Tiến độ đã được lưu.';
            }
            completeButton.addEventListener('click', async () => {
                completeButton.disabled = true;
                errorElement.textContent = '';
                errorElement.classList.add('hidden');
                try {
                    const quiz = await request(
                        `/api/courses/${encodeURIComponent(course.id)}/lessons/${encodeURIComponent(lesson.id)}/quiz`
                    );
                    if (!quiz.hasQuiz) {
                        await request(
                            `/api/courses/${encodeURIComponent(course.id)}/lessons/${encodeURIComponent(lesson.id)}/progress`,
                            {
                                method: 'PUT',
                                body: JSON.stringify({ status: 'completed', lastPositionSeconds: 0 })
                            }
                        );
                        completeButton.textContent = '✓ Đã hoàn thành';
                        progressLabel.textContent = 'Tiến độ đã được lưu.';
                        completeButton.disabled = true;
                        return;
                    }
                    renderQuiz(quiz, course, lesson, completeButton, progressLabel, errorElement);
                } catch (error) {
                    errorElement.textContent = error.message;
                    errorElement.classList.remove('hidden');
                    completeButton.disabled = false;
                }
            });
        } catch (error) {
            console.error(error);
            errorElement.textContent = error.message;
            errorElement.classList.remove('hidden');
            document.querySelector('[data-lesson-body]').textContent = '';
        }
    }

    document.addEventListener('DOMContentLoaded', initialize);
})();
