package com.vivaeventos.event.entity;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "promotions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Promotion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long eventId;

    @Column(nullable = false, unique = true)
    private String code; // Ej: PROMO10, EARLYBIRD

    @Column(nullable = false)
    private double discountPercentage; // Ej: 15.0 para 15%

    private int maxUses;

    @Builder.Default
    private int usedCount = 0;

    @Builder.Default
    private boolean active = true;

    private LocalDateTime expirationDate;

    @CreationTimestamp
    private LocalDateTime createdAt;
}
