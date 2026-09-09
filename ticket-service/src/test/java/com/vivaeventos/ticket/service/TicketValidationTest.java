package com.vivaeventos.ticket.service;

import com.vivaeventos.common.security.JwtUtils;
import com.vivaeventos.ticket.dto.ValidateTicketRequest;
import com.vivaeventos.ticket.dto.ValidateTicketResponse;
import com.vivaeventos.ticket.entity.Ticket;
import com.vivaeventos.ticket.repository.TicketRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.amqp.rabbit.core.RabbitTemplate;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TicketValidationTest {

    @Mock
    private TicketRepository ticketRepository;

    @Mock
    private QrCodeGeneratorService qrCodeGeneratorService;

    @Mock
    private RabbitTemplate rabbitTemplate;

    @Spy
    private JwtUtils jwtUtils = new JwtUtils();

    @InjectMocks
    private TicketService ticketService;

    private String validQrToken;
    private Ticket activeTicket;

    @BeforeEach
    void setUp() {
        activeTicket = Ticket.builder()
                .id(100L)
                .orderId(1L)
                .eventId(10L)
                .buyerEmail("cliente@gmail.com")
                .buyerName("Juan Comprador")
                .tierName("VIP")
                .unitPrice(new BigDecimal("150000"))
                .status(Ticket.TicketStatus.ACTIVE)
                .build();

        validQrToken = jwtUtils.generateTicketToken(100L, 10L, 1L, "VIP");
    }

    @Test
    @DisplayName("Debe permitir el acceso exitosamente en el primer escaneo del QR")
    void testFirstScan_Success() {
        when(ticketRepository.findById(100L)).thenReturn(Optional.of(activeTicket));
        when(ticketRepository.save(any(Ticket.class))).thenAnswer(i -> i.getArgument(0));

        ValidateTicketRequest request = ValidateTicketRequest.builder()
                .qrToken(validQrToken)
                .gateLocation("Puerta 1")
                .staffId("logistica@vivaeventos.com")
                .build();

        ValidateTicketResponse response = ticketService.validateAccess(request);

        assertTrue(response.isValid());
        assertEquals("APPROVED", response.getStatus());
        assertEquals("Juan Comprador", response.getBuyerName());
    }

    @Test
    @DisplayName("Debe detectar y rechazar el intento de re-ingreso o reventa si la boleta ya fue usada")
    void testSecondScan_FraudDetection() {
        activeTicket.setStatus(Ticket.TicketStatus.USED);
        activeTicket.setScannedAt(LocalDateTime.now().minusMinutes(5));
        activeTicket.setGateLocation("Puerta 1");

        when(ticketRepository.findById(100L)).thenReturn(Optional.of(activeTicket));

        ValidateTicketRequest request = ValidateTicketRequest.builder()
                .qrToken(validQrToken)
                .gateLocation("Puerta 2")
                .staffId("logistica@vivaeventos.com")
                .build();

        ValidateTicketResponse response = ticketService.validateAccess(request);

        assertFalse(response.isValid());
        assertEquals("ALREADY_USED", response.getStatus());
        assertTrue(response.getMessage().contains("ALERTA DE FRAUDE"));
    }

    @Test
    @DisplayName("Debe denegar el acceso inmediatamente si el código QR es falso o adulterado")
    void testInvalidQrSignature_Denied() {
        String forgedToken = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMDAifQ.invalidSignature";

        ValidateTicketRequest request = ValidateTicketRequest.builder()
                .qrToken(forgedToken)
                .gateLocation("Puerta 1")
                .staffId("logistica@vivaeventos.com")
                .build();

        ValidateTicketResponse response = ticketService.validateAccess(request);

        assertFalse(response.isValid());
        assertEquals("INVALID_SIGNATURE", response.getStatus());
    }
}
