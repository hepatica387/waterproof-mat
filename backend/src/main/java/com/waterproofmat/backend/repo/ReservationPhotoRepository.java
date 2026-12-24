package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.ReservationPhoto;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ReservationPhotoRepository extends JpaRepository<ReservationPhoto, Long> {
    List<ReservationPhoto> findByReservationIdOrderByCreatedAtAsc(Long reservationId);

    Optional<ReservationPhoto> findByIdAndReservationId(Long id, Long reservationId);
}
