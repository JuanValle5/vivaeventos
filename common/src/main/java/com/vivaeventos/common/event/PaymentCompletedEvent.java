package com.vivaeventos.common.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PaymentCompletedEvent implements Serializable {
    private Long orderId;
    private String transactionId;
    private BigDecimal amount;
    private String status; // APPROVED, DECLINED, PENDING
    private String buyerEmail;
    private String correlationId;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();
}
