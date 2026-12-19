package com.waterproofmat.backend.admin;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.Settlement;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.SettlementRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/admin/settlements")
public class AdminSettlementController {
    public record SettleRequest(@NotNull Long reservationId, @NotNull @DecimalMin("0.00") BigDecimal amount) {}
    public record SettlementView(Long reservationId, String publicRef, String customerOrCompanyName,
        Long staffId, LocalDateTime confirmedStart, BigDecimal amount, LocalDateTime settledAt) {}

    private final ReservationRepository reservations;
    private final SettlementRepository settlements;
    public AdminSettlementController(ReservationRepository reservations, SettlementRepository settlements) {
        this.reservations = reservations; this.settlements = settlements;
    }

    @GetMapping @Transactional(readOnly = true)
    public PageResult<SettlementView> list(@RequestParam(required = false) Long staffId,
                                     @RequestParam(defaultValue = "0") int page,
                                     @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > 100) throw AdminReservationService.badRequest("Invalid page or size");
        PageRequest pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "confirmedStart"));
        Page<Reservation> rows = staffId == null ? reservations.findByStatus("COMPLETED", pageable)
            : reservations.findByStatusAndAssignedStaffId("COMPLETED", staffId, pageable);
        return PageResult.from(rows.map(r -> view(r, settlements.findByReservationId(r.id).orElse(null))));
    }

    @PostMapping @ResponseStatus(HttpStatus.CREATED) @Transactional
    public SettlementView settle(@Valid @RequestBody SettleRequest request, Authentication auth) {
        Reservation reservation = reservations.findById(request.reservationId())
            .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
        if (!"COMPLETED".equals(reservation.status) || reservation.assignedStaffId == null)
            throw AdminReservationService.conflict("Only completed assigned reservations can be settled");
        if (settlements.existsByReservationId(reservation.id)) throw AdminReservationService.conflict("Reservation already settled");
        Settlement settlement = new Settlement();
        settlement.reservationId = reservation.id; settlement.staffUserId = reservation.assignedStaffId;
        settlement.amount = request.amount(); settlement.settledAt = LocalDateTime.now(java.time.Clock.systemUTC());
        settlement.settledByAdminId = (Long) auth.getPrincipal();
        settlements.saveAndFlush(settlement);
        return view(reservation, settlement);
    }

    private static SettlementView view(Reservation reservation, Settlement settlement) {
        return new SettlementView(reservation.id, reservation.publicRef, reservation.customerOrCompanyName,
            reservation.assignedStaffId, reservation.confirmedStart,
            settlement == null ? null : settlement.amount, settlement == null ? null : settlement.settledAt);
    }
}
