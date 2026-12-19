package com.waterproofmat.backend.admin;

import com.waterproofmat.backend.domain.StaffProfile;
import com.waterproofmat.backend.domain.StaffScheduleLink;
import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.*;
import com.waterproofmat.backend.security.SessionService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.List;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController @RequestMapping("/api/admin/staff")
public class AdminStaffController {
    public record CreateStaffRequest(@NotBlank @Size(max = 80) String name,
        @NotBlank @Size(max = 30) String phone, @NotBlank @Size(max = 80) String position) {}
    public record StaffView(Long id, String status, String name, String phone,
        String position, String employeeCode, boolean linkActive) {}
    public record StatusRequest(@NotBlank String status) {}
    public record LinkView(Long staffId, String employeeCode, boolean active, String path) {}

    private final UserRepository users;
    private final StaffProfileRepository profiles;
    private final StaffScheduleLinkRepository links;
    private final ReservationRepository reservations;
    private final PasswordEncoder passwords;
    private static final SecureRandom RANDOM = new SecureRandom();

    public AdminStaffController(UserRepository users, StaffProfileRepository profiles,
                                StaffScheduleLinkRepository links, ReservationRepository reservations, PasswordEncoder passwords) {
        this.users = users; this.profiles = profiles; this.links = links; this.reservations = reservations; this.passwords = passwords;
    }

    @GetMapping @Transactional(readOnly = true)
    public PageResult<StaffView> list(@RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        if (page < 0 || size < 1 || size > 100) throw AdminReservationService.badRequest("Invalid page or size");
        return PageResult.from(users.findByRole("STAFF", PageRequest.of(page, size, Sort.by("id"))).map(this::view));
    }

    @PostMapping @ResponseStatus(HttpStatus.CREATED) @Transactional
    public StaffView create(@Valid @RequestBody CreateStaffRequest request, Authentication auth) {
        String code = newStaffCode();
        UserAccount user = new UserAccount();
        user.loginId = "staff-" + code;
        byte[] passwordBytes = new byte[32];
        RANDOM.nextBytes(passwordBytes);
        user.passwordHash = passwords.encode(Base64.getUrlEncoder().withoutPadding().encodeToString(passwordBytes));
        user.role = "STAFF";
        users.saveAndFlush(user);
        StaffProfile profile = new StaffProfile();
        profile.userId = user.id; profile.name = request.name().trim();
        profile.phone = request.phone().trim(); profile.position = request.position().trim();
        profiles.save(profile);
        StaffScheduleLink link = new StaffScheduleLink();
        link.staffUserId = user.id; link.employeeCode = code;
        link.createdByAdminId = (Long) auth.getPrincipal();
        links.saveAndFlush(link);
        return view(user);
    }

    @PatchMapping("/{id}/status") @Transactional
    public StaffView changeStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        UserAccount staff = getStaff(id);
        if (!"ACTIVE".equals(request.status()) && !"DISABLED".equals(request.status()))
            throw AdminReservationService.badRequest("Status must be ACTIVE or DISABLED");
        if ("DISABLED".equals(request.status()) && reservations.existsByAssignedStaffIdAndStatusIn(id, List.of("ASSIGNED", "IN_PROGRESS")))
            throw AdminReservationService.conflict("Reassign active jobs before disabling staff");
        staff.status = request.status();
        if ("DISABLED".equals(staff.status)) links.findByStaffUserId(id).ifPresent(link -> {
            link.active = false; link.revokedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        });
        return view(staff);
    }

    @PostMapping("/{id}/schedule-link") @Transactional
    public LinkView issueLink(@PathVariable Long id, Authentication auth) {
        UserAccount staff = getStaff(id);
        if (!"ACTIVE".equals(staff.status)) throw AdminReservationService.conflict("Staff account is disabled");
        StaffScheduleLink link = links.findByStaffUserId(id).orElseGet(StaffScheduleLink::new);
        if (link.id == null) { link.staffUserId = id; link.createdByAdminId = (Long) auth.getPrincipal(); }
        link.employeeCode = newStaffCode(); link.active = true; link.revokedAt = null;
        links.saveAndFlush(link);
        return linkView(link);
    }

    @DeleteMapping("/{id}/schedule-link") @ResponseStatus(HttpStatus.NO_CONTENT) @Transactional
    public void revokeLink(@PathVariable Long id) {
        getStaff(id);
        StaffScheduleLink link = links.findByStaffUserId(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Schedule link not found"));
        link.active = false; link.revokedAt = LocalDateTime.now(java.time.Clock.systemUTC());
    }

    private UserAccount getStaff(Long id) {
        UserAccount user = users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff not found"));
        if (!"STAFF".equals(user.role)) throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Staff not found");
        return user;
    }

    private StaffView view(UserAccount user) {
        StaffProfile profile = profiles.findById(user.id).orElse(null);
        StaffScheduleLink link = links.findByStaffUserId(user.id).orElse(null);
        return new StaffView(user.id, user.status, profile == null ? null : profile.name,
            profile == null ? null : profile.phone, profile == null ? null : profile.position,
            link == null ? null : link.employeeCode, link != null && link.active);
    }

    private String newStaffCode() {
        String code;
        do { code = SessionService.randomStaffCode(); }
        while (links.existsByEmployeeCode(code) || users.findByLoginId("staff-" + code).isPresent());
        return code;
    }

    private static LinkView linkView(StaffScheduleLink link) {
        return new LinkView(link.staffUserId, link.employeeCode, link.active, "/staff/preview/" + link.employeeCode);
    }
}
