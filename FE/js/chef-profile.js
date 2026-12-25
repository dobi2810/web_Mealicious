(() => {
    const API_BASE_URL = 'http://localhost:8080';
    const token = () => localStorage.getItem('mealiciousAuthToken');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);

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
        if (!response.ok) throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
        return result;
    }

    function renderContent(items, type) {
        if (!items.length) return '<p class="notice">Chưa có nội dung.</p>';
        return items.map(item => `<a class="chef-profile-content-item" href="${type === 'course' ? `course-detail.html?id=${encodeURIComponent(item.id)}` : `recipe-detail.html?id=${encodeURIComponent(item.id)}`}">
            <span>${type === 'course' ? 'Khóa học' : 'Công thức'}</span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.category || '')}</small>
        </a>`).join('');
    }

    function notify(message) {
        const toast = document.querySelector('.toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        window.setTimeout(() => toast.classList.remove('show'), 2600);
    }

    async function initialize() {
        const page = document.querySelector('.chef-profile-page');
        if (!page) return;
        const currentUser = JSON.parse(localStorage.getItem('mealiciousCurrentUser') || 'null');
        if (!token() || currentUser?.role !== 'CHEF') {
            page.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>Hồ sơ này dành cho đầu bếp</h2><p>Đăng nhập bằng tài khoản đầu bếp để xem và cập nhật hồ sơ của bạn.</p><a class="btn" href="login.html?return=chef-profile.html">Đăng nhập</a></div></section>`;
            return;
        }

        const form = document.querySelector('[data-chef-profile-form]');
        const error = form.querySelector('[data-chef-profile-error]');
        try {
            const dashboard = await request('/api/chef/dashboard');
            const chef = dashboard.chef;
            const user = {
                ...currentUser,
                name: chef.name || currentUser.name,
                avatarUrl: chef.avatarUrl || currentUser.avatarUrl,
                bio: chef.bio || currentUser.bio
            };
            localStorage.setItem('mealiciousCurrentUser', JSON.stringify(user));
            const publishedRecipes = (dashboard.recipes || []).filter(item => item.status === 'published');
            const publishedCourses = (dashboard.courses || []).filter(item => item.status === 'published');
            const firstName = String(chef.name || user.name).split(/\s+/).slice(-2).join(' ');

            document.querySelector('[data-chef-profile-avatar]').src = chef.avatarUrl || user.avatarUrl ||
                'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=300&q=85';
            document.querySelector('[data-chef-profile-avatar]').alt = `Ảnh đại diện ${chef.name}`;
            document.querySelector('[data-chef-profile-name]').textContent = chef.name || user.name;
            document.querySelector('[data-chef-profile-title]').textContent = chef.title || 'Đầu bếp';
            document.querySelector('[data-chef-profile-email]').textContent = user.email || '';
            document.querySelector('[data-chef-profile-first-name]').textContent = firstName;
            document.querySelector('[data-chef-profile-bio]').textContent = chef.bio || 'Đầu bếp chưa cập nhật phần giới thiệu.';
            document.querySelector('[data-chef-profile-years]').textContent =
                chef.yearsExperience == null ? '—' : `${chef.yearsExperience}+`;
            document.querySelector('[data-chef-profile-recipe-count]').textContent = publishedRecipes.length;
            document.querySelector('[data-chef-profile-course-count]').textContent = publishedCourses.length;
            document.querySelector('[data-chef-profile-published]').textContent =
                publishedRecipes.length + publishedCourses.length;
            document.querySelector('[data-chef-profile-courses]').innerHTML = renderContent(publishedCourses, 'course');
            document.querySelector('[data-chef-profile-recipes]').innerHTML = renderContent(publishedRecipes, 'recipe');

            form.elements.name.value = chef.name || user.name || '';
            form.elements.title.value = chef.title || '';
            form.elements.yearsExperience.value = chef.yearsExperience ?? '';
            form.elements.avatarUrl.value = chef.avatarUrl || user.avatarUrl || '';
            form.elements.bio.value = chef.bio || user.bio || '';

            document.querySelector('[data-edit-chef-profile]').addEventListener('click', () => {
                form.classList.remove('hidden');
                form.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
            document.querySelectorAll('[data-cancel-chef-profile]').forEach(button =>
                button.addEventListener('click', () => {
                    error.textContent = '';
                    error.classList.add('hidden');
                    form.classList.add('hidden');
                }));

            form.addEventListener('submit', async event => {
                event.preventDefault();
                error.textContent = '';
                error.classList.add('hidden');
                const submit = form.querySelector('[type="submit"]');
                submit.disabled = true;
                try {
                    const updated = await request('/api/chef/profile', {
                        method: 'PATCH',
                        body: JSON.stringify({
                            name: form.elements.name.value.trim(),
                            title: form.elements.title.value.trim(),
                            yearsExperience: form.elements.yearsExperience.value === ''
                                ? null : Number(form.elements.yearsExperience.value),
                            avatarUrl: form.elements.avatarUrl.value.trim(),
                            bio: form.elements.bio.value.trim()
                        })
                    });
                    form.elements.name.value = updated.name;
                    form.elements.title.value = updated.title;
                    form.elements.yearsExperience.value = updated.yearsExperience ?? '';
                    form.elements.avatarUrl.value = updated.avatarUrl || '';
                    form.elements.bio.value = updated.bio || '';
                    document.querySelector('[data-chef-profile-avatar]').src = updated.avatarUrl ||
                        'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?auto=format&fit=crop&w=300&q=85';
                    document.querySelector('[data-chef-profile-avatar]').alt = `Ảnh đại diện ${updated.name}`;
                    document.querySelector('[data-chef-profile-name]').textContent = updated.name;
                    document.querySelector('[data-chef-profile-title]').textContent = updated.title;
                    document.querySelector('[data-chef-profile-first-name]').textContent =
                        updated.name.split(/\s+/).slice(-2).join(' ');
                    document.querySelector('[data-chef-profile-bio]').textContent =
                        updated.bio || 'Đầu bếp chưa cập nhật phần giới thiệu.';
                    document.querySelector('[data-chef-profile-years]').textContent =
                        updated.yearsExperience == null ? '—' : `${updated.yearsExperience}+`;
                    localStorage.setItem('mealiciousCurrentUser', JSON.stringify({
                        ...user, name: updated.name, avatarUrl: updated.avatarUrl, bio: updated.bio
                    }));
                    form.classList.add('hidden');
                    notify('Đã cập nhật hồ sơ đầu bếp.');
                } catch (requestError) {
                    error.textContent = requestError.message;
                    error.classList.remove('hidden');
                } finally {
                    submit.disabled = false;
                }
            });
        } catch (loadError) {
            page.innerHTML = `<section class="section"><div class="container"><div class="empty-state"><h2>Không tải được hồ sơ đầu bếp</h2><p>${escapeHtml(loadError.message)}</p><a class="btn btn-outline" href="chef-dashboard.html">Về kênh đầu bếp</a></div></section>`;
        }
    }

    document.addEventListener('DOMContentLoaded', initialize);
})();
