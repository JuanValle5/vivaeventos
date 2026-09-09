package com.vivaeventos.event.repository;

import com.vivaeventos.event.entity.Promotion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PromotionRepository extends JpaRepository<Promotion, Long> {
    Optional<Promotion> findByEventIdAndCodeIgnoreCase(Long eventId, String code);
    Optional<Promotion> findByCodeIgnoreCase(String code);
}
