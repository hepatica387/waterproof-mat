package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.Reservation;
import java.util.Collection;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

public interface ReservationRepository extends JpaRepository<Reservation, Long>, JpaSpecificationExecutor<Reservation> {
    Page<Reservation> findByStatus(String status, Pageable pageable);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select r from Reservation r where r.id = :id")
    Optional<Reservation> findLockedById(Long id);
    Page<Reservation> findByStatusAndAssignedStaffId(String status, Long staffId, Pageable pageable);
    List<Reservation> findByAssignedStaffIdAndStatusInOrderByConfirmedStartAsc(Long staffId, Collection<String> statuses);
    boolean existsByAssignedStaffIdAndStatusIn(Long staffId, Collection<String> statuses);
    long countByStatus(String status);
    List<Reservation> findByConfirmedStartGreaterThanEqualAndConfirmedStartLessThanOrderByConfirmedStartAsc(
        LocalDateTime start, LocalDateTime end);
    @Query("select coalesce(sum(r.quotedAmount), 0) from Reservation r where r.status <> 'REJECTED' and r.status <> 'CANCELLED'")
    BigDecimal sumActiveQuotedAmount();
}
