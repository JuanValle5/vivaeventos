package com.vivaeventos.ticket.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ValidateTicketRequest {
    @NotBlank(message = "El token del QR es obligatorio")
    private String qrToken;

    private String gateLocation; // Ej: Puerta Occidental 2

    private String staffId; // Ej: logistica@vivaeventos.com
}
