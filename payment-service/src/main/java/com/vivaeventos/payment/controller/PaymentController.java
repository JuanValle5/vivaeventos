package com.vivaeventos.payment.controller;

import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.payment.dto.PaymentIntentRequest;
import com.vivaeventos.payment.dto.WebhookPayload;
import com.vivaeventos.payment.entity.PaymentTransaction;
import com.vivaeventos.payment.service.PaymentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PaymentService paymentService;

    @PostMapping("/intent")
    public ResponseEntity<ApiResponse<PaymentTransaction>> createIntent(@Valid @RequestBody PaymentIntentRequest request) {
        PaymentTransaction txn = paymentService.createIntent(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(txn, "Sesión de pago generada"));
    }

    @PostMapping("/webhook")
    public ResponseEntity<ApiResponse<PaymentTransaction>> webhook(@Valid @RequestBody WebhookPayload payload) {
        PaymentTransaction updated = paymentService.processWebhook(payload);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Webhook de pasarela procesado"));
    }

    @GetMapping("/{transactionId}")
    public ResponseEntity<ApiResponse<PaymentTransaction>> getTransaction(@PathVariable String transactionId) {
        return ResponseEntity.ok(ApiResponse.ok(paymentService.getByTransactionId(transactionId)));
    }
}
