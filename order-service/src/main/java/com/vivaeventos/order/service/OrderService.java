package com.vivaeventos.order.service;

import com.vivaeventos.common.event.OrderConfirmedEvent;
import com.vivaeventos.common.exception.AppException;
import com.vivaeventos.common.exception.ConflictException;
import com.vivaeventos.common.exception.ResourceNotFoundException;
import com.vivaeventos.order.dto.CreateOrderRequest;
import com.vivaeventos.order.entity.Order;
import com.vivaeventos.order.entity.OrderItem;
import com.vivaeventos.order.messaging.RabbitMQConfig;
import com.vivaeventos.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class OrderService {

    private final OrderRepository orderRepository;
    private final RabbitTemplate rabbitTemplate;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${services.event-url:http://localhost:8082}")
    private String eventServiceUrl;

    @Transactional
    public Order createOrder(CreateOrderRequest request) {
        // 1. Reservar cupos atómicamente en event-service para cada localidad
        List<OrderItem> items = new ArrayList<>();
        List<CreateOrderRequest.ItemRequest> successfullyReserved = new ArrayList<>();

        BigDecimal subtotal = BigDecimal.ZERO;

        for (CreateOrderRequest.ItemRequest itemReq : request.getItems()) {
            try {
                String reserveUrl = eventServiceUrl + "/api/events/tiers/" + itemReq.getTicketTierId() + "/reserve?quantity=" + itemReq.getQuantity();
                restTemplate.postForEntity(reserveUrl, null, Object.class);
                successfullyReserved.add(itemReq);
            } catch (Exception e) {
                // Compensación (Saga Pattern): liberar las localidades previamente reservadas en caso de fallo
                for (CreateOrderRequest.ItemRequest rollbackItem : successfullyReserved) {
                    try {
                        String releaseUrl = eventServiceUrl + "/api/events/tiers/" + rollbackItem.getTicketTierId() + "/release?quantity=" + rollbackItem.getQuantity();
                        restTemplate.postForEntity(releaseUrl, null, Object.class);
                    } catch (Exception rollbackEx) {
                        log.error("Error al compensar cupo para localidad {}: {}", rollbackItem.getTicketTierId(), rollbackEx.getMessage());
                    }
                }
                throw new ConflictException("No fue posible completar la reserva para " + itemReq.getTierName() + ". Aforo no disponible.");
            }

            BigDecimal itemSubtotal = itemReq.getUnitPrice().multiply(BigDecimal.valueOf(itemReq.getQuantity()));
            subtotal = subtotal.add(itemSubtotal);

            OrderItem orderItem = OrderItem.builder()
                    .ticketTierId(itemReq.getTicketTierId())
                    .tierName(itemReq.getTierName())
                    .quantity(itemReq.getQuantity())
                    .unitPrice(itemReq.getUnitPrice())
                    .subtotal(itemSubtotal)
                    .build();
            items.add(orderItem);
        }

        // 2. Aplicar descuento si existe cupón
        BigDecimal discountAmount = BigDecimal.ZERO;
        if (request.getPromotionCode() != null && !request.getPromotionCode().trim().isEmpty()) {
            try {
                // Descuento simulado del 10% para cupones válidos
                discountAmount = subtotal.multiply(BigDecimal.valueOf(0.10));
            } catch (Exception ignored) {}
        }

        BigDecimal totalAmount = subtotal.subtract(discountAmount);

        // 3. Crear orden con TTL de 15 minutos
        Order order = Order.builder()
                .buyerId(request.getBuyerId())
                .buyerEmail(request.getBuyerEmail())
                .buyerName(request.getBuyerName())
                .eventId(request.getEventId())
                .eventName(request.getEventName())
                .subtotal(subtotal)
                .discountAmount(discountAmount)
                .totalAmount(totalAmount)
                .promotionCode(request.getPromotionCode())
                .status(Order.OrderStatus.PENDING_PAYMENT)
                .expiresAt(LocalDateTime.now().plusMinutes(15))
                .build();

        for (OrderItem it : items) {
            it.setOrder(order);
            order.getItems().add(it);
        }

        Order savedOrder = orderRepository.save(order);
        log.info("Orden {} creada con éxito en estado PENDING_PAYMENT para evento: {}", savedOrder.getId(), savedOrder.getEventName());
        return savedOrder;
    }

    @Transactional
    public void confirmOrder(Long orderId, String transactionId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada: " + orderId));

        if (order.getStatus() == Order.OrderStatus.CONFIRMED) {
            log.warn("La orden {} ya se encontraba confirmada (Idempotencia)", orderId);
            return;
        }

        order.setStatus(Order.OrderStatus.CONFIRMED);
        orderRepository.save(order);
        log.info("Orden {} confirmada tras recepción de pago {}", orderId, transactionId);

        // Publicar evento en RabbitMQ para que ticket-service genere las boletas individuales
        List<OrderConfirmedEvent.OrderItemDto> itemDtos = order.getItems().stream()
                .map(it -> OrderConfirmedEvent.OrderItemDto.builder()
                        .ticketTierId(it.getTicketTierId())
                        .tierName(it.getTierName())
                        .quantity(it.getQuantity())
                        .unitPrice(it.getUnitPrice())
                        .build())
                .toList();

        OrderConfirmedEvent event = OrderConfirmedEvent.builder()
                .orderId(order.getId())
                .eventId(order.getEventId())
                .eventName(order.getEventName())
                .buyerId(order.getBuyerId())
                .buyerName(order.getBuyerName())
                .buyerEmail(order.getBuyerEmail())
                .items(itemDtos)
                .build();

        rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE, RabbitMQConfig.ROUTING_ORDER_CONFIRMED, event);
        log.info("Evento OrderConfirmedEvent publicado para orden {}", orderId);
    }

    public Order getOrderById(Long orderId) {
        return orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Orden no encontrada con ID: " + orderId));
    }

    public List<Order> getOrdersByBuyer(Long buyerId) {
        return orderRepository.findByBuyerId(buyerId);
    }

    // Tarea programada cada 60 segundos para liberar cupos de órdenes expiradas
    @Scheduled(fixedDelay = 60000)
    @Transactional
    public void releaseExpiredOrders() {
        List<Order> expiredOrders = orderRepository.findByStatusAndExpiresAtBefore(
                Order.OrderStatus.PENDING_PAYMENT, LocalDateTime.now());

        for (Order order : expiredOrders) {
            log.info("Expirando orden {} por tiempo límite de pago superado", order.getId());
            order.setStatus(Order.OrderStatus.EXPIRED);
            orderRepository.save(order);

            // Devolver cupos a event-service
            for (OrderItem it : order.getItems()) {
                try {
                    String releaseUrl = eventServiceUrl + "/api/events/tiers/" + it.getTicketTierId() + "/release?quantity=" + it.getQuantity();
                    restTemplate.postForEntity(releaseUrl, null, Object.class);
                    log.info("Liberados {} cupos para localidad {}", it.getQuantity(), it.getTicketTierId());
                } catch (Exception e) {
                    log.error("Fallo al liberar cupos de orden expirada {}: {}", order.getId(), e.getMessage());
                }
            }
        }
    }
}
