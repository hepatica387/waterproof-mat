package com.waterproofmat.backend.staff;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.StaffProfile;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.ReservationServiceRepository;
import com.waterproofmat.backend.repo.ReservationPhotoRepository;
import com.waterproofmat.backend.repo.ReservationEventRepository;
import com.waterproofmat.backend.repo.StaffProfileRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.multipart.MultipartFile;
import static org.springframework.http.HttpStatus.NOT_FOUND;

@RestController
@RequestMapping("/api/staff/schedule")
public class StaffScheduleController {
    public record JobView(Long id, String publicRef, String customerName, String phone,
        String address, String addressDetail, boolean parkingAvailable,
        LocalDateTime confirmedStart, String status, List<String> services,
        String completionMemo, List<Long> photoIds) {}
    public record ScheduleView(String name, String position, List<JobView> jobs) {}

    private final StaffProfileRepository profiles;
    private final ReservationRepository reservations;
    private final ReservationServiceRepository services;
    private final ReservationPhotoRepository photos;
    private final ReservationEventRepository events;
    private final StaffCompletionService completion;

    public StaffScheduleController(StaffProfileRepository profiles,
        ReservationRepository reservations, ReservationServiceRepository services,
        ReservationPhotoRepository photos, ReservationEventRepository events, StaffCompletionService completion) {
        this.profiles = profiles;
        this.reservations = reservations; this.services = services;
        this.photos = photos; this.events = events; this.completion = completion;
    }

    @GetMapping("/{code}")
    @Transactional(readOnly = true)
    public ResponseEntity<ScheduleView> schedule(@PathVariable String code) {
        Long staffId = completion.staffId(code);
        StaffProfile profile = profiles.findById(staffId)
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        List<JobView> jobs = reservations.findByAssignedStaffIdAndStatusInOrderByConfirmedStartAsc(
            staffId, List.of("ASSIGNED", "IN_PROGRESS", "COMPLETED")).stream().map(this::view).toList();
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .header("Referrer-Policy", "no-referrer")
            .body(new ScheduleView(profile.name, profile.position, jobs));
    }

    @PostMapping(value = "/{code}/jobs/{jobId}/complete", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public JobView complete(@PathVariable String code, @PathVariable Long jobId,
        @RequestParam(value = "memo", required = false) String memo,
        @RequestParam("photos") List<MultipartFile> uploads) {
        return view(completion.complete(code, jobId, memo, uploads));
    }

    @GetMapping("/{code}/jobs/{jobId}/photos/{photoId}")
    public ResponseEntity<byte[]> photo(@PathVariable String code, @PathVariable Long jobId, @PathVariable Long photoId) {
        Long staffId = completion.staffId(code);
        reservations.findById(jobId).filter(job -> staffId.equals(job.assignedStaffId))
            .orElseThrow(() -> new ResponseStatusException(NOT_FOUND));
        var data = completion.readPhoto(jobId, photoId);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
            .contentType(MediaType.parseMediaType(data.contentType())).body(data.bytes());
    }

    private JobView view(Reservation job) {
        List<String> names = services.findByReservationId(job.id).stream()
            .map(service -> service.serviceNameSnapshot).toList();
        return new JobView(job.id, job.publicRef, job.customerOrCompanyName, job.contactPhone,
            job.address, job.addressDetail, job.parkingAvailable, job.confirmedStart,
            job.status, names,
            events.findFirstByReservationIdAndEventTypeOrderByIdDesc(job.id, "COMPLETED")
                .map(event -> event.memo).orElse(null),
            photos.findByReservationIdOrderByCreatedAtAsc(job.id).stream().map(photo -> photo.id).toList());
    }
}
