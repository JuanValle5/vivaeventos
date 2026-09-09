package com.vivaeventos.ticket.controller;

import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.ticket.dto.ValidateTicketRequest;
import com.vivaeventos.ticket.dto.ValidateTicketResponse;
import com.vivaeventos.ticket.entity.Ticket;
import com.vivaeventos.ticket.service.TicketService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @PostMapping("/validate-access")
    public ResponseEntity<ApiResponse<ValidateTicketResponse>> validateAccess(@Valid @RequestBody ValidateTicketRequest request) {
        ValidateTicketResponse response = ticketService.validateAccess(request);
        HttpStatus status = response.isValid() ? HttpStatus.OK : HttpStatus.CONFLICT;
        return ResponseEntity.status(status)
                .body(ApiResponse.ok(response, response.getMessage()));
    }

    @GetMapping("/order/{orderId}")
    public ResponseEntity<ApiResponse<List<Ticket>>> getTicketsByOrder(@PathVariable Long orderId) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getTicketsByOrder(orderId)));
    }

    @GetMapping("/my-tickets")
    public ResponseEntity<ApiResponse<List<Ticket>>> getMyTickets(@RequestParam String email) {
        return ResponseEntity.ok(ApiResponse.ok(ticketService.getTicketsByBuyer(email)));
    }
}
