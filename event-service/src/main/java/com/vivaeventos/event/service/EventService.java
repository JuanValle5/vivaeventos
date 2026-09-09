package com.vivaeventos.event.service;

import com.vivaeventos.common.exception.BadRequestException;
import com.vivaeventos.common.exception.ConflictException;
import com.vivaeventos.common.exception.ResourceNotFoundException;
import com.vivaeventos.event.dto.CancelEventRequest;
import com.vivaeventos.event.dto.CreateEventRequest;
import com.vivaeventos.event.dto.UpdateTierRequest;
import com.vivaeventos.event.entity.Event;
import com.vivaeventos.event.entity.EventAuditLog;
import com.vivaeventos.event.entity.Promotion;
import com.vivaeventos.event.entity.TicketTier;
import com.vivaeventos.event.repository.EventAuditLogRepository;
import com.vivaeventos.event.repository.EventRepository;
import com.vivaeventos.event.repository.PromotionRepository;
import com.vivaeventos.event.repository.TicketTierRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class EventService {

    private final EventRepository eventRepository;
    private final TicketTierRepository ticketTierRepository;
    private final PromotionRepository promotionRepository;
    private final EventAuditLogRepository auditLogRepository;

    @Transactional
    public Event createEvent(CreateEventRequest request) {
        Event event = Event.builder()
                .title(request.getTitle())
                .description(request.getDescription())
                .city(request.getCity())
                .venue(request.getVenue())
                .eventDate(request.getEventDate())
                .organizerId(request.getOrganizerId())
                .status(Event.EventStatus.PUBLISHED)
                .build();

        for (CreateEventRequest.TierRequest tReq : request.getTiers()) {
            TicketTier tier = TicketTier.builder()
                    .event(event)
                    .name(tReq.getName())
                    .price(tReq.getPrice())
                    .totalCapacity(tReq.getCapacity())
                    .availableCapacity(tReq.getCapacity())
                    .build();
            event.getTiers().add(tier);
        }

        return eventRepository.save(event);
    }

    public List<Event> getPublishedEvents() {
        return eventRepository.findByStatus(Event.EventStatus.PUBLISHED);
    }

    public Event getEventById(Long eventId) {
        return eventRepository.findById(eventId)
                .orElseThrow(() -> new ResourceNotFoundException("Evento no encontrado con ID: " + eventId));
    }

    @Transactional
    public TicketTier updateTier(Long eventId, Long tierId, UpdateTierRequest request) {
        Event event = getEventById(eventId);
        TicketTier tier = ticketTierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Localidad no encontrada con ID: " + tierId));

        if (!tier.getEvent().getId().equals(event.getId())) {
            throw new BadRequestException("La localidad no corresponde a este evento");
        }

        if (request.getPrice() != null) {
            String oldVal = tier.getPrice().toString();
            tier.setPrice(request.getPrice());
            auditLogRepository.save(EventAuditLog.builder()
                    .eventId(eventId)
                    .modifiedBy(request.getModifiedBy())
                    .actionType("UPDATE_PRICE")
                    .reason(request.getReason())
                    .oldValue(oldVal)
                    .newValue(request.getPrice().toString())
                    .build());
        }

        if (request.getCapacityDelta() != null && request.getCapacityDelta() != 0) {
            int newTotal = tier.getTotalCapacity() + request.getCapacityDelta();
            int newAvailable = tier.getAvailableCapacity() + request.getCapacityDelta();
            if (newAvailable < 0) {
                throw new ConflictException("No es posible reducir el cupo por debajo de las boletas ya reservadas/vendidas");
            }
            String oldVal = "Total: " + tier.getTotalCapacity() + ", Disp: " + tier.getAvailableCapacity();
            tier.setTotalCapacity(newTotal);
            tier.setAvailableCapacity(newAvailable);
            auditLogRepository.save(EventAuditLog.builder()
                    .eventId(eventId)
                    .modifiedBy(request.getModifiedBy())
                    .actionType("UPDATE_QUOTA")
                    .reason(request.getReason())
                    .oldValue(oldVal)
                    .newValue("Total: " + newTotal + ", Disp: " + newAvailable)
                    .build());
        }

        return ticketTierRepository.save(tier);
    }

    @Transactional
    public Event cancelEvent(Long eventId, CancelEventRequest request) {
        Event event = getEventById(eventId);
        event.setStatus(Event.EventStatus.CANCELLED);
        event.setCancellationReason(request.getReason());

        auditLogRepository.save(EventAuditLog.builder()
                .eventId(eventId)
                .modifiedBy(request.getModifiedBy())
                .actionType("CANCEL_EVENT")
                .reason(request.getReason())
                .oldValue(Event.EventStatus.PUBLISHED.name())
                .newValue(Event.EventStatus.CANCELLED.name())
                .build());

        return eventRepository.save(event);
    }

    @Transactional
    public TicketTier reserveCapacity(Long tierId, int quantity) {
        TicketTier tier = ticketTierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Localidad no encontrada con ID: " + tierId));

        if (tier.getAvailableCapacity() < quantity) {
            throw new ConflictException("Aforo agotado: No hay suficientes cupos disponibles para " + tier.getName() + " (Disponibles: " + tier.getAvailableCapacity() + ")");
        }

        tier.setAvailableCapacity(tier.getAvailableCapacity() - quantity);
        return ticketTierRepository.save(tier);
    }

    @Transactional
    public void releaseCapacity(Long tierId, int quantity) {
        TicketTier tier = ticketTierRepository.findById(tierId)
                .orElseThrow(() -> new ResourceNotFoundException("Localidad no encontrada con ID: " + tierId));

        tier.setAvailableCapacity(Math.min(tier.getTotalCapacity(), tier.getAvailableCapacity() + quantity));
        ticketTierRepository.save(tier);
    }

    public List<EventAuditLog> getAuditLogs(Long eventId) {
        return auditLogRepository.findByEventIdOrderByTimestampDesc(eventId);
    }

    @Transactional
    public Promotion createPromotion(Promotion promotion) {
        return promotionRepository.save(promotion);
    }

    public Promotion validatePromotion(Long eventId, String code) {
        Promotion promo = promotionRepository.findByEventIdAndCodeIgnoreCase(eventId, code)
                .orElseThrow(() -> new ResourceNotFoundException("Cupón promocional no válido para este evento"));

        if (!promo.isActive()) {
            throw new BadRequestException("El cupón promocional se encuentra inactivo");
        }

        if (promo.getExpirationDate() != null && promo.getExpirationDate().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("El cupón promocional ha expirado");
        }

        if (promo.getMaxUses() > 0 && promo.getUsedCount() >= promo.getMaxUses()) {
            throw new BadRequestException("El cupón promocional ha alcanzado el límite máximo de usos");
        }

        return promo;
    }
}
