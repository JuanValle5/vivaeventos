package com.vivaeventos.order.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CreateOrderRequest {

    @NotNull(message = "El ID del comprador es obligatorio")
    private Long buyerId;

    @NotBlank(message = "El email del comprador es obligatorio")
    @Email(message = "Formato de email inválido")
    private String buyerEmail;

    @NotBlank(message = "El nombre del comprador es obligatorio")
    private String buyerName;

    @NotNull(message = "El ID del evento es obligatorio")
    private Long eventId;

    @NotBlank(message = "El nombre del evento es obligatorio")
    private String eventName;

    private String promotionCode;

    @NotEmpty(message = "Debe incluir al menos un tipo de boleta")
    private List<ItemRequest> items;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ItemRequest {
        @NotNull
        private Long ticketTierId;

        @NotBlank
        private String tierName;

        @NotNull
        private Integer quantity;

        @NotNull
        private BigDecimal unitPrice;
    }
}
