package com.vivaeventos.event.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class UpdateTierRequest {
    private BigDecimal price;
    private Integer capacityDelta; // Aumento o reducción de cupo
    @NotBlank(message = "El motivo del cambio es obligatorio para fines de auditoría")
    private String reason;
    @NotBlank(message = "El usuario que modifica es obligatorio")
    private String modifiedBy;
}
