package com.vivaeventos.event.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CancelEventRequest {
    @NotBlank(message = "El motivo de cancelación es obligatorio")
    private String reason;
    @NotBlank(message = "El usuario que cancela es obligatorio")
    private String modifiedBy;
}
