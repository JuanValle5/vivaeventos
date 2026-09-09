package com.vivaeventos.common.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TicketsGeneratedEvent implements Serializable {
    private Long orderId;
    private Long eventId;
    private String eventName;
    private String buyerEmail;
    private String buyerName;
    private List<GeneratedTicketInfo> tickets;
    private String correlationId;
    @Builder.Default
    private LocalDateTime timestamp = LocalDateTime.now();

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class GeneratedTicketInfo implements Serializable {
        private Long ticketId;
        private String tierName;
        private String qrCode; // Payload del QR (JWT firmado)
        private String qrCodeImageBase64; // Imagen PNG en Base64 para adjuntar al email
    }
}
