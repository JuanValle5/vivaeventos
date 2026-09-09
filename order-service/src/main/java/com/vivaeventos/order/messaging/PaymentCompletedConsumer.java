package com.vivaeventos.order.messaging;

import com.vivaeventos.common.event.PaymentCompletedEvent;
import com.vivaeventos.order.service.OrderService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class PaymentCompletedConsumer {

    private final OrderService orderService;

    @RabbitListener(queues = RabbitMQConfig.PAYMENT_COMPLETED_QUEUE)
    public void handlePaymentCompleted(PaymentCompletedEvent event) {
        log.info("Mensaje PaymentCompletedEvent recibido para orden {}. Estado: {}", event.getOrderId(), event.getStatus());
        if ("APPROVED".equalsIgnoreCase(event.getStatus())) {
            orderService.confirmOrder(event.getOrderId(), event.getTransactionId());
        } else {
            log.warn("Pago no aprobado ({}) para orden {}", event.getStatus(), event.getOrderId());
        }
    }
}
