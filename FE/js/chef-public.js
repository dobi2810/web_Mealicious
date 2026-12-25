(() => {
    const API_BASE_URL = 'http://localhost:8080';
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const token = () => localStorage.getItem('mealiciousAuthToken');

    async function request(path, options = {}) {
        const headers = { ...options.headers };
        if (token()) headers.Authorization = `Bearer ${token()}`;
        if (options.body) headers['Content-Type'] = 'application/json';
        const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
        return result;
    }

    function renderItems(container, items, type) {
        container.innerHTML = items.length
            ? items.map(item => `<article class="card">
                <div class="card-image"><img loading="lazy" src="${escapeHtml(item.img || '')}" alt="${escapeHtml(item.title)}"></div>
                <div class="card-body"><span class="eyebrow">${escapeHtml(item.category || '')}</span>
                    <h3><a href="${type}-detail.html?id=${encodeURIComponent(item.id)}">${escapeHtml(item.title)}</a></h3>
                </div>
            </article>`).join('')
            : '<p class="notice">Chưa có nội dung được xuất bản.</p>';
    }

    function notify(message) {
        const toast = document.querySelector('.toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        window.setTimeout(() => toast.classList.remove('show'), 2600);
    }

    async function initialize() {
        const chefId = new URLSearchParams(location.search).get('id');
        const pageError = document.querySelector('[data-chef-error]');
        if (!chefId) {
            document.querySelector('[data-chef-name]').textContent = 'Chưa chọn đầu bếp';
            document.querySelector('[data-chef-breadcrumb-title]').textContent = 'Chưa chọn đầu bếp';
            document.querySelector('[data-chef-bio]').textContent = 'Hãy chọn một hồ sơ từ danh sách đầu bếp.';
            return;
        }

        try {
            const chef = await request(`/api/chefs/${encodeURIComponent(chefId)}`);
            document.title = `${chef.name} | Mealicious`;
            document.querySelector('[data-chef-breadcrumb-title]').textContent = chef.name || 'Đầu bếp';
            document.querySelector('[data-chef-name]').textContent = chef.name || 'Đầu bếp';
            document.querySelector('[data-chef-role]').textContent = chef.isFeatured ? 'Đầu bếp nổi bật' : 'Đầu bếp';
            document.querySelector('[data-chef-title]').textContent = chef.role || '';
            document.querySelector('[data-chef-bio]').textContent = chef.bio || 'Đầu bếp chưa cập nhật phần giới thiệu.';
            document.querySelector('[data-chef-course-count]').textContent = chef.courses.length;
            document.querySelector('[data-chef-recipe-count]').textContent = chef.recipes.length;
            document.querySelector('[data-chef-experience]').textContent =
                chef.yearsExperience == null ? 'Chưa cập nhật' : chef.yearsExperience;

            const avatar = document.querySelector('[data-chef-avatar]');
            avatar.src = chef.img || '';
            avatar.alt = `Ảnh đại diện ${chef.name}`;
            avatar.classList.toggle('hidden', !chef.img);
            renderItems(document.querySelector('[data-chef-courses]'), chef.courses, 'course');
            renderItems(document.querySelector('[data-chef-recipes]'), chef.recipes, 'recipe');

            const followButton = document.querySelector('[data-chef-follow]');
            followButton.classList.remove('hidden');
            followButton.dataset.chefId = chef.id;
            let followed = false;
            if (token()) {
                try {
                    const followedChefs = await request('/api/users/me/chefs');
                    followed = followedChefs.some(item => Number(item.id) === Number(chef.id));
                } catch (error) {
                    console.error(error);
                    followButton.classList.add('hidden');
                    notify(error.message);
                    return;
                }
            }
            const updateFollowButton = () => {
                followButton.textContent = followed ? 'Đang theo dõi' : '+ Theo dõi';
                followButton.setAttribute('aria-pressed', String(followed));
            };
            updateFollowButton();
            followButton.addEventListener('click', async () => {
                if (!token()) {
                    location.href = `login.html?return=${encodeURIComponent(`chef.html?id=${chef.id}`)}`;
                    return;
                }
                followButton.disabled = true;
                try {
                    await request(`/api/chefs/${chef.id}/follow`, { method: followed ? 'DELETE' : 'POST' });
                    followed = !followed;
                    updateFollowButton();
                } catch (error) {
                    notify(error.message);
                } finally {
                    followButton.disabled = false;
                }
            });
        } catch (error) {
            console.error(error);
            document.querySelector('[data-chef-name]').textContent = 'Không tải được hồ sơ đầu bếp';
            pageError.textContent = error.message;
            pageError.classList.remove('hidden');
        }
    }

    document.addEventListener('DOMContentLoaded', initialize);
})();
