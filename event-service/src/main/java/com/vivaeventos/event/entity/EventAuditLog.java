package com.vivaeventos.event.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "event_audit_logs")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class EventAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long eventId;

    @Column(nullable = false)
    private String modifiedBy; // Email o id del usuario que ejecutó el cambio

    @Column(nullable = false)
    private String actionType; // UPDATE_PRICE, UPDATE_QUOTA, CANCEL_EVENT, TOGGLE_PROMO

    @Column(length = 1000, nullable = false)
    private String reason; // Motivo obligatorio para trazabilidad

    private String oldValue;

    private String newValue;

    @CreationTimestamp
    private LocalDateTime timestamp;
}
