package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.ReservationService;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationServiceRepository extends JpaRepository<ReservationService, ReservationService.Key> {
    List<ReservationService> findByReservationId(Long reservationId);
}
