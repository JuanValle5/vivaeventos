package com.vivaeventos.ticket.messaging;

import com.vivaeventos.common.event.OrderConfirmedEvent;
import com.vivaeventos.ticket.service.TicketService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class OrderConfirmedConsumer {

    private final TicketService ticketService;

    @RabbitListener(queues = TicketRabbitMQConfig.ORDER_CONFIRMED_QUEUE)
    public void handleOrderConfirmed(OrderConfirmedEvent event) {
        log.info("Mensaje OrderConfirmedEvent recibido en ticket-service para orden: {}", event.getOrderId());
        ticketService.generateTicketsForOrder(event);
    }
}
