package com.vivaeventos.common.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderConfirmedEvent implements Serializable {
    private Long orderId;
    private Long eventId;
    private String eventName;
    private Long buyerId;
    private String buyerName;
    private String buyerEmail;
    private List<OrderItemDto> items;
    private String correlationId;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderItemDto implements Serializable {
        private Long ticketTierId;
        private String tierName;
        private int quantity;
        private BigDecimal unitPrice;
    }
}
