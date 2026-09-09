package com.vivaeventos.order.repository;

import com.vivaeventos.order.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByBuyerId(Long buyerId);
    List<Order> findByEventId(Long eventId);
    List<Order> findByStatusAndExpiresAtBefore(Order.OrderStatus status, LocalDateTime time);
}
