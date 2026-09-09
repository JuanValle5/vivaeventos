package com.vivaeventos.notification.consumer;

import com.vivaeventos.common.event.TicketsGeneratedEvent;
import com.vivaeventos.notification.service.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class NotificationConsumer {

    private final EmailService emailService;

    @RabbitListener(queues = NotificationRabbitMQConfig.NOTIFICATION_TICKET_QUEUE)
    public void handleTicketsGenerated(TicketsGeneratedEvent event) {
        log.info("Mensaje TicketsGeneratedEvent recibido para orden {}. Enviando boletas a {}", event.getOrderId(), event.getBuyerEmail());
        emailService.sendTicketsEmail(event);
    }
}
