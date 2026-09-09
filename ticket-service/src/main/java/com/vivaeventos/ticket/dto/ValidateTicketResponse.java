package com.vivaeventos.ticket.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ValidateTicketResponse {
    private boolean valid;
    private String status; // APPROVED, ALREADY_USED, INVALID_SIGNATURE, CANCELLED
    private String message;
    private Long ticketId;
    private Long eventId;
    private String buyerName;
    private String tierName;
    private LocalDateTime scannedAt;
    private String gateLocation;
}
