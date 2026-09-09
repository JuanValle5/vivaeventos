package com.vivaeventos.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentIntentRequest {
    @NotNull(message = "El ID de orden es obligatorio")
    private Long orderId;

    @NotNull(message = "El monto es obligatorio")
    private BigDecimal amount;

    @NotBlank(message = "El email del comprador es obligatorio")
    private String buyerEmail;

    private String paymentMethod; // PSE, TARJETA, NEQUI

    @NotBlank(message = "La clave de idempotencia es requerida para evitar cobros dobles")
    private String idempotencyKey;
}
