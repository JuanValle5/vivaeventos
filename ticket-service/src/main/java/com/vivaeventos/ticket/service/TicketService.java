package com.vivaeventos.ticket.service;

import com.vivaeventos.common.event.OrderConfirmedEvent;
import com.vivaeventos.common.event.TicketsGeneratedEvent;
import com.vivaeventos.common.exception.ResourceNotFoundException;
import com.vivaeventos.common.security.JwtUtils;
import com.vivaeventos.ticket.dto.ValidateTicketRequest;
import com.vivaeventos.ticket.dto.ValidateTicketResponse;
import com.vivaeventos.ticket.entity.Ticket;
import com.vivaeventos.ticket.messaging.TicketRabbitMQConfig;
import com.vivaeventos.ticket.repository.TicketRepository;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class TicketService {

    private final TicketRepository ticketRepository;
    private final QrCodeGeneratorService qrCodeGeneratorService;
    private final JwtUtils jwtUtils;
    private final RabbitTemplate rabbitTemplate;

    @Transactional
    public void generateTicketsForOrder(OrderConfirmedEvent event) {
        log.info("Iniciando emisión de boletas para orden {} del evento {}", event.getOrderId(), event.getEventName());

        List<Ticket> savedTickets = new ArrayList<>();
        List<TicketsGeneratedEvent.GeneratedTicketInfo> ticketInfos = new ArrayList<>();

        for (OrderConfirmedEvent.OrderItemDto item : event.getItems()) {
            for (int i = 0; i < item.getQuantity(); i++) {
                // 1. Guardar ticket preliminar para obtener ID autoincremental
                Ticket ticket = Ticket.builder()
                        .orderId(event.getOrderId())
                        .eventId(event.getEventId())
                        .buyerEmail(event.getBuyerEmail())
                        .buyerName(event.getBuyerName())
                        .tierName(item.getTierName())
                        .unitPrice(item.getUnitPrice())
                        .qrCodeToken("")
                        .status(Ticket.TicketStatus.ACTIVE)
                        .build();

                Ticket persisted = ticketRepository.save(ticket);

                // 2. Generar Token JWT criptográficamente firmado para el QR
                String qrToken = jwtUtils.generateTicketToken(
                        persisted.getId(), event.getEventId(), event.getOrderId(), item.getTierName());

                // 3. Generar imagen del QR en Base64
                String qrImageBase64 = qrCodeGeneratorService.generateQrBase64(qrToken, 250, 250);

                persisted.setQrCodeToken(qrToken);
                persisted.setQrCodeImageBase64(qrImageBase64);
                savedTickets.add(ticketRepository.save(persisted));

                ticketInfos.add(TicketsGeneratedEvent.GeneratedTicketInfo.builder()
                        .ticketId(persisted.getId())
                        .tierName(persisted.getTierName())
                        .qrCode(qrToken)
                        .qrCodeImageBase64(qrImageBase64)
                        .build());
            }
        }

        log.info("Total de {} boletas emitidas para orden {}", savedTickets.size(), event.getOrderId());

        // 4. Publicar evento a RabbitMQ para notification-service
        TicketsGeneratedEvent notifEvent = TicketsGeneratedEvent.builder()
                .orderId(event.getOrderId())
                .eventId(event.getEventId())
                .eventName(event.getEventName())
                .buyerName(event.getBuyerName())
                .buyerEmail(event.getBuyerEmail())
                .tickets(ticketInfos)
                .build();

        rabbitTemplate.convertAndSend(TicketRabbitMQConfig.EXCHANGE, TicketRabbitMQConfig.ROUTING_TICKET_GENERATED, notifEvent);
        log.info("Evento TicketsGeneratedEvent emitido para orden {}", event.getOrderId());
    }

    @Transactional
    public ValidateTicketResponse validateAccess(ValidateTicketRequest request) {
        // Paso 1: Validación Criptográfica de la firma del JWT (tolerante a modo offline en puerta)
        if (!jwtUtils.isTokenValid(request.getQrToken())) {
            log.warn("Intento de acceso con QR adulterado o firma inválida");
            return ValidateTicketResponse.builder()
                    .valid(false)
                    .status("INVALID_SIGNATURE")
                    .message("ACCESO DENEGADO: Boleta no válida, falsa o adulterada.")
                    .build();
        }

        Claims claims = jwtUtils.extractClaims(request.getQrToken());
        Long ticketId = Long.parseLong(claims.getSubject());
        Long eventId = claims.get("eventId", Long.class);
        String tierName = claims.get("tier", String.class);

        // Paso 2: Verificación de estado y prevención de doble ingreso (Antifraude / Antireventa)
        Ticket ticket = ticketRepository.findById(ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Boleta no encontrada en sistema"));

        if (ticket.getStatus() == Ticket.TicketStatus.USED) {
            log.warn("Alerta de fraude: Boleta {} ya utilizada previamente el {} en {}", ticketId, ticket.getScannedAt(), ticket.getGateLocation());
            return ValidateTicketResponse.builder()
                    .valid(false)
                    .status("ALREADY_USED")
                    .message("ALERTA DE FRAUDE: Esta boleta ya fue utilizada el " + ticket.getScannedAt() + " en " + ticket.getGateLocation())
                    .ticketId(ticketId)
                    .eventId(eventId)
                    .tierName(tierName)
                    .buyerName(ticket.getBuyerName())
                    .scannedAt(ticket.getScannedAt())
                    .gateLocation(ticket.getGateLocation())
                    .build();
        }

        if (ticket.getStatus() == Ticket.TicketStatus.CANCELLED) {
            return ValidateTicketResponse.builder()
                    .valid(false)
                    .status("CANCELLED")
                    .message("ACCESO DENEGADO: Boleta cancelada o reembolsada.")
                    .ticketId(ticketId)
                    .build();
        }

        // Paso 3: Aprobación y registro inmediato del ingreso
        LocalDateTime now = LocalDateTime.now();
        ticket.setStatus(Ticket.TicketStatus.USED);
        ticket.setScannedAt(now);
        ticket.setScannedBy(request.getStaffId() != null ? request.getStaffId() : "Puerta Principal");
        ticket.setGateLocation(request.getGateLocation() != null ? request.getGateLocation() : "General");
        ticketRepository.save(ticket);

        log.info("Acceso autorizado para boleta {} (Comprador: {}, Localidad: {})", ticketId, ticket.getBuyerName(), ticket.getTierName());

        return ValidateTicketResponse.builder()
                .valid(true)
                .status("APPROVED")
                .message("ACCESO PERMITIDO - ¡Bienvenido a VivaEventos!")
                .ticketId(ticketId)
                .eventId(eventId)
                .tierName(tierName)
                .buyerName(ticket.getBuyerName())
                .scannedAt(now)
                .gateLocation(ticket.getGateLocation())
                .build();
    }

    public List<Ticket> getTicketsByBuyer(String email) {
        return ticketRepository.findByBuyerEmail(email);
    }

    public List<Ticket> getTicketsByOrder(Long orderId) {
        return ticketRepository.findByOrderId(orderId);
    }
}
