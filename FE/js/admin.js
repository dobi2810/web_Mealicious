(() => {
    const API_BASE_URL = 'http://localhost:8080';
    const token = () => localStorage.getItem('mealiciousAuthToken');
    const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
    const statusLabels = { draft: 'Bản nháp · chờ duyệt', published: 'Đã xuất bản', archived: 'Đã lưu trữ' };
    const roleLabels = { STUDENT: 'Học viên', CHEF: 'Đầu bếp', ADMIN: 'Quản trị viên' };
    const accountStatusLabels = { active: 'Đang hoạt động', suspended: 'Đã khóa' };
    const data = { users: [], chefs: [], recipes: [], courses: [] };
    const loaded = new Set();

    async function request(path, options = {}) {
        const authToken = token();
        if (!authToken) {
            location.href = `login.html?return=${encodeURIComponent('admin.html')}`;
            throw new Error('Vui lòng đăng nhập bằng tài khoản quản trị.');
        }
        const response = await fetch(`${API_BASE_URL}${path}`, {
            ...options,
            headers: {
                Authorization: `Bearer ${authToken}`,
                ...(options.body ? { 'Content-Type': 'application/json' } : {}),
                ...options.headers
            }
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('mealiciousCurrentUser');
                localStorage.removeItem('mealiciousAuthToken');
                location.href = `login.html?return=${encodeURIComponent('admin.html')}`;
            }
            if (response.status === 403) {
                throw new Error('Tài khoản hiện tại không có quyền quản trị.');
            }
            throw new Error(result.message || `Yêu cầu thất bại (${response.status}).`);
        }
        return result;
    }

    function showAlert(message, isError = true) {
        const alert = document.querySelector('[data-admin-alert]');
        alert.textContent = message;
        alert.classList.remove('hidden');
        alert.classList.toggle('admin-alert-error', isError);
        alert.classList.toggle('admin-alert-success', !isError);
    }

    function clearAlert() {
        const alert = document.querySelector('[data-admin-alert]');
        alert.textContent = '';
        alert.classList.add('hidden');
    }

    function notify(message) {
        const toast = document.querySelector('.toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('show');
        window.setTimeout(() => toast.classList.remove('show'), 2600);
    }

    function renderUsers(users) {
        const chefs = data.chefs;
        const rows = users.map(user => {
            const availableChefs = chefs.filter(chef => chef.userId == null || String(chef.userId) === String(user.id));
            const chefOptions = availableChefs.map(chef =>
                `<option value="${escapeHtml(chef.id)}"${String(chef.id) === String(user.chefId) ? ' selected' : ''}>${escapeHtml(chef.name)}</option>`
            ).join('');
            return `<tr>
                <td><strong>${escapeHtml(user.name)}</strong><small>#${escapeHtml(user.id)}</small></td>
                <td>${escapeHtml(user.email)}</td>
                <td><form class="admin-inline-form" data-role-form data-user-id="${escapeHtml(user.id)}">
                    <select name="role" aria-label="Vai trò của ${escapeHtml(user.name)}">
                        ${Object.entries(roleLabels).map(([role, label]) => `<option value="${role}"${user.role === role ? ' selected' : ''}>${label}</option>`).join('')}
                    </select>
                    <select name="chefId" aria-label="Liên kết hồ sơ đầu bếp" ${user.role === 'CHEF' ? '' : 'disabled'}>
                        <option value="">Chọn hồ sơ đầu bếp</option>${chefOptions}
                    </select>
                    <button class="admin-small-button" type="submit">Lưu vai trò</button>
                </form></td>
                <td><form class="admin-inline-form admin-status-form" data-account-status-form data-user-id="${escapeHtml(user.id)}">
                    <select name="status" aria-label="Trạng thái tài khoản">
                        ${Object.entries(accountStatusLabels).map(([status, label]) => `<option value="${status}"${user.status === status ? ' selected' : ''}>${label}</option>`).join('')}
                    </select>
                    <button class="admin-small-button" type="submit">Cập nhật</button>
                </form></td>
                <td>${user.chefName ? escapeHtml(user.chefName) : '—'}</td>
            </tr>`;
        }).join('');
        return `<table class="admin-table"><thead><tr><th>Tài khoản</th><th>Email</th><th>Vai trò</th><th>Trạng thái</th><th>Hồ sơ đầu bếp</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="admin-empty">Không có tài khoản phù hợp.</td></tr>'}</tbody></table>`;
    }

    function renderContent(items, type) {
        const rows = items.map(item => `<tr>
            <td><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.slug)}</small></td>
            <td>${escapeHtml(item.category)}</td>
            <td>${escapeHtml(item.chef || 'Chưa gán đầu bếp')}</td>
            <td><span class="admin-state admin-state-${escapeHtml(item.status)}">${escapeHtml(statusLabels[item.status] || item.status)}</span></td>
            <td><form class="admin-inline-form admin-content-form" data-content-form data-type="${type}" data-content-id="${escapeHtml(item.id)}">
                <select name="status" aria-label="Trạng thái nội dung">
                    ${Object.entries(statusLabels).map(([status, label]) => `<option value="${status}"${item.status === status ? ' selected' : ''}>${label}</option>`).join('')}
                </select>
                <button class="admin-small-button" type="submit">Lưu trạng thái</button>
            </form></td>
        </tr>`).join('');
        const noun = type === 'recipes' ? 'công thức' : 'khóa học';
        return `<table class="admin-table"><thead><tr><th>Nội dung</th><th>Danh mục</th><th>Đầu bếp</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>${rows || `<tr><td colspan="5" class="admin-empty">Không tìm thấy ${noun}.</td></tr>`}</tbody></table>`;
    }

    function renderList(type) {
        const container = document.querySelector(`[data-admin-list="${type}"]`);
        const search = document.querySelector(`[data-admin-search="${type}"]`)?.value.trim().toLocaleLowerCase('vi');
        const items = data[type].filter(item => {
            const searchable = type === 'users'
                ? `${item.name} ${item.email} ${item.role} ${item.status} ${item.chefName || ''}`
                : `${item.title} ${item.category} ${item.chef || ''} ${item.status}`;
            return !search || searchable.toLocaleLowerCase('vi').includes(search);
        });
        container.innerHTML = type === 'users'
            ? renderUsers(items)
            : renderContent(items, type);
    }

    async function loadTab(tab, force = false) {
        const paths = {
            users: ['/api/admin/chefs', '/api/admin/users'],
            recipes: ['/api/admin/recipes'],
            courses: ['/api/admin/courses']
        };
        if (!paths[tab]) return;
        if (loaded.has(tab) && !force) {
            if (tab === 'users') renderList('users');
            else renderList(tab);
            return true;
        }
        const container = document.querySelector(`[data-admin-list="${tab}"]`);
        if (container) container.innerHTML = '<p class="notice">Đang tải dữ liệu...</p>';
        try {
            if (tab === 'users') {
                const [chefs, users] = await Promise.all(paths.users.map(path => request(path)));
                data.chefs = chefs;
                data.users = users;
            } else {
                data[tab] = await request(paths[tab][0]);
            }
            loaded.add(tab);
            renderList(tab);
            return true;
        } catch (error) {
            if (container) container.innerHTML = `<p class="notice">${escapeHtml(error.message)}</p>`;
            if (error.message !== 'Vui lòng đăng nhập bằng tài khoản quản trị.') showAlert(error.message);
            return false;
        }
    }

    async function refreshAll() {
        clearAlert();
        loaded.clear();
        const activeTab = document.querySelector('[data-admin-panel]:not(.hidden)')?.dataset.adminPanel;
        if (activeTab && !await loadTab(activeTab, true)) return;
        showAlert('Dữ liệu đã được cập nhật.', false);
    }

    function selectTab(tab) {
        document.querySelectorAll('[data-admin-tab]').forEach(button =>
            button.classList.toggle('active', button.dataset.adminTab === tab));
        document.querySelectorAll('[data-admin-panel]').forEach(panel =>
            panel.classList.toggle('hidden', panel.dataset.adminPanel !== tab));
        loadTab(tab);
    }

    document.addEventListener('click', event => {
        const tabButton = event.target.closest('[data-admin-tab]');
        if (tabButton) selectTab(tabButton.dataset.adminTab);
        if (event.target.closest('[data-admin-refresh]')) refreshAll();
    });

    document.addEventListener('change', event => {
        if (event.target.matches('[data-role-form] select[name="role"]')) {
            const chefSelect = event.target.form.elements.chefId;
            chefSelect.disabled = event.target.value !== 'CHEF';
            if (chefSelect.disabled) chefSelect.value = '';
        }
    });

    document.addEventListener('input', event => {
        const search = event.target.closest('[data-admin-search]');
        if (search && loaded.has(search.dataset.adminSearch)) renderList(search.dataset.adminSearch);
    });

    document.addEventListener('submit', async event => {
        const form = event.target;
        if (!form.matches('[data-role-form], [data-account-status-form], [data-content-form]')) return;
        event.preventDefault();
        const submitButton = form.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        clearAlert();
        try {
            if (form.matches('[data-role-form]')) {
                const role = form.elements.role.value;
                const chefId = role === 'CHEF' ? form.elements.chefId.value : '';
                if (role === 'CHEF' && !chefId) throw new Error('Hãy chọn hồ sơ đầu bếp để liên kết.');
                await request(`/api/admin/users/${encodeURIComponent(form.dataset.userId)}/role`, {
                    method: 'PATCH',
                    body: JSON.stringify({ role, chefId: chefId ? Number(chefId) : null })
                });
                notify('Đã cập nhật vai trò tài khoản.');
                loaded.delete('users');
                await loadTab('users', true);
            } else if (form.matches('[data-account-status-form]')) {
                const status = form.elements.status.value;
                if (status === 'suspended' && !window.confirm('Khóa tài khoản này? Người dùng sẽ không thể tiếp tục sử dụng tài khoản.')) {
                    await loadTab('users', true);
                    return;
                }
                await request(`/api/admin/users/${encodeURIComponent(form.dataset.userId)}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status })
                });
                notify('Đã cập nhật trạng thái tài khoản.');
                loaded.delete('users');
                await loadTab('users', true);
            } else {
                const type = form.dataset.type;
                const status = form.elements.status.value;
                if (status === 'published' && !window.confirm('Xuất bản nội dung này để người dùng có thể xem?')) {
                    await loadTab(type, true);
                    return;
                }
                await request(`/api/admin/${type}/${encodeURIComponent(form.dataset.contentId)}/status`, {
                    method: 'PATCH',
                    body: JSON.stringify({ status })
                });
                notify('Đã cập nhật trạng thái nội dung.');
                loaded.delete(type);
                await loadTab(type, true);
            }
        } catch (error) {
            showAlert(error.message);
        } finally {
            submitButton.disabled = false;
        }
    });

    document.addEventListener('DOMContentLoaded', async () => {
        if (!token()) {
            location.href = `login.html?return=${encodeURIComponent('admin.html')}`;
            return;
        }
        await loadTab('users');
    });
})();
