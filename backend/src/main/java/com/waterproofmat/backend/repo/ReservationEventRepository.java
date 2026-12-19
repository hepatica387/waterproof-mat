package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.ReservationEvent;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationEventRepository extends JpaRepository<ReservationEvent, Long> {
    List<ReservationEvent> findByReservationIdOrderByCreatedAtAsc(Long reservationId);
}
