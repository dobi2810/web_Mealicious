(() => {
    const API_BASE_URL = 'http://localhost:8080';
    const token = () => localStorage.getItem('mealiciousAuthToken');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const money = value => new Intl.NumberFormat('vi-VN', {
        style: 'currency', currency: 'VND', maximumFractionDigits: 0
    }).format(Number(value || 0));
    const statusLabels = {
        draft: 'Bản nháp · chờ duyệt',
        published: 'Đã xuất bản',
        archived: 'Đã lưu trữ'
    };

    async function request(path, options = {}) {
        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${token()}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('mealiciousCurrentUser');
                localStorage.removeItem('mealiciousAuthToken');
                location.href = 'login.html?return=chef-dashboard.html';
            }
            throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
        }
        return result;
    }

    function notify(message) {
        const toast = document.querySelector('.toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        window.setTimeout(() => toast.classList.remove('show'), 2600);
    }

    function showFormError(form, message) {
        const error = form.querySelector('[data-course-error], [data-recipe-error], [data-lesson-error]');
        error.textContent = message;
        error.classList.remove('hidden');
    }

    function clearFormError(form) {
        const error = form.querySelector('[data-course-error], [data-recipe-error], [data-lesson-error]');
        if (error) {
            error.textContent = '';
            error.classList.add('hidden');
        }
    }

    function slugify(value) {
        return value.normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/[đĐ]/g, 'd')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    function bindSlug(form) {
        const title = form.elements.title;
        const slug = form.elements.slug;
        slug.dataset.edited = 'false';
        title.addEventListener('input', () => {
            if (slug.dataset.edited !== 'true') slug.value = slugify(title.value);
        });
        slug.addEventListener('input', () => {
            slug.dataset.edited = 'true';
            slug.value = slugify(slug.value);
        });
    }

    function populateCategories(select, categories) {
        select.innerHTML = categories.map(category =>
            `<option value="${category.id}">${escapeHtml(category.name)}</option>`
        ).join('');
    }

    function renderContentList(items, type) {
        if (!items.length) return '<div class="chef-empty"><span>✦</span><h3>Chưa có nội dung</h3><p>Bắt đầu tạo nội dung đầu tiên của bạn nhé.</p></div>';
        return items.map(item => {
            const isCourse = type === 'course';
            const archived = item.status === 'archived';
            const statusClass = item.status === 'published'
                ? 'published'
                : item.status === 'archived' ? 'archived' : 'draft';
            const lessons = item.lessons || [];
            return `<article class="chef-item${isCourse ? ' chef-course-item' : ''}">
                <div class="chef-item-icon">${isCourse ? '▶' : '▤'}</div>
                <div class="chef-item-main">
                    <div class="chef-item-title-row"><h3>${escapeHtml(item.title)}</h3><span class="chef-badge ${statusClass}">${escapeHtml(statusLabels[item.status] || item.status)}</span>${isCourse ? `<button class="chef-course-toggle" type="button" data-toggle-course aria-expanded="false" aria-controls="chef-lessons-${escapeHtml(item.id)}" aria-label="Mở danh sách bài học"></button>` : ''}</div>
                    <p>${escapeHtml(item.category || '')} · ${isCourse ? `${lessons.filter(lesson => !lesson.archived).length} bài học` : `Cập nhật ${new Date(item.updatedAt).toLocaleDateString('vi-VN')}`}</p>
                </div>
                <div class="chef-item-actions${isCourse ? ' chef-course-actions' : ''}">
                    <button class="btn btn-outline btn-small" type="button" ${isCourse ? `data-edit-course="${escapeHtml(item.id)}"` : `data-edit-recipe="${escapeHtml(item.id)}"`}>Sửa</button>
                    <button class="btn btn-outline btn-small" type="button" ${archived
                        ? (isCourse ? `data-restore-course="${escapeHtml(item.id)}"` : `data-restore-recipe="${escapeHtml(item.id)}"`)
                        : (isCourse ? `data-archive-course="${escapeHtml(item.id)}"` : `data-archive-recipe="${escapeHtml(item.id)}"`)}>
                        ${archived ? 'Khôi phục' : 'Lưu trữ'}
                    </button>
                    ${isCourse ? `<button class="btn btn-outline btn-small" type="button" data-add-lesson-for="${escapeHtml(item.id)}" data-lesson-count="${lessons.length}" data-course-title="${escapeHtml(item.title)}">+ Thêm bài học</button>` : ''}
                </div>
                ${isCourse ? `<div class="chef-lessons" id="chef-lessons-${escapeHtml(item.id)}" hidden><h4>Bài học trong khóa</h4>${lessons.length ? lessons.map(lesson => `<div class="chef-lesson-row">
                    <span>${Number(lesson.position)}. ${escapeHtml(lesson.title)}${lesson.archived ? ' · Đã lưu trữ' : ''}</span>
                    <div class="chef-item-actions">
                        <button class="btn btn-outline btn-small" type="button" data-edit-lesson="${escapeHtml(lesson.id)}" data-course-id="${escapeHtml(item.id)}">Sửa</button>
                        ${lesson.archived ? `<button class="btn btn-outline btn-small" type="button" data-restore-lesson="${escapeHtml(lesson.id)}" data-course-id="${escapeHtml(item.id)}">Khôi phục</button>` : ''}
                        <button class="btn btn-outline btn-small" type="button" data-delete-lesson="${escapeHtml(lesson.id)}" data-course-id="${escapeHtml(item.id)}">Xóa</button>
                    </div>
                </div>`).join('') : '<p class="notice">Chưa có bài học.</p>'}</div>` : ''}
            </article>`;
        }).join('');
    }

    function renderRecent(recipes, courses) {
        const recent = [
            ...recipes.map(item => ({ ...item, type: 'Công thức' })),
            ...courses.map(item => ({ ...item, type: 'Khóa học' }))
        ].sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 5);
        const container = document.querySelector('[data-chef-recent-list]');
        container.innerHTML = recent.length
            ? recent.map(item => `<div class="chef-recent-row"><span class="chef-recent-type">${escapeHtml(item.type)}</span><strong>${escapeHtml(item.title)}</strong><span class="chef-badge ${item.status === 'published' ? 'published' : item.status === 'archived' ? 'archived' : 'draft'}">${escapeHtml(statusLabels[item.status] || item.status)}</span></div>`).join('')
            : '<p class="notice">Chưa có nội dung. Tạo khóa học hoặc công thức đầu tiên của bạn.</p>';
    }

    function addIngredientRow() {
        const row = document.createElement('div');
        row.className = 'chef-dynamic-row';
        row.dataset.ingredientRow = '';
        row.innerHTML = `<input name="ingredientName" aria-label="Tên nguyên liệu" placeholder="Tên nguyên liệu" maxlength="180" required>
            <input name="ingredientQuantity" aria-label="Số lượng" type="number" min="0" step="0.001" placeholder="Số lượng">
            <input name="ingredientUnit" aria-label="Đơn vị" placeholder="Đơn vị" maxlength="40">
            <button class="icon-button" type="button" data-remove-row aria-label="Xóa nguyên liệu">×</button>`;
        document.querySelector('[data-ingredient-list]').append(row);
    }

    function addStepRow() {
        const row = document.createElement('div');
        row.className = 'chef-dynamic-row chef-step-row';
        row.dataset.stepRow = '';
        row.innerHTML = `<input name="stepTitle" aria-label="Tên bước" placeholder="Tên bước" maxlength="180" required>
            <input name="stepDuration" aria-label="Thời gian bước (phút)" type="number" min="0" placeholder="Phút">
            <input name="stepImageUrl" aria-label="URL ảnh bước" type="url" placeholder="URL ảnh bước">
            <textarea name="stepInstruction" aria-label="Hướng dẫn bước" placeholder="Hướng dẫn chi tiết" maxlength="10000" required></textarea>
            <button class="icon-button" type="button" data-remove-row aria-label="Xóa bước">×</button>`;
        document.querySelector('[data-step-list]').append(row);
    }

    function addQuizQuestion(question) {
        const row = document.createElement('div');
        row.className = 'chef-step-row';
        row.dataset.quizQuestionRow = '';
        row.innerHTML = `
            <input name="quizPrompt" aria-label="Câu hỏi" placeholder="Nội dung câu hỏi" maxlength="1000" value="${escapeHtml(question?.prompt || '')}" required>
            <input name="quizOptionA" aria-label="Đáp án A" placeholder="Đáp án A" maxlength="500" value="${escapeHtml(question?.optionA || '')}" required>
            <input name="quizOptionB" aria-label="Đáp án B" placeholder="Đáp án B" maxlength="500" value="${escapeHtml(question?.optionB || '')}" required>
            <input name="quizOptionC" aria-label="Đáp án C" placeholder="Đáp án C (tùy chọn)" maxlength="500" value="${escapeHtml(question?.optionC || '')}">
            <input name="quizOptionD" aria-label="Đáp án D" placeholder="Đáp án D (tùy chọn)" maxlength="500" value="${escapeHtml(question?.optionD || '')}">
            <select name="quizCorrectOption" aria-label="Đáp án đúng">
                <option value="A">Đáp án đúng: A</option>
                <option value="B">Đáp án đúng: B</option>
                <option value="C">Đáp án đúng: C</option>
                <option value="D">Đáp án đúng: D</option>
            </select>
            <button class="icon-button" type="button" data-remove-row aria-label="Xóa câu hỏi">×</button>`;
        row.querySelector('[name="quizCorrectOption"]').value = question?.correctOption || 'A';
        document.querySelector('[data-quiz-question-list]').append(row);
    }

    function formNumber(value) {
        return value === '' ? null : Number(value);
    }

    function isYoutubeVideoUrl(value) {
        try {
            const url = new URL(value);
            const host = url.hostname.toLowerCase();
            if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be',
                'youtube-nocookie.com', 'www.youtube-nocookie.com'].includes(host)) return false;
            const segments = url.pathname.split('/').filter(Boolean);
            const videoId = host === 'youtu.be'
                ? segments[0]
                : url.pathname === '/watch'
                    ? url.searchParams.get('v')
                    : ['embed', 'shorts', 'live'].includes(segments[0]) ? segments[1] : '';
            return /^[A-Za-z0-9_-]{11}$/.test(videoId || '');
        } catch {
            return false;
        }
    }

    async function initialize() {
        const main = document.querySelector('.chef-dashboard');
        if (!main) return;
        const user = JSON.parse(localStorage.getItem('mealiciousCurrentUser') || 'null');
        if (!token() || user?.role !== 'CHEF') {
            main.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>Kênh này dành cho đầu bếp</h2><p>Đăng nhập bằng tài khoản có vai trò đầu bếp để quản lý nội dung.</p><a class="btn" href="login.html?return=chef-dashboard.html">Đăng nhập tài khoản đầu bếp</a></div></div></section>`;
            return;
        }

        const courseForm = document.querySelector('[data-course-form]');
        const recipeForm = document.querySelector('[data-recipe-form]');
        const courseDialog = document.querySelector('[data-course-dialog]');
        const recipeDialog = document.querySelector('[data-recipe-dialog]');
        const lessonDialog = document.querySelector('[data-lesson-dialog]');
        const lessonForm = document.querySelector('[data-lesson-form]');
        bindSlug(courseForm);
        bindSlug(recipeForm);
        addIngredientRow();
        addStepRow();

        function setActiveTab(tab) {
            document.querySelectorAll('[data-chef-tab]').forEach(item =>
                item.classList.toggle('active', item.dataset.chefTab === tab));
            document.querySelectorAll('[data-chef-panel]').forEach(panel =>
                panel.classList.toggle('hidden', panel.dataset.chefPanel !== tab));
        }

        function setCourseLessonsExpanded(courseItem, expanded) {
            const toggle = courseItem.querySelector('[data-toggle-course]');
            const lessons = courseItem.querySelector('.chef-lessons');
            if (!toggle || !lessons) return;
            if (expanded) {
                document.querySelectorAll('[data-toggle-course][aria-expanded="true"]').forEach(openToggle => {
                    if (openToggle !== toggle) setCourseLessonsExpanded(openToggle.closest('.chef-item'), false);
                });
            }
            lessons.hidden = !expanded;
            toggle.setAttribute('aria-expanded', String(expanded));
            toggle.setAttribute('aria-label', expanded ? 'Thu gọn bài học' : 'Mở danh sách bài học');
        }

        function prepareForm(form, { id = '', submit, heading }) {
            form.reset();
            clearFormError(form);
            form.dataset.itemId = id;
            if (form.elements.slug) form.elements.slug.dataset.edited = 'false';
            if (form === recipeForm) {
                document.querySelector('[data-ingredient-list]').replaceChildren();
                document.querySelector('[data-step-list]').replaceChildren();
                addIngredientRow();
                addStepRow();
            }
            form.querySelector('.chef-form-heading h3').textContent = heading;
            form.querySelector('button[type="submit"]').textContent = submit;
            form.closest('dialog').showModal();
        }

        function fillRecipeForm(recipe) {
            prepareForm(recipeForm, {
                id: recipe.id,
                heading: 'Chỉnh sửa công thức',
                submit: 'Lưu thay đổi'
            });
            for (const [name, value] of Object.entries({
                title: recipe.title,
                slug: recipe.slug,
                categoryId: recipe.categoryId,
                difficulty: recipe.difficulty,
                prepTimeMinutes: recipe.prepTimeMinutes,
                cookTimeMinutes: recipe.cookTimeMinutes,
                servings: recipe.servings,
                caloriesKcal: recipe.caloriesKcal ?? '',
                priceAmount: recipe.priceAmount,
                summary: recipe.summary || '',
                chefTip: recipe.chefTip || '',
                imageUrl: recipe.imageUrl || ''
            })) recipeForm.elements[name].value = value;
            recipeForm.elements.slug.dataset.edited = 'true';
            const ingredientList = document.querySelector('[data-ingredient-list]');
            ingredientList.replaceChildren();
            (recipe.ingredients.length ? recipe.ingredients : [{}]).forEach(ingredient => {
                addIngredientRow();
                const row = ingredientList.lastElementChild;
                row.querySelector('[name="ingredientName"]').value = ingredient.name || '';
                row.querySelector('[name="ingredientQuantity"]').value = ingredient.quantity ?? '';
                row.querySelector('[name="ingredientUnit"]').value = ingredient.unit || '';
            });
            const stepList = document.querySelector('[data-step-list]');
            stepList.replaceChildren();
            (recipe.steps.length ? recipe.steps : [{}]).forEach(step => {
                addStepRow();
                const row = stepList.lastElementChild;
                row.querySelector('[name="stepTitle"]').value = step.title || '';
                row.querySelector('[name="stepInstruction"]').value = step.instruction || '';
                row.querySelector('[name="stepImageUrl"]').value = step.imageUrl || '';
                row.querySelector('[name="stepDuration"]').value = step.durationMinutes ?? '';
            });
        }

        function fillCourseForm(course) {
            prepareForm(courseForm, {
                id: course.id,
                heading: 'Chỉnh sửa khóa học',
                submit: 'Lưu thay đổi'
            });
            for (const [name, value] of Object.entries({
                title: course.title,
                slug: course.slug,
                categoryId: course.categoryId,
                level: course.level,
                priceAmount: course.priceAmount,
                durationMinutes: course.durationMinutes,
                summary: course.summary || '',
                description: course.description || '',
                imageUrl: course.imageUrl || ''
            })) courseForm.elements[name].value = value;
            courseForm.elements.slug.dataset.edited = 'true';
        }

        function prepareLessonForm({ courseId, courseTitle, lesson }) {
            lessonForm.reset();
            clearFormError(lessonForm);
            document.querySelector('[data-quiz-question-list]').replaceChildren();
            lessonForm.dataset.courseId = courseId;
            lessonForm.dataset.lessonId = lesson ? lesson.id : '';
            lessonForm.elements.title.value = lesson?.title || '';
            lessonForm.elements.description.value = lesson?.description || '';
            lessonForm.elements.videoUrl.value = lesson?.videoUrl || '';
            lessonForm.elements.durationSeconds.value = lesson?.durationSeconds ?? 0;
            const course = courses.find(item => String(item.id) === String(courseId));
            lessonForm.elements.position.value = lesson?.position ||
                (course?.lessons || []).length + 1;
            lessonForm.elements.isPreview.checked = Boolean(lesson?.isPreview);
            (lesson?.quiz || []).forEach(question => addQuizQuestion(question));
            lessonDialog.querySelector('#lesson-dialog-title').textContent =
                `${lesson ? 'Sửa bài học' : 'Thêm bài học'} · ${courseTitle}`;
            lessonForm.querySelector('button[type="submit"]').textContent =
                lesson ? 'Lưu thay đổi' : 'Thêm bài học';
            lessonDialog.showModal();
        }

        let dashboard;
        try {
            [dashboard] = await Promise.all([
                request('/api/chef/dashboard').then(async data => {
                    const categories = await fetch(`${API_BASE_URL}/api/categories`).then(async response => {
                        if (!response.ok) throw new Error(`Không tải được danh mục (${response.status}).`);
                        return response.json();
                    });
                    populateCategories(document.querySelector('[data-course-categories]'), categories.courses);
                    populateCategories(document.querySelector('[data-recipe-categories]'), categories.recipes);
                    return data;
                })
            ]);
        } catch (error) {
            main.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>Không tải được kênh đầu bếp</h2><p>${escapeHtml(error.message)}</p><a class="btn btn-outline" href="index.html">Về trang chủ</a></div></section>`;
            return;
        }

        const chef = dashboard.chef;
        const recipes = dashboard.recipes || [];
        const courses = dashboard.courses || [];
        document.querySelector('[data-chef-name]').textContent = chef.name || user.name;
        document.querySelector('[data-chef-title]').textContent = chef.title || 'Quản lý nội dung và chia sẻ kinh nghiệm nấu ăn của bạn.';
        document.querySelector('[data-stat-recipes]').textContent = recipes.length;
        document.querySelector('[data-stat-courses]').textContent = courses.length;
        document.querySelector('[data-stat-published]').textContent =
            [...recipes, ...courses].filter(item => item.status === 'published').length;
        document.querySelector('[data-chef-recipe-list]').innerHTML = renderContentList(recipes, 'recipe');
        document.querySelector('[data-chef-course-list]').innerHTML = renderContentList(courses, 'course');
        renderRecent(recipes, courses);

        document.querySelectorAll('[data-chef-tab], [data-chef-open-tab]').forEach(button => {
            button.addEventListener('click', () => {
                const tab = button.dataset.chefTab || button.dataset.chefOpenTab;
                setActiveTab(tab);
                if (button.hasAttribute('data-chef-open-tab')) {
                    if (tab === 'courses') prepareForm(courseForm, {
                        heading: 'Khóa học mới',
                        submit: 'Lưu bản nháp khóa học'
                    });
                    if (tab === 'recipes') prepareForm(recipeForm, {
                        heading: 'Công thức mới',
                        submit: 'Lưu bản nháp công thức'
                    });
                }
            });
        });

        document.querySelector('[data-open-course-form]').addEventListener('click', () => {
            prepareForm(courseForm, { heading: 'Khóa học mới', submit: 'Lưu bản nháp khóa học' });
        });
        document.querySelector('[data-open-recipe-form]').addEventListener('click', () => {
            prepareForm(recipeForm, { heading: 'Công thức mới', submit: 'Lưu bản nháp công thức' });
        });
        document.querySelector('[data-close-course-form]').addEventListener('click', () => {
            courseDialog.close();
        });
        document.querySelector('[data-close-recipe-form]').addEventListener('click', () => {
            recipeDialog.close();
        });
        [[courseDialog, courseForm], [recipeDialog, recipeForm]].forEach(([dialog, form]) => {
            dialog.addEventListener('click', event => {
                if (event.target === dialog) dialog.close();
            });
            dialog.addEventListener('close', () => delete form.dataset.itemId);
        });
        document.querySelector('[data-add-ingredient]').addEventListener('click', addIngredientRow);
        document.querySelector('[data-add-step]').addEventListener('click', addStepRow);
        document.querySelector('[data-add-quiz-question]').addEventListener('click', () => addQuizQuestion());

        main.addEventListener('click', async event => {
            const remove = event.target.closest('[data-remove-row]');
            if (remove) {
                const rows = remove.closest('[data-ingredient-row], [data-step-row]').parentElement.children;
                if (rows.length > 1) remove.closest('[data-ingredient-row], [data-step-row]').remove();
                return;
            }
            const toggleCourse = event.target.closest('[data-toggle-course]');
            if (toggleCourse) {
                const isExpanded = toggleCourse.getAttribute('aria-expanded') === 'true';
                setCourseLessonsExpanded(toggleCourse.closest('.chef-item'), !isExpanded);
                return;
            }
            const addLesson = event.target.closest('[data-add-lesson-for]');
            if (addLesson) {
                setCourseLessonsExpanded(addLesson.closest('.chef-item'), true);
                prepareLessonForm({
                    courseId: addLesson.dataset.addLessonFor,
                    courseTitle: addLesson.dataset.courseTitle
                });
                return;
            }
            const editRecipe = event.target.closest('[data-edit-recipe]');
            const editCourse = event.target.closest('[data-edit-course]');
            const editLesson = event.target.closest('[data-edit-lesson]');
            try {
                if (editRecipe) {
                    setActiveTab('recipes');
                    fillRecipeForm(await request(`/api/chef/recipes/${editRecipe.dataset.editRecipe}`));
                } else if (editCourse) {
                    setActiveTab('courses');
                    setCourseLessonsExpanded(editCourse.closest('.chef-item'), true);
                    fillCourseForm(await request(`/api/chef/courses/${editCourse.dataset.editCourse}`));
                } else if (editLesson) {
                    const course = courses.find(item => String(item.id) === editLesson.dataset.courseId);
                    const lesson = course?.lessons?.find(item =>
                        String(item.id) === editLesson.dataset.editLesson);
                    if (!lesson) throw new Error('Không tìm thấy dữ liệu bài học.');
                    prepareLessonForm({
                        courseId: editLesson.dataset.courseId,
                        courseTitle: course.title,
                        lesson
                    });
                } else {
                    const archiveRecipe = event.target.closest('[data-archive-recipe]');
                    const restoreRecipe = event.target.closest('[data-restore-recipe]');
                    const archiveCourse = event.target.closest('[data-archive-course]');
                    const restoreCourse = event.target.closest('[data-restore-course]');
                    const deleteLesson = event.target.closest('[data-delete-lesson]');
                    const restoreLesson = event.target.closest('[data-restore-lesson]');
                    if (deleteLesson) {
                        if (!window.confirm('Xóa vĩnh viễn bài học này? Toàn bộ quiz, lượt làm quiz và tiến độ học viên của bài sẽ bị xóa, không thể khôi phục.')) return;
                    }
                    if (archiveRecipe || archiveCourse) {
                        if (!window.confirm('Lưu trữ nội dung này? Nội dung sẽ ẩn khỏi học viên và có thể khôi phục sau.')) return;
                    }
                    if (archiveRecipe) {
                        await request(`/api/chef/recipes/${archiveRecipe.dataset.archiveRecipe}`, { method: 'DELETE' });
                    } else if (restoreRecipe) {
                        await request(`/api/chef/recipes/${restoreRecipe.dataset.restoreRecipe}/restore`, { method: 'POST' });
                    } else if (archiveCourse) {
                        await request(`/api/chef/courses/${archiveCourse.dataset.archiveCourse}`, { method: 'DELETE' });
                    } else if (restoreCourse) {
                        await request(`/api/chef/courses/${restoreCourse.dataset.restoreCourse}/restore`, { method: 'POST' });
                    } else if (deleteLesson) {
                        await request(`/api/chef/courses/${deleteLesson.dataset.courseId}/lessons/${deleteLesson.dataset.deleteLesson}`, { method: 'DELETE' });
                    } else if (restoreLesson) {
                        await request(`/api/chef/courses/${restoreLesson.dataset.courseId}/lessons/${restoreLesson.dataset.restoreLesson}/restore`, { method: 'POST' });
                    } else {
                        return;
                    }
                    notify(deleteLesson
                        ? 'Đã xóa bài học và dữ liệu liên quan.'
                        : archiveRecipe || archiveCourse ? 'Đã lưu trữ nội dung.' : 'Đã khôi phục nội dung.');
                    location.reload();
                }
            } catch (error) {
                notify(error.message);
            }
        });
        lessonDialog.querySelectorAll('[data-close-lesson]').forEach(button =>
            button.addEventListener('click', () => lessonDialog.close()));

        courseForm.addEventListener('submit', async event => {
            event.preventDefault();
            clearFormError(courseForm);
            const button = courseForm.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                const form = new FormData(courseForm);
                const courseId = courseForm.dataset.itemId;
                await request(courseId ? `/api/chef/courses/${courseId}` : '/api/chef/courses', {
                    method: courseId ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        categoryId: Number(form.get('categoryId')),
                        title: form.get('title').trim(),
                        slug: form.get('slug').trim(),
                        summary: form.get('summary').trim(),
                        description: form.get('description').trim(),
                        imageUrl: form.get('imageUrl').trim(),
                        level: form.get('level'),
                        priceAmount: Number(form.get('priceAmount')),
                        durationMinutes: Number(form.get('durationMinutes'))
                    })
                });
                notify(courseId
                    ? 'Đã cập nhật khóa học. Nếu đã xuất bản, nội dung trở về bản nháp chờ duyệt.'
                    : 'Đã lưu bản nháp khóa học.');
                location.reload();
            } catch (error) {
                showFormError(courseForm, error.message);
            } finally {
                button.disabled = false;
            }
        });

        recipeForm.addEventListener('submit', async event => {
            event.preventDefault();
            clearFormError(recipeForm);
            const button = recipeForm.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                const form = new FormData(recipeForm);
                const ingredients = [...recipeForm.querySelectorAll('[data-ingredient-row]')].map(row => ({
                    name: row.querySelector('[name="ingredientName"]').value.trim(),
                    quantity: formNumber(row.querySelector('[name="ingredientQuantity"]').value),
                    unit: row.querySelector('[name="ingredientUnit"]').value.trim()
                }));
                const steps = [...recipeForm.querySelectorAll('[data-step-row]')].map(row => ({
                    title: row.querySelector('[name="stepTitle"]').value.trim(),
                    instruction: row.querySelector('[name="stepInstruction"]').value.trim(),
                    imageUrl: row.querySelector('[name="stepImageUrl"]').value.trim(),
                    durationMinutes: formNumber(row.querySelector('[name="stepDuration"]').value)
                }));
                const calories = formNumber(form.get('caloriesKcal'));
                const recipeId = recipeForm.dataset.itemId;
                await request(recipeId ? `/api/chef/recipes/${recipeId}` : '/api/chef/recipes', {
                    method: recipeId ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        categoryId: Number(form.get('categoryId')),
                        title: form.get('title').trim(),
                        slug: form.get('slug').trim(),
                        summary: form.get('summary').trim(),
                        chefTip: form.get('chefTip').trim(),
                        imageUrl: form.get('imageUrl').trim(),
                        difficulty: form.get('difficulty'),
                        prepTimeMinutes: Number(form.get('prepTimeMinutes')),
                        cookTimeMinutes: Number(form.get('cookTimeMinutes')),
                        servings: Number(form.get('servings')),
                        caloriesKcal: calories,
                        priceAmount: Number(form.get('priceAmount')),
                        ingredients,
                        steps
                    })
                });
                notify(recipeId
                    ? 'Đã cập nhật công thức. Nếu đã xuất bản, nội dung trở về bản nháp chờ duyệt.'
                    : 'Đã lưu bản nháp công thức.');
                location.reload();
            } catch (error) {
                showFormError(recipeForm, error.message);
            } finally {
                button.disabled = false;
            }
        });

        lessonForm.addEventListener('submit', async event => {
            event.preventDefault();
            clearFormError(lessonForm);
            const button = lessonForm.querySelector('button[type="submit"]');
            button.disabled = true;
            try {
                const form = new FormData(lessonForm);
                const lessonId = lessonForm.dataset.lessonId;
                const lessonPath = `/api/chef/courses/${lessonForm.dataset.courseId}/lessons`;
                const videoUrl = form.get('videoUrl').trim();
                if (videoUrl && !isYoutubeVideoUrl(videoUrl)) {
                    throw new Error('Vui lòng nhập đường dẫn video YouTube hợp lệ.');
                }
                const quiz = [...lessonForm.querySelectorAll('[data-quiz-question-row]')].map(row => ({
                    prompt: row.querySelector('[name="quizPrompt"]').value.trim(),
                    optionA: row.querySelector('[name="quizOptionA"]').value.trim(),
                    optionB: row.querySelector('[name="quizOptionB"]').value.trim(),
                    optionC: row.querySelector('[name="quizOptionC"]').value.trim(),
                    optionD: row.querySelector('[name="quizOptionD"]').value.trim(),
                    correctOption: row.querySelector('[name="quizCorrectOption"]').value
                }));
                await request(lessonId ? `${lessonPath}/${lessonId}` : lessonPath, {
                    method: lessonId ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        title: form.get('title').trim(),
                        description: form.get('description').trim(),
                        videoUrl,
                        durationSeconds: Number(form.get('durationSeconds')),
                        position: Number(form.get('position')),
                        isPreview: form.get('isPreview') === 'on',
                        quiz
                    })
                });
                lessonDialog.close();
                notify('Đã thêm bài học.');
                location.reload();
            } catch (error) {
                showFormError(lessonForm, error.message);
            } finally {
                button.disabled = false;
            }
        });
    }

    document.addEventListener('DOMContentLoaded', initialize);
})();
