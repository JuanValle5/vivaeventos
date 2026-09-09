package com.vivaeventos.event.controller;

import com.vivaeventos.common.dto.ApiResponse;
import com.vivaeventos.event.dto.CancelEventRequest;
import com.vivaeventos.event.dto.CreateEventRequest;
import com.vivaeventos.event.dto.ReserveTicketsRequest;
import com.vivaeventos.event.dto.UpdateTierRequest;
import com.vivaeventos.event.entity.Event;
import com.vivaeventos.event.entity.EventAuditLog;
import com.vivaeventos.event.entity.Promotion;
import com.vivaeventos.event.entity.TicketTier;
import com.vivaeventos.event.service.EventService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/events")
@RequiredArgsConstructor
public class EventController {

    private final EventService eventService;

    @PostMapping
    public ResponseEntity<ApiResponse<Event>> createEvent(@Valid @RequestBody CreateEventRequest request) {
        Event created = eventService.createEvent(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Evento creado exitosamente"));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Event>>> getPublishedEvents() {
        return ResponseEntity.ok(ApiResponse.ok(eventService.getPublishedEvents()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Event>> getEventById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(eventService.getEventById(id)));
    }

    @PutMapping("/{id}/tiers/{tierId}")
    public ResponseEntity<ApiResponse<TicketTier>> updateTier(
            @PathVariable Long id,
            @PathVariable Long tierId,
            @Valid @RequestBody UpdateTierRequest request) {
        TicketTier updated = eventService.updateTier(id, tierId, request);
        return ResponseEntity.ok(ApiResponse.ok(updated, "Localidad actualizada y cambio registrado en auditoría"));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<Event>> cancelEvent(
            @PathVariable Long id,
            @Valid @RequestBody CancelEventRequest request) {
        Event cancelled = eventService.cancelEvent(id, request);
        return ResponseEntity.ok(ApiResponse.ok(cancelled, "Evento cancelado y registrado en auditoría"));
    }

    @GetMapping("/{id}/audit-logs")
    public ResponseEntity<ApiResponse<List<EventAuditLog>>> getAuditLogs(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(eventService.getAuditLogs(id)));
    }

    @PostMapping("/{id}/promotions")
    public ResponseEntity<ApiResponse<Promotion>> createPromotion(
            @PathVariable Long id,
            @RequestBody Promotion promotion) {
        promotion.setEventId(id);
        Promotion created = eventService.createPromotion(promotion);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(created, "Cupón promocional creado"));
    }

    @GetMapping("/{id}/promotions/validate")
    public ResponseEntity<ApiResponse<Promotion>> validatePromotion(
            @PathVariable Long id,
            @RequestParam String code) {
        Promotion validPromo = eventService.validatePromotion(id, code);
        return ResponseEntity.ok(ApiResponse.ok(validPromo, "Cupón válido"));
    }

    // Endpoints internos para reserva/liberación atómica de cupos
    @PostMapping("/tiers/{tierId}/reserve")
    public ResponseEntity<ApiResponse<TicketTier>> reserve(
            @PathVariable Long tierId,
            @RequestParam(defaultValue = "1") int quantity) {
        TicketTier tier = eventService.reserveCapacity(tierId, quantity);
        return ResponseEntity.ok(ApiResponse.ok(tier, "Cupo reservado con éxito"));
    }

    @PostMapping("/tiers/{tierId}/release")
    public ResponseEntity<ApiResponse<String>> release(
            @PathVariable Long tierId,
            @RequestParam(defaultValue = "1") int quantity) {
        eventService.releaseCapacity(tierId, quantity);
        return ResponseEntity.ok(ApiResponse.ok("Cupo liberado exitosamente"));
    }
}
