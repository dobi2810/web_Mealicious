package com.mealicious.api.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class EmailService {
    private static final Logger LOGGER = LoggerFactory.getLogger(EmailService.class);

    private final ObjectProvider<JavaMailSender> mailSenders;
    private final String senderAddress;
    private final String smtpHost;

    public EmailService(
            ObjectProvider<JavaMailSender> mailSenders,
            @Value("${app.mail.from}") String senderAddress,
            @Value("${spring.mail.host:}") String smtpHost) {
        this.mailSenders = mailSenders;
        this.senderAddress = senderAddress;
        this.smtpHost = smtpHost;
    }

    public void sendPasswordResetCode(String email, String name, String code) {
        send(email, "Đặt lại mật khẩu Mealicious",
                "Chào " + name + ",\n\n"
                        + "Mã OTP đặt lại mật khẩu Mealicious của bạn là: " + code + "\n\n"
                        + "Mã có hiệu lực trong 10 phút và chỉ sử dụng được một lần. "
                        + "Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.");
    }

    private void send(String recipient, String subject, String body) {
        JavaMailSender sender = mailSenders.getIfAvailable();
        if (smtpHost.isBlank() || sender == null) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "SMTP chưa được cấu hình. Hãy thiết lập SMTP_HOST và các biến SMTP liên quan.");
        }

        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderAddress);
        message.setTo(recipient);
        message.setSubject(subject);
        message.setText(body);
        try {
            sender.send(message);
        } catch (MailException exception) {
            LOGGER.error("Unable to send account email through the configured SMTP server.", exception);
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Không thể gửi email. Hãy kiểm tra cấu hình SMTP.", exception);
        }
    }
}
