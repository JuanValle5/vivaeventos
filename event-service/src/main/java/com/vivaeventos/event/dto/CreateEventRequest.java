package com.vivaeventos.event.dto;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateEventRequest {

    @NotBlank(message = "El título del evento es obligatorio")
    private String title;

    private String description;

    @NotBlank(message = "La ciudad es obligatoria")
    private String city;

    @NotBlank(message = "El lugar/venue es obligatorio")
    private String venue;

    @NotNull(message = "La fecha del evento es obligatoria")
    @Future(message = "La fecha del evento debe ser a futuro")
    private LocalDateTime eventDate;

    @NotNull(message = "El ID del organizador es obligatorio")
    private Long organizerId;

    @NotEmpty(message = "Debe registrar al menos una localidad/tipo de boleta")
    private List<TierRequest> tiers;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TierRequest {
        @NotBlank(message = "El nombre de la localidad es obligatorio")
        private String name;

        @NotNull(message = "El precio es obligatorio")
        private BigDecimal price;

        @NotNull(message = "La capacidad total es obligatoria")
        private Integer capacity;
    }
}
