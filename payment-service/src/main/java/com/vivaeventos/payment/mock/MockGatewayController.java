package com.vivaeventos.payment.mock;

import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.payment.dto.WebhookPayload;
import com.vivaeventos.payment.entity.PaymentTransaction;
import com.vivaeventos.payment.service.PaymentService;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/mock-gateway")
@RequiredArgsConstructor
@Slf4j
public class MockGatewayController {

    private final PaymentService paymentService;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GatewaySimulationRequest {
        private String transactionId;
        private String action; // APPROVED, DECLINED, PENDING
    }

    @PostMapping("/simulate")
    public ResponseEntity<ApiResponse<PaymentTransaction>> simulatePaymentResult(@RequestBody GatewaySimulationRequest request) {
        log.info("Simulando respuesta de pasarela externa para transacción {}: {}", request.getTransactionId(), request.getAction());

        WebhookPayload payload = WebhookPayload.builder()
                .transactionId(request.getTransactionId())
                .status(request.getAction() != null ? request.getAction().toUpperCase() : "APPROVED")
                .gatewayReference("REF-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase())
                .signature("mock_signature_valid")
                .build();

        PaymentTransaction result = paymentService.processWebhook(payload);
        return ResponseEntity.ok(ApiResponse.ok(result, "Simulación de pasarela ejecutada. Callback procesado."));
    }
}
