package com.waterproofmat.backend.staff;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.StaffScheduleLink;
import com.waterproofmat.backend.domain.StaffProfile;
import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.ReservationServiceRepository;
import com.waterproofmat.backend.repo.StaffProfileRepository;
import com.waterproofmat.backend.repo.StaffScheduleLinkRepository;
import com.waterproofmat.backend.repo.UserRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@RestController
@RequestMapping("/api/staff/schedule")
public class StaffScheduleController {
    public record JobView(Long id, String publicRef, String customerName, String phone,
        String address, String addressDetail, boolean parkingAvailable,
        LocalDateTime confirmedStart, String status, List<String> services) {}
    public record ScheduleView(String name, String position, List<JobView> jobs) {}

    private final StaffScheduleLinkRepository links;
    private final StaffProfileRepository profiles;
    private final UserRepository users;
    private final ReservationRepository reservations;
    private final ReservationServiceRepository services;

    public StaffScheduleController(StaffScheduleLinkRepository links, StaffProfileRepository profiles,
        UserRepository users, ReservationRepository reservations, ReservationServiceRepository services) {
        this.links = links; this.profiles = profiles; this.users = users;
        this.reservations = reservations; this.services = services;
    }

    @GetMapping("/{code}")
    @Transactional(readOnly = true)
    public ResponseEntity<ScheduleView> schedule(@PathVariable String code) {
        if (!code.matches("ST-[0-9A-F]{16}([0-9A-F]{16})?")) throw new ResponseStatusException(NOT_FOUND);
        StaffScheduleLink link = links.findByEmployeeCodeAndActiveTrue(code)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        UserAccount user = users.findById(link.staffUserId)
            .filter(account -> "STAFF".equals(account.role) && "ACTIVE".equals(account.status))
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        StaffProfile profile = profiles.findById(user.id)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        List<JobView> jobs = reservations.findByAssignedStaffIdAndStatusInOrderByConfirmedStartAsc(
            user.id, List.of("ASSIGNED", "IN_PROGRESS", "COMPLETED")).stream().map(this::view).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .header("Referrer-Policy", "no-referrer")
            .body(new ScheduleView(profile.name, profile.position, jobs));
    }

    private JobView view(Reservation job) {
        List<String> names = services.findByReservationId(job.id).stream()
            .map(service -> service.serviceNameSnapshot).toList();
        return new JobView(job.id, job.publicRef, job.customerOrCompanyName, job.contactPhone,
            job.address, job.addressDetail, job.parkingAvailable, job.confirmedStart,
            job.status, names);
    }
}
