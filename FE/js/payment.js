function paymentOrderId(paymentId) {
    return `ORD-${String(paymentId).padStart(8, '0')}`;
}

function paymentAmount(amount, currency) {
    return `${new Intl.NumberFormat('vi-VN').format(Number(amount))} ${currency || 'VND'}`;
}

function showPaymentPageError(selector, message, returnUrl) {
    const loading = document.querySelector('[data-payment-loading], [data-success-loading]');
    const content = document.querySelector('[data-payment-content], [data-success-content]');
    const error = document.querySelector(selector);
    if (loading) loading.classList.add('hidden');
    if (content) content.classList.add('hidden');
    error.replaceChildren();
    const text = document.createElement('p');
    text.textContent = message;
    error.append(text);
    if (returnUrl) {
        const link = document.createElement('a');
        link.className = 'btn btn-outline';
        link.href = returnUrl;
        link.textContent = 'Quay lại khóa học';
        error.append(link);
    }
    error.classList.remove('hidden');
}

async function loadSandboxPayment() {
    const query = new URLSearchParams(location.search);
    const paymentId = query.get('id');
    if (!paymentId || !/^\d+$/.test(paymentId)) {
        showPaymentPageError('[data-payment-error-state]', 'Mã đơn hàng không hợp lệ.');
        return;
    }

    const token = getAuthToken();
    if (!token) {
        location.replace(`login.html?return=${encodeURIComponent(`payment.html?id=${paymentId}`)}`);
        return;
    }

    try {
        const payment = await profileRequest(`/api/payments/${encodeURIComponent(paymentId)}`, token);
        const courseUrl = `course-detail.html?id=${encodeURIComponent(payment.courseId)}`;
        if (payment.provider !== 'DEMO') {
            showPaymentPageError('[data-payment-error-state]', 'Đơn hàng này không thuộc cổng thanh toán mô phỏng.', courseUrl);
            return;
        }
        if (payment.status === 'succeeded') {
            location.replace(`payment-success.html?id=${encodeURIComponent(paymentId)}`);
            return;
        }
        if (payment.status !== 'pending') {
            showPaymentPageError(
                '[data-payment-error-state]',
                'Đơn hàng không còn ở trạng thái chờ thanh toán.',
                courseUrl
            );
            return;
        }

        document.querySelector('[data-payment-order-id]').textContent = paymentOrderId(payment.paymentId);
        document.querySelector('[data-payment-course]').textContent = payment.courseTitle || 'Khóa học';
        document.querySelector('[data-payment-chef]').textContent = payment.chef || 'Chưa cập nhật';
        document.querySelector('[data-payment-email]').textContent = payment.buyerEmail || 'Chưa cập nhật';
        document.querySelector('[data-payment-amount]').textContent = paymentAmount(payment.amount, payment.currency);
        document.querySelector('[data-payment-content]').classList.remove('hidden');
        document.querySelector('[data-payment-loading]').classList.add('hidden');

        const confirmButton = document.querySelector('[data-payment-confirm]');
        const cancelButton = document.querySelector('[data-payment-cancel]');
        const actionStatus = document.querySelector('[data-payment-action-status]');
        let countdownInterval;
        const expiry = new Date(payment.expiresAt).getTime();
        const hasValidExpiry = Number.isFinite(expiry);
        const updateCountdown = () => {
            if (!hasValidExpiry) {
                document.querySelector('[data-payment-timer]').textContent = '—';
                return;
            }
            const remainingSeconds = Math.max(0, Math.ceil((expiry - Date.now()) / 1000));
            const minutes = Math.floor(remainingSeconds / 60);
            const seconds = remainingSeconds % 60;
            document.querySelector('[data-payment-timer]').textContent =
                `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
            if (remainingSeconds === 0) {
                window.clearInterval(countdownInterval);
                confirmButton.disabled = true;
                actionStatus.textContent = 'Đơn hàng đã hết hạn. Hãy quay lại khóa học để thanh toán lại.';
            }
        };
        updateCountdown();
        if (hasValidExpiry && expiry > Date.now()) {
            confirmButton.disabled = false;
            cancelButton.disabled = false;
            countdownInterval = window.setInterval(updateCountdown, 1000);
        } else if (!hasValidExpiry) {
            confirmButton.disabled = true;
            cancelButton.disabled = false;
            actionStatus.textContent = 'Không xác định được hạn thanh toán. Vui lòng quay lại khóa học để kiểm tra đơn hàng.';
        } else {
            confirmButton.disabled = true;
            cancelButton.disabled = false;
            actionStatus.textContent = 'Đơn hàng đã hết hạn. Hãy quay lại khóa học để thanh toán lại.';
        }

        confirmButton.addEventListener('click', async () => {
            confirmButton.disabled = true;
            cancelButton.disabled = true;
            actionStatus.textContent = 'Đang xác nhận giao dịch mô phỏng...';
            try {
                const result = await profileRequest(
                    `/api/payments/${encodeURIComponent(paymentId)}/demo-confirm`,
                    token,
                    { method: 'POST' }
                );
                if (result.status !== 'succeeded') throw new Error('Giao dịch chưa được xác nhận.');
                location.assign(`payment-success.html?id=${encodeURIComponent(paymentId)}`);
            } catch (error) {
                actionStatus.textContent = error.message;
                confirmButton.disabled = !hasValidExpiry || Date.now() >= expiry;
                cancelButton.disabled = false;
            }
        });

        cancelButton.addEventListener('click', async () => {
            cancelButton.disabled = true;
            confirmButton.disabled = true;
            actionStatus.textContent = 'Đang hủy đơn hàng...';
            try {
                await profileRequest(
                    `/api/payments/${encodeURIComponent(paymentId)}/cancel`,
                    token,
                    { method: 'POST' }
                );
                location.assign(courseUrl);
            } catch (error) {
                actionStatus.textContent = error.message;
                cancelButton.disabled = false;
                confirmButton.disabled = !hasValidExpiry || Date.now() >= expiry;
            }
        });
    } catch (error) {
        showPaymentPageError('[data-payment-error-state]', error.message);
    }
}

async function loadPaymentSuccess() {
    const query = new URLSearchParams(location.search);
    const paymentId = query.get('id');
    if (!paymentId || !/^\d+$/.test(paymentId)) {
        showPaymentPageError('[data-success-error]', 'Mã đơn hàng không hợp lệ.');
        return;
    }

    const token = getAuthToken();
    if (!token) {
        location.replace(`login.html?return=${encodeURIComponent(`payment-success.html?id=${paymentId}`)}`);
        return;
    }

    try {
        const payment = await profileRequest(`/api/payments/${encodeURIComponent(paymentId)}`, token);
        if (payment.status !== 'succeeded' || payment.provider !== 'DEMO') {
            showPaymentPageError(
                '[data-success-error]',
                'Chưa tìm thấy giao dịch mô phỏng đã thanh toán thành công.',
                `course-detail.html?id=${encodeURIComponent(payment.courseId)}`
            );
            return;
        }

        document.querySelector('[data-success-order-id]').textContent = paymentOrderId(payment.paymentId);
        document.querySelector('[data-success-course]').textContent = payment.courseTitle || 'Khóa học';
        document.querySelector('[data-success-chef]').textContent = payment.chef || 'Chưa cập nhật';
        document.querySelector('[data-success-amount]').textContent = paymentAmount(payment.amount, payment.currency);
        document.querySelector('[data-success-paid-at]').textContent = payment.paidAt
            ? new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' }).format(new Date(payment.paidAt))
            : 'Đã xác nhận';
        document.querySelector('[data-success-enrollment-status]').textContent =
            payment.enrollmentStatus === 'completed' ? 'Đã hoàn thành (Completed)' : 'Đã kích hoạt (Active)';
        document.querySelector('[data-success-course-link]').href =
            `course-detail.html?id=${encodeURIComponent(payment.courseId)}`;
        document.querySelector('[data-success-content]').classList.remove('hidden');
        document.querySelector('[data-success-loading]').classList.add('hidden');
    } catch (error) {
        showPaymentPageError('[data-success-error]', error.message);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.querySelector('[data-payment-content]')) loadSandboxPayment();
    if (document.querySelector('[data-success-content]')) loadPaymentSuccess();
});
