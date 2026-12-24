package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.ReservationEvent;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationEventRepository extends JpaRepository<ReservationEvent, Long> {
    List<ReservationEvent> findByReservationIdOrderByCreatedAtAsc(Long reservationId);
    Optional<ReservationEvent> findFirstByReservationIdAndEventTypeOrderByIdDesc(Long reservationId, String eventType);
}
