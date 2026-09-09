package com.vivaeventos.payment.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WebhookPayload {
    @NotBlank
    private String transactionId;

    @NotBlank
    private String status; // APPROVED, DECLINED, PENDING

    private String gatewayReference;
    private String signature;
}
