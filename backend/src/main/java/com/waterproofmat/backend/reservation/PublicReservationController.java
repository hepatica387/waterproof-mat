package com.waterproofmat.backend.reservation;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.ReservationEvent;
import com.waterproofmat.backend.domain.ReservationService;
import com.waterproofmat.backend.domain.ServiceOption;
import com.waterproofmat.backend.repo.ReservationEventRepository;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.ReservationServiceRepository;
import com.waterproofmat.backend.repo.ServiceOptionRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDateTime;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/reservations")
public class PublicReservationController {
    public record CreateRequest(
            @NotBlank @Size(max = 120) String customerName,
            @NotBlank @Size(max = 30) String phone,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(max = 255) String address,
            @NotEmpty @Size(max = 10) List<@NotBlank String> services,
            @NotNull Boolean parkingAvailable,
            @Size(max = 2000) String inquiry,
            @AssertTrue boolean privacyConsent) {
    }

    public record Receipt(String publicRef, String status) {
    }

    public record ActivityItem(String customerName, String service, LocalDateTime createdAt,
            LocalDateTime confirmedStart) {
    }

    private final ReservationRepository reservations;
    private final ReservationServiceRepository selectedServices;
    private final ServiceOptionRepository serviceOptions;
    private final ReservationEventRepository events;

    public PublicReservationController(ReservationRepository reservations,
            ReservationServiceRepository selectedServices, ServiceOptionRepository serviceOptions,
            ReservationEventRepository events) {
        this.reservations = reservations;
        this.selectedServices = selectedServices;
        this.serviceOptions = serviceOptions;
        this.events = events;
    }

    @GetMapping("/activity")
    @Transactional(readOnly = true)
    public ResponseEntity<List<ActivityItem>> activity() {
        var page = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt", "id"));
        List<ActivityItem> items = reservations
                .findAll((root, query, cb) -> root.get("status")
                        .in("REQUESTED", "APPROVED", "ASSIGNED", "IN_PROGRESS", "COMPLETED"), page)
                .stream().map(reservation -> {
                    String name = reservation.customerOrCompanyName;
                    String maskedName = name.substring(0, name.offsetByCodePoints(0, 1)) + "**";
                    String service = selectedServices.findByReservationId(reservation.id).stream()
                            .findFirst().map(item -> item.serviceNameSnapshot).orElse("서비스 예약");
                    return new ActivityItem(maskedName, service, reservation.createdAt, reservation.confirmedStart);
                }).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(items);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public Receipt create(@Valid @RequestBody CreateRequest request) {
        var names = new LinkedHashSet<>(request.services());
        if (names.size() != request.services().size())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Duplicate services");
        List<ServiceOption> options = serviceOptions.findByNameInAndActiveTrue(names);
        if (options.size() != names.size())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Unknown or inactive service");
        Reservation reservation = new Reservation();
        reservation.publicRef = "WM-" + UUID.randomUUID().toString().replace("-", "").substring(0, 20).toUpperCase();
        reservation.customerOrCompanyName = request.customerName().trim();
        reservation.contactPhone = request.phone().trim();
        reservation.contactEmail = request.email().trim();
        reservation.address = request.address().trim();
        reservation.parkingAvailable = request.parkingAvailable();
        reservation.inquiry = request.inquiry() == null || request.inquiry().isBlank() ? null
                : request.inquiry().trim();
        reservation.privacyPolicyVersion = "reservation-v1-1year";
        reservation.privacyConsentedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        reservations.saveAndFlush(reservation);
        for (ServiceOption option : options) {
            ReservationService selection = new ReservationService();
            selection.reservationId = reservation.id;
            selection.serviceId = option.id;
            selection.serviceNameSnapshot = option.name;
            selectedServices.save(selection);
        }
        ReservationEvent event = new ReservationEvent();
        event.reservationId = reservation.id;
        event.actorType = "CUSTOMER";
        event.eventType = "REQUESTED";
        event.toStatus = "REQUESTED";
        events.save(event);
        return new Receipt(reservation.publicRef, reservation.status);
    }
}
