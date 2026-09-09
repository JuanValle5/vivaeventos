package com.vivaeventos.ticket.repository;

import com.vivaeventos.ticket.entity.Ticket;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface TicketRepository extends JpaRepository<Ticket, Long> {
    List<Ticket> findByOrderId(Long orderId);
    List<Ticket> findByBuyerEmail(String buyerEmail);
    List<Ticket> findByEventId(Long eventId);
    long countByEventIdAndStatus(Long eventId, Ticket.TicketStatus status);
}
