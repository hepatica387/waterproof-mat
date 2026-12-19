package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.Settlement;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SettlementRepository extends JpaRepository<Settlement, Long> {
    Optional<Settlement> findByReservationId(Long reservationId);
    boolean existsByReservationId(Long reservationId);
}
