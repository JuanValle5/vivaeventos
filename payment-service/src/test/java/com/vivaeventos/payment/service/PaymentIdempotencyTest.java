package com.vivaeventos.payment.service;

import com.vivaeventos.payment.dto.PaymentIntentRequest;
import com.vivaeventos.payment.dto.WebhookPayload;
import com.vivaeventos.payment.entity.PaymentTransaction;
import com.vivaeventos.payment.messaging.PaymentRabbitMQConfig;
import com.vivaeventos.payment.repository.PaymentTransactionRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PaymentIdempotencyTest {

    @Mock
    private PaymentTransactionRepository paymentRepository;

    @Mock
    private RabbitTemplate rabbitTemplate;

    @InjectMocks
    private PaymentService paymentService;

    private PaymentIntentRequest request;
    private PaymentTransaction existingTransaction;

    @BeforeEach
    void setUp() {
        request = PaymentIntentRequest.builder()
                .orderId(10L)
                .amount(new BigDecimal("200000"))
                .buyerEmail("cliente@gmail.com")
                .paymentMethod("PSE")
                .idempotencyKey("IDEMP-KEY-ABC-123")
                .build();

        existingTransaction = PaymentTransaction.builder()
                .id(1L)
                .orderId(10L)
                .transactionId("TXN-EXISTING-999")
                .idempotencyKey("IDEMP-KEY-ABC-123")
                .amount(new BigDecimal("200000"))
                .buyerEmail("cliente@gmail.com")
                .status(PaymentTransaction.PaymentStatus.PENDING)
                .build();
    }

    @Test
    @DisplayName("Debe prevenir cobro doble retornando la transacción previa si se repite la clave de idempotencia")
    void testIdempotency_ReturnsExistingTransaction() {
        when(paymentRepository.findByIdempotencyKey("IDEMP-KEY-ABC-123"))
                .thenReturn(Optional.of(existingTransaction));

        PaymentTransaction result = paymentService.createIntent(request);

        assertNotNull(result);
        assertEquals("TXN-EXISTING-999", result.getTransactionId());
        // No debe guardar una nueva entidad en base de datos
        verify(paymentRepository, never()).save(any(PaymentTransaction.class));
    }

    @Test
    @DisplayName("Debe procesar webhook APPROVED y publicar evento a RabbitMQ")
    void testWebhook_Approved_PublishesEvent() {
        when(paymentRepository.findByTransactionId("TXN-EXISTING-999"))
                .thenReturn(Optional.of(existingTransaction));
        when(paymentRepository.save(any(PaymentTransaction.class)))
                .thenAnswer(i -> i.getArgument(0));

        WebhookPayload webhook = WebhookPayload.builder()
                .transactionId("TXN-EXISTING-999")
                .status("APPROVED")
                .gatewayReference("GW-REF-777")
                .build();

        PaymentTransaction result = paymentService.processWebhook(webhook);

        assertEquals(PaymentTransaction.PaymentStatus.APPROVED, result.getStatus());
        verify(rabbitTemplate, times(1)).convertAndSend(
                eq(PaymentRabbitMQConfig.EXCHANGE),
                eq(PaymentRabbitMQConfig.ROUTING_PAYMENT_COMPLETED),
                any(Object.class)
        );
    }
}
