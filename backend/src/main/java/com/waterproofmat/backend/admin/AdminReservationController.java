package com.waterproofmat.backend.admin;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api/admin/reservations")
public class AdminReservationController {
    public record ApproveRequest(@NotNull Long version, @NotNull LocalDateTime confirmedStart, BigDecimal quotedAmount) {}
    public record RejectRequest(@NotNull Long version, @NotNull @Size(min = 1, max = 500) String reason) {}
    public record AssignmentRequest(@NotNull Long version, @NotNull Long staffId) {}
    public record RescheduleRequest(@NotNull Long version, @NotNull LocalDateTime confirmedStart) {}
    private final AdminReservationService service;
    public AdminReservationController(AdminReservationService service) { this.service = service; }

    @GetMapping public PageResult<AdminReservationService.ReservationView> list(
        @RequestParam(required = false) String status, @RequestParam(required = false) Long staffId,
        @RequestParam(required = false) String stage, @RequestParam(required = false) String q,
        @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > 100) throw AdminReservationService.badRequest("Invalid page or size");
        return PageResult.from(service.list(status, staffId, stage, q, PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"))));
    }

    @GetMapping("/{id}") public AdminReservationService.DetailView detail(@PathVariable Long id) { return service.detail(id); }

    @GetMapping("/dashboard") public AdminReservationService.DashboardView dashboard() { return service.dashboard(); }

    @GetMapping("/calendar") public java.util.List<AdminReservationService.ReservationView> calendar(
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
        @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) { return service.calendar(start, end); }

    @PostMapping("/{id}/approve") public AdminReservationService.ReservationView approve(@PathVariable Long id,
        @Valid @RequestBody ApproveRequest request, Authentication auth) {
        return service.approve(id, request.version(), request.confirmedStart(), request.quotedAmount(), (Long) auth.getPrincipal());
    }

    @PostMapping("/{id}/reject") public AdminReservationService.ReservationView reject(@PathVariable Long id,
        @Valid @RequestBody RejectRequest request, Authentication auth) {
        return service.reject(id, request.version(), request.reason(), (Long) auth.getPrincipal());
    }

    @PutMapping("/{id}/assignment") public AdminReservationService.ReservationView assign(@PathVariable Long id,
        @Valid @RequestBody AssignmentRequest request, Authentication auth) {
        return service.assign(id, request.version(), request.staffId(), (Long) auth.getPrincipal());
    }

    @PutMapping("/{id}/schedule") public AdminReservationService.ReservationView reschedule(@PathVariable Long id,
        @Valid @RequestBody RescheduleRequest request, Authentication auth) {
        return service.reschedule(id, request.version(), request.confirmedStart(), (Long) auth.getPrincipal());
    }

    @PostMapping("/{id}/cancel") public AdminReservationService.ReservationView cancel(@PathVariable Long id,
        @Valid @RequestBody RejectRequest request, Authentication auth) {
        return service.cancel(id, request.version(), request.reason(), (Long) auth.getPrincipal());
    }
}
