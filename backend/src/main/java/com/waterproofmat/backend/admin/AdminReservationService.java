package com.waterproofmat.backend.admin;

import com.waterproofmat.backend.domain.*;
import com.waterproofmat.backend.repo.*;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Subquery;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AdminReservationService {
    public record ReservationView(Long id, String publicRef, String customerOrCompanyName, String contactPhone,
        String contactEmail, String address, String addressDetail, boolean parkingAvailable, String inquiry,
        LocalDateTime confirmedStart, BigDecimal quotedAmount, String status, Long assignedStaffId,
        List<String> services, Long version, LocalDateTime createdAt, LocalDateTime updatedAt) {}
    public record EventView(Long id, String eventType, String fromStatus, String toStatus,
        Long actorUserId, String memo, LocalDateTime createdAt) {}
    public record DetailView(ReservationView reservation, List<EventView> events) {}
    public record DashboardView(long totalReservations, long requested, long assignmentWaiting,
        long completed, BigDecimal activeQuotedAmount) {}

    private final ReservationRepository reservations;
    private final ReservationServiceRepository reservationServices;
    private final ReservationEventRepository events;
    private final UserRepository users;

    public AdminReservationService(ReservationRepository reservations, ReservationServiceRepository reservationServices,
                                   ReservationEventRepository events, UserRepository users) {
        this.reservations = reservations; this.reservationServices = reservationServices; this.events = events; this.users = users;
    }

    @Transactional(readOnly = true)
    public Page<ReservationView> list(String status, Long staffId, String stage, String search, Pageable pageable) {
        if (stage != null && !List.of("waiting", "progress", "completed").contains(stage))
            throw badRequest("Invalid reservation stage");
        if (search != null && search.length() > 100) throw badRequest("Search is too long");
        Specification<Reservation> filter = (root, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            if (status != null && !status.isBlank()) conditions.add(cb.equal(root.get("status"), status));
            if (staffId != null) conditions.add(cb.equal(root.get("assignedStaffId"), staffId));
            if ("waiting".equals(stage)) conditions.add(root.get("status").in("REQUESTED", "APPROVED"));
            if ("progress".equals(stage)) conditions.add(root.get("status").in("ASSIGNED", "IN_PROGRESS"));
            if ("completed".equals(stage)) conditions.add(cb.equal(root.get("status"), "COMPLETED"));
            if (search != null && !search.isBlank()) {
                String term = "%" + search.trim().toLowerCase().replace("\\", "\\\\")
                    .replace("%", "\\%").replace("_", "\\_") + "%";
                Subquery<Long> serviceMatch = query.subquery(Long.class);
                var selected = serviceMatch.from(ReservationService.class);
                serviceMatch.select(selected.get("reservationId")).where(
                    cb.equal(selected.get("reservationId"), root.get("id")),
                    cb.like(cb.lower(selected.get("serviceNameSnapshot")), term, '\\'));
                conditions.add(cb.or(
                    cb.like(cb.lower(root.get("customerOrCompanyName")), term, '\\'),
                    cb.like(cb.lower(root.get("address")), term, '\\'),
                    cb.like(cb.lower(root.get("publicRef")), term, '\\'),
                    cb.exists(serviceMatch)));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
        return reservations.findAll(filter, pageable).map(this::view);
    }

    @Transactional(readOnly = true)
    public DetailView detail(Long id) {
        Reservation reservation = get(id);
        return new DetailView(view(reservation), events.findByReservationIdOrderByCreatedAtAsc(id).stream()
            .map(event -> new EventView(event.id, event.eventType, event.fromStatus, event.toStatus,
                event.actorUserId, event.memo, event.createdAt)).toList());
    }

    @Transactional(readOnly = true)
    public DashboardView dashboard() {
        return new DashboardView(reservations.count(), reservations.countByStatus("REQUESTED"),
            reservations.countByStatus("APPROVED"), reservations.countByStatus("COMPLETED"),
            reservations.sumActiveQuotedAmount());
    }

    @Transactional(readOnly = true)
    public List<ReservationView> calendar(LocalDateTime start, LocalDateTime end) {
        if (start == null || end == null || !end.isAfter(start) || end.isAfter(start.plusDays(45)))
            throw badRequest("Calendar range must be greater than zero and no longer than 45 days");
        return reservations.findByConfirmedStartGreaterThanEqualAndConfirmedStartLessThanOrderByConfirmedStartAsc(start, end)
            .stream().filter(r -> !"REJECTED".equals(r.status) && !"CANCELLED".equals(r.status))
            .map(this::view).toList();
    }

    @Transactional
    public ReservationView approve(Long id, Long version, LocalDateTime start, BigDecimal amount, Long adminId) {
        Reservation reservation = get(id);
        checkVersion(reservation, version);
        if (!"REQUESTED".equals(reservation.status)) throw conflict("Only requested reservations can be approved");
        if (start == null) throw badRequest("Confirmed start is required");
        if (amount != null && amount.signum() < 0) throw badRequest("Quoted amount cannot be negative");
        String before = reservation.status;
        reservation.confirmedStart = start;
        reservation.quotedAmount = amount;
        reservation.status = "APPROVED";
        event(reservation.id, adminId, "APPROVED", before, reservation.status, null);
        reservations.flush();
        return view(reservation);
    }

    @Transactional
    public ReservationView reject(Long id, Long version, String reason, Long adminId) {
        Reservation reservation = get(id);
        checkVersion(reservation, version);
        if (!"REQUESTED".equals(reservation.status)) throw conflict("Only requested reservations can be rejected");
        if (reason == null || reason.isBlank()) throw badRequest("Rejection reason is required");
        String before = reservation.status;
        reservation.status = "REJECTED";
        event(reservation.id, adminId, "REJECTED", before, reservation.status, reason.trim());
        reservations.flush();
        return view(reservation);
    }

    @Transactional
    public ReservationView assign(Long id, Long version, Long staffId, Long adminId) {
        Reservation reservation = get(id);
        checkVersion(reservation, version);
        if (!"APPROVED".equals(reservation.status) && !"ASSIGNED".equals(reservation.status))
            throw conflict("Only approved or assigned reservations can be assigned");
        if (reservation.confirmedStart == null) throw conflict("Confirmed start is required before assignment");
        UserAccount staff = users.findById(staffId).orElseThrow(() -> badRequest("Staff not found"));
        if (!"STAFF".equals(staff.role) || !"ACTIVE".equals(staff.status)) throw badRequest("Active staff account is required");
        String before = reservation.status;
        reservation.assignedStaffId = staffId;
        reservation.status = "ASSIGNED";
        event(reservation.id, adminId, before.equals("ASSIGNED") ? "REASSIGNED" : "ASSIGNED", before, reservation.status, null);
        reservations.flush();
        return view(reservation);
    }

    @Transactional
    public ReservationView reschedule(Long id, Long version, LocalDateTime start, Long adminId) {
        Reservation reservation = get(id);
        checkVersion(reservation, version);
        if (!"APPROVED".equals(reservation.status) && !"ASSIGNED".equals(reservation.status))
            throw conflict("Only approved or assigned reservations can be rescheduled");
        if (start == null) throw badRequest("Confirmed start is required");
        reservation.confirmedStart = start;
        event(id, adminId, "RESCHEDULED", reservation.status, reservation.status, null);
        reservations.flush();
        return view(reservation);
    }

    @Transactional
    public ReservationView cancel(Long id, Long version, String reason, Long adminId) {
        Reservation reservation = get(id);
        checkVersion(reservation, version);
        if (!List.of("REQUESTED", "APPROVED", "ASSIGNED").contains(reservation.status))
            throw conflict("Reservation cannot be cancelled in its current state");
        if (reason == null || reason.isBlank()) throw badRequest("Cancellation reason is required");
        String before = reservation.status;
        reservation.status = "CANCELLED";
        event(id, adminId, "CANCELLED", before, reservation.status, reason.trim());
        reservations.flush();
        return view(reservation);
    }

    public Reservation get(Long id) {
        return reservations.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Reservation not found"));
    }

    private ReservationView view(Reservation r) {
        List<String> services = reservationServices.findByReservationId(r.id).stream().map(s -> s.serviceNameSnapshot).toList();
        return new ReservationView(r.id, r.publicRef, r.customerOrCompanyName, r.contactPhone, r.contactEmail,
            r.address, r.addressDetail, r.parkingAvailable, r.inquiry, r.confirmedStart, r.quotedAmount,
            r.status, r.assignedStaffId, services, r.version, r.createdAt, r.updatedAt);
    }

    private void checkVersion(Reservation r, Long expected) {
        if (expected == null) throw badRequest("Reservation version is required");
        if (!expected.equals(r.version)) throw conflict("Reservation changed; reload before updating");
    }

    private void event(Long reservationId, Long actorId, String type, String from, String to, String memo) {
        ReservationEvent event = new ReservationEvent();
        event.reservationId = reservationId; event.actorUserId = actorId; event.actorType = "ADMIN";
        event.eventType = type; event.fromStatus = from; event.toStatus = to; event.memo = memo;
        events.save(event);
    }

    static ResponseStatusException conflict(String message) { return new ResponseStatusException(HttpStatus.CONFLICT, message); }
    static ResponseStatusException badRequest(String message) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, message); }
}
