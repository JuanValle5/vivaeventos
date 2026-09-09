package com.vivaeventos.event.repository;

import com.vivaeventos.event.entity.EventAuditLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EventAuditLogRepository extends JpaRepository<EventAuditLog, Long> {
    List<EventAuditLog> findByEventIdOrderByTimestampDesc(Long eventId);
}
