package com.vivaeventos.notification.service;

import com.vivaeventos.common.event.TicketsGeneratedEvent;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class EmailService {

    private final JavaMailSender mailSender;

    public void sendTicketsEmail(TicketsGeneratedEvent event) {
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");

            helper.setFrom("soporte@vivaeventos.com");
            helper.setTo(event.getBuyerEmail());
            helper.setSubject("🎟️ Tus boletas digitales para: " + event.getEventName());

            StringBuilder html = new StringBuilder();
            html.append("<div style='font-family: Arial, sans-serif; max-width: 600px; margin: auto;'>");
            html.append("<h2 style='color: #2c3e50;'>¡Hola ").append(event.getBuyerName()).append("!</h2>");
            html.append("<p>Tu compra para el evento <strong>").append(event.getEventName()).append("</strong> ha sido confirmada con éxito.</p>");
            html.append("<p>A continuación encontrarás tus boletas digitales con código QR para el ingreso en puerta:</p>");
            html.append("<hr style='border: 1px solid #eee;'/>");

            for (TicketsGeneratedEvent.GeneratedTicketInfo ticket : event.getTickets()) {
                html.append("<div style='border: 1px solid #ddd; padding: 15px; margin-bottom: 15px; border-radius: 8px;'>");
                html.append("<h3 style='margin-top: 0;'>Boleta #").append(ticket.getTicketId()).append(" - ").append(ticket.getTierName()).append("</h3>");
                html.append("<p><strong>Token de verificación:</strong> <code>").append(ticket.getQrCode().substring(0, Math.min(30, ticket.getQrCode().length()))).append("...</code></p>");
                if (ticket.getQrCodeImageBase64() != null) {
                    html.append("<img src='data:image/png;base64,").append(ticket.getQrCodeImageBase64()).append("' width='200' height='200' alt='QR Code' />");
                }
                html.append("<p style='color: #7f8c8d; font-size: 12px;'>Presenta este código en puerta desde tu celular o impreso.</p>");
                html.append("</div>");
            }

            html.append("<p style='color: #95a5a6; font-size: 11px;'>VivaEventos S.A.S. - Plataforma de boletería digital segura.</p>");
            html.append("</div>");

            helper.setText(html.toString(), true);
            mailSender.send(message);
            log.info("Correo con {} boletas enviado exitosamente a {}", event.getTickets().size(), event.getBuyerEmail());
        } catch (Exception e) {
            // Aislamiento de fallos (Requerimiento crítico): La falla de email nunca debe tumbar la venta
            log.error("Aviso: No fue posible enviar el correo a {}: {}. Queda registrado para reintento.", event.getBuyerEmail(), e.getMessage());
        }
    }
}
