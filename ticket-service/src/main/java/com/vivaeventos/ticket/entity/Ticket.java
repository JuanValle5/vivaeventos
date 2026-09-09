package com.vivaeventos.ticket.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "tickets", indexes = {
        @Index(name = "idx_ticket_order", columnList = "orderId"),
        @Index(name = "idx_ticket_event", columnList = "eventId")
})
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Ticket {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long orderId;

    @Column(nullable = false)
    private Long eventId;

    @Column(nullable = false)
    private String buyerEmail;

    @Column(nullable = false)
    private String buyerName;

    @Column(nullable = false)
    private String tierName;

    @Column(nullable = false)
    private BigDecimal unitPrice;

    @Column(length = 2048, nullable = false)
    private String qrCodeToken; // JWT criptográfico firmado

    @Column(columnDefinition = "TEXT")
    private String qrCodeImageBase64; // Imagen PNG en base64

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    @Builder.Default
    private TicketStatus status = TicketStatus.ACTIVE;

    private LocalDateTime scannedAt;

    private String scannedBy;

    private String gateLocation;

    @CreationTimestamp
    private LocalDateTime createdAt;

    public enum TicketStatus {
        ACTIVE,
        USED,
        CANCELLED
    }
}
