package com.vivaeventos.payment.service;

import com.vivaeventos.common.event.PaymentCompletedEvent;
import com.vivaeventos.common.exception.ConflictException;
import com.vivaeventos.common.exception.ResourceNotFoundException;
import com.vivaeventos.payment.dto.PaymentIntentRequest;
import com.vivaeventos.payment.dto.WebhookPayload;
import com.vivaeventos.payment.entity.PaymentTransaction;
import com.vivaeventos.payment.messaging.PaymentRabbitMQConfig;
import com.vivaeventos.payment.repository.PaymentTransactionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class PaymentService {

    private final PaymentTransactionRepository paymentRepository;
    private final RabbitTemplate rabbitTemplate;

    @Transactional
    public PaymentTransaction createIntent(PaymentIntentRequest request) {
        // Validación estricta de Idempotencia: Si la clave ya existe, no se genera un nuevo cobro
        Optional<PaymentTransaction> existing = paymentRepository.findByIdempotencyKey(request.getIdempotencyKey());
        if (existing.isPresent()) {
            log.warn("Idempotencia activada: Transacción previa encontrada para clave {}", request.getIdempotencyKey());
            return existing.get();
        }

        String transactionId = "TXN-" + UUID.randomUUID().toString().substring(0, 12).toUpperCase();

        PaymentTransaction txn = PaymentTransaction.builder()
                .orderId(request.getOrderId())
                .transactionId(transactionId)
                .idempotencyKey(request.getIdempotencyKey())
                .amount(request.getAmount())
                .buyerEmail(request.getBuyerEmail())
                .paymentMethod(request.getPaymentMethod() != null ? request.getPaymentMethod() : "PSE")
                .status(PaymentTransaction.PaymentStatus.PENDING)
                .build();

        PaymentTransaction saved = paymentRepository.save(txn);
        log.info("Intención de pago creada: {} para orden {}", saved.getTransactionId(), saved.getOrderId());
        return saved;
    }

    @Transactional
    public PaymentTransaction processWebhook(WebhookPayload payload) {
        PaymentTransaction txn = paymentRepository.findByTransactionId(payload.getTransactionId())
                .orElseThrow(() -> new ResourceNotFoundException("Transacción no encontrada: " + payload.getTransactionId()));

        // Idempotencia en Webhook: si ya fue procesada, no reprocesar
        if (txn.getStatus() == PaymentTransaction.PaymentStatus.APPROVED) {
            log.warn("Webhook idempotente recibido: La transacción {} ya fue aprobada previamente", txn.getTransactionId());
            return txn;
        }

        PaymentTransaction.PaymentStatus newStatus = PaymentTransaction.PaymentStatus.valueOf(payload.getStatus().toUpperCase());
        txn.setStatus(newStatus);
        txn.setGatewayReference(payload.getGatewayReference());
        PaymentTransaction updated = paymentRepository.save(txn);

        log.info("Transacción {} actualizada a estado {}", txn.getTransactionId(), newStatus);

        // Si el pago es aprobado, emitir evento a RabbitMQ para orden y boletería
        if (newStatus == PaymentTransaction.PaymentStatus.APPROVED) {
            PaymentCompletedEvent event = PaymentCompletedEvent.builder()
                    .orderId(txn.getOrderId())
                    .transactionId(txn.getTransactionId())
                    .amount(txn.getAmount())
                    .status("APPROVED")
                    .buyerEmail(txn.getBuyerEmail())
                    .build();

            rabbitTemplate.convertAndSend(PaymentRabbitMQConfig.EXCHANGE, PaymentRabbitMQConfig.ROUTING_PAYMENT_COMPLETED, event);
            log.info("Evento PaymentCompletedEvent emitido hacia RabbitMQ para transacción {}", txn.getTransactionId());
        }

        return updated;
    }

    public PaymentTransaction getByTransactionId(String txnId) {
        return paymentRepository.findByTransactionId(txnId)
                .orElseThrow(() -> new ResourceNotFoundException("Transacción no encontrada: " + txnId));
    }
}
