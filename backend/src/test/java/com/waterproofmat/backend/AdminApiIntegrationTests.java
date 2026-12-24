package com.waterproofmat.backend;

import com.waterproofmat.backend.domain.Reservation;
import com.waterproofmat.backend.domain.UserAccount;
import com.waterproofmat.backend.repo.ReservationRepository;
import com.waterproofmat.backend.repo.StaffProfileRepository;
import com.waterproofmat.backend.repo.StaffScheduleLinkRepository;
import com.waterproofmat.backend.repo.ServiceOptionRepository;
import com.waterproofmat.backend.domain.ServiceOption;
import com.waterproofmat.backend.repo.UserRepository;
import com.waterproofmat.backend.security.SessionService;
import jakarta.servlet.http.Cookie;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest @AutoConfigureMockMvc @Transactional
class AdminApiIntegrationTests {
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired ReservationRepository reservations;
    @Autowired StaffProfileRepository profiles;
    @Autowired StaffScheduleLinkRepository links;
    @Autowired ServiceOptionRepository serviceOptions;
    @Autowired SessionService sessions;
    @Autowired PasswordEncoder passwords;

    @Test void publicReservationActivityHidesCustomerDetails() throws Exception {
        Reservation reservation = new Reservation();
        reservation.publicRef = "TEST-" + UUID.randomUUID().toString().substring(0, 12);
        reservation.customerOrCompanyName = "비공개 고객";
        reservation.contactPhone = "01099998888";
        reservation.contactEmail = "private@example.com";
        reservation.address = "비공개 주소";
        reservation.parkingAvailable = true;
        reservation.privacyPolicyVersion = "test-v1";
        reservation.privacyConsentedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        reservations.saveAndFlush(reservation);
        mvc.perform(get("/api/reservations/activity"))
            .andExpect(status().isOk())
            .andExpect(header().string("Cache-Control", org.hamcrest.Matchers.containsString("no-store")))
            .andExpect(jsonPath("$[0].customerName").value("비**"))
            .andExpect(jsonPath("$[0].service").value("서비스 예약"))
            .andExpect(content().string(org.hamcrest.Matchers.not(
                org.hamcrest.Matchers.anyOf(
                    org.hamcrest.Matchers.containsString("비공개 고객"),
                    org.hamcrest.Matchers.containsString("01099998888"),
                    org.hamcrest.Matchers.containsString("private@example.com"),
                    org.hamcrest.Matchers.containsString("비공개 주소"),
                    org.hamcrest.Matchers.containsString(reservation.publicRef)))));
    }

    @Test void adminRoutesRequireAdminSession() throws Exception {
        mvc.perform(get("/api/admin/staff")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
            .content("{\"loginId\":\"unknown\",\"password\":\"wrong\"}"))
            .andExpect(status().isForbidden());
        UserAccount staff = user("STAFF");
        mvc.perform(get("/api/admin/staff").cookie(cookie(staff))).andExpect(status().isForbidden());
        mvc.perform(get("/api/admin/staff").cookie(cookie(user("ADMIN")))).andExpect(status().isOk());
    }

    @Test void loginIssuesSessionCookieOnlyWithValidCsrfAndCredentials() throws Exception {
        UserAccount admin = user("ADMIN");
        admin.passwordHash = passwords.encode("sample-password-123");
        users.saveAndFlush(admin);
        var csrfResponse = mvc.perform(get("/api/auth/csrf"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty()).andReturn();
        Cookie csrfCookie = csrfResponse.getResponse().getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(csrfCookie);
        var loginResponse = mvc.perform(post("/api/auth/login").cookie(csrfCookie)
                .header("X-XSRF-TOKEN", csrfCookie.getValue()).contentType(MediaType.APPLICATION_JSON)
                .content("{\"loginId\":\"" + admin.loginId + "\",\"password\":\"sample-password-123\"}"))
            .andExpect(status().isOk())
            .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie().exists(SessionService.COOKIE_NAME))
            .andReturn();
        Cookie sessionCookie = loginResponse.getResponse().getCookie(SessionService.COOKIE_NAME);
        var refreshed = mvc.perform(get("/api/auth/csrf").cookie(sessionCookie))
            .andExpect(status().isOk()).andReturn();
        Cookie nextCsrf = refreshed.getResponse().getCookie("XSRF-TOKEN");
        org.junit.jupiter.api.Assertions.assertNotNull(nextCsrf);
        mvc.perform(post("/api/auth/logout").cookie(sessionCookie, nextCsrf)
                .header("X-XSRF-TOKEN", nextCsrf.getValue()))
            .andExpect(status().isNoContent());
    }

    @Test void adminCreatesStaffAndIssuesScheduleAddress() throws Exception {
        Cookie session = cookie(user("ADMIN"));
        var created = mvc.perform(post("/api/admin/staff").cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"테스트 직원\",\"phone\":\"01012345678\",\"position\":\"팀장\"}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("테스트 직원"))
            .andExpect(jsonPath("$.position").value("팀장"))
            .andExpect(jsonPath("$.employeeCode").value(org.hamcrest.Matchers.startsWith("ST-")))
            .andExpect(jsonPath("$.linkActive").value(true))
            .andReturn();
        Number staffNumber = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.id");
        Long staffId = staffNumber.longValue();
        String firstCode = com.jayway.jsonpath.JsonPath.read(created.getResponse().getContentAsString(), "$.employeeCode");
        org.junit.jupiter.api.Assertions.assertEquals("팀장", profiles.findById(staffId).orElseThrow().position);
        org.junit.jupiter.api.Assertions.assertTrue(links.findByStaffUserId(staffId).orElseThrow().active);
        Reservation staffJob = new Reservation();
        staffJob.publicRef = "STAFF-" + UUID.randomUUID().toString().substring(0, 12);
        staffJob.customerOrCompanyName = "직원 고객";
        staffJob.contactPhone = "01011112222";
        staffJob.contactEmail = "staff-job@example.com";
        staffJob.address = "직원 현장";
        staffJob.parkingAvailable = true;
        staffJob.privacyPolicyVersion = "test-v1";
        staffJob.privacyConsentedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        staffJob.confirmedStart = LocalDateTime.of(2026, 12, 20, 9, 0);
        staffJob.assignedStaffId = staffId;
        staffJob.status = "ASSIGNED";
        reservations.saveAndFlush(staffJob);
        Reservation otherJob = new Reservation();
        otherJob.publicRef = "OTHER-" + UUID.randomUUID().toString().substring(0, 12);
        otherJob.customerOrCompanyName = "다른 직원 고객";
        otherJob.contactPhone = "01033334444";
        otherJob.contactEmail = "other-job@example.com";
        otherJob.address = "다른 현장";
        otherJob.parkingAvailable = false;
        otherJob.privacyPolicyVersion = "test-v1";
        otherJob.privacyConsentedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        otherJob.confirmedStart = LocalDateTime.of(2026, 12, 20, 10, 0);
        otherJob.assignedStaffId = user("STAFF").id;
        otherJob.status = "ASSIGNED";
        reservations.saveAndFlush(otherJob);
        mvc.perform(get("/api/staff/schedule/{code}", firstCode))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.name").value("테스트 직원"))
            .andExpect(jsonPath("$.jobs.length()").value(1))
            .andExpect(jsonPath("$.jobs[0].customerName").value("직원 고객"));
        mvc.perform(get("/api/staff/schedule/{code}", "ST-00000000000000000000000000000000"))
            .andExpect(status().isNotFound());
        mvc.perform(post("/api/admin/staff/{id}/schedule-link", staffId).cookie(session).with(csrf()))
            .andExpect(status().isOk()).andExpect(jsonPath("$.path").value(org.hamcrest.Matchers.startsWith("/staff/preview/ST-")));
        mvc.perform(get("/api/staff/schedule/{code}", firstCode)).andExpect(status().isNotFound());
        mvc.perform(delete("/api/admin/staff/{id}/schedule-link", staffId).cookie(session).with(csrf()))
            .andExpect(status().isNoContent());
        String newCode = links.findByStaffUserId(staffId).orElseThrow().employeeCode;
        mvc.perform(get("/api/staff/schedule/{code}", newCode)).andExpect(status().isNotFound());
    }

    @Test void adminCanApproveAssignAndSettleCompletedReservation() throws Exception {
        UserAccount admin = user("ADMIN");
        UserAccount staff = user("STAFF");
        Cookie session = cookie(admin);
        Reservation reservation = new Reservation();
        reservation.publicRef = "TEST-" + UUID.randomUUID().toString().substring(0, 12);
        reservation.customerOrCompanyName = "테스트 고객";
        reservation.contactPhone = "01000000000";
        reservation.contactEmail = "test@example.com";
        reservation.address = "테스트 주소";
        reservation.parkingAvailable = true;
        reservation.privacyPolicyVersion = "test-v1";
        reservation.privacyConsentedAt = LocalDateTime.now(java.time.Clock.systemUTC());
        reservations.saveAndFlush(reservation);
        mvc.perform(get("/api/admin/reservations/dashboard").cookie(session))
            .andExpect(status().isOk()).andExpect(jsonPath("$.requested").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));
        mvc.perform(get("/api/admin/reservations").cookie(session)
                .param("stage", "waiting").param("q", reservation.publicRef))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items.length()").value(1))
            .andExpect(jsonPath("$.items[0].publicRef").value(reservation.publicRef));

        mvc.perform(post("/api/admin/reservations/{id}/approve", reservation.id).cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":0,\"confirmedStart\":\"2026-12-20T10:00:00\",\"quotedAmount\":100000}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPROVED"));
        mvc.perform(put("/api/admin/reservations/{id}/assignment", reservation.id).cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":1,\"staffId\":" + staff.id + "}"))
            .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("ASSIGNED"));
        mvc.perform(get("/api/admin/reservations/calendar").cookie(session)
                .param("start", "2026-12-20T00:00:00").param("end", "2026-12-21T00:00:00"))
            .andExpect(status().isOk()).andExpect(jsonPath("$[0].id").value(reservation.id));
        mvc.perform(put("/api/admin/reservations/{id}/assignment", reservation.id).cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":1,\"staffId\":" + staff.id + "}"))
            .andExpect(status().isConflict());

        reservation.status = "COMPLETED";
        reservations.saveAndFlush(reservation);
        mvc.perform(post("/api/admin/settlements").cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reservationId\":" + reservation.id + ",\"amount\":75000}"))
            .andExpect(status().isCreated()).andExpect(jsonPath("$.amount").value(75000));
        mvc.perform(post("/api/admin/settlements").cookie(session).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reservationId\":" + reservation.id + ",\"amount\":75000}"))
            .andExpect(status().isConflict());
    }

    @Test void customerBookingAppearsForAdminAndAssignedStaff() throws Exception {
        Cookie adminSession = cookie(user("ADMIN"));
        ServiceOption option = new ServiceOption();
        option.name = "test-service-" + UUID.randomUUID();
        serviceOptions.saveAndFlush(option);
        mvc.perform(get("/api/services"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$", org.hamcrest.Matchers.hasItem(option.name)));
        var staffCreated = mvc.perform(post("/api/admin/staff").cookie(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"name\":\"배정 직원\",\"phone\":\"01012341234\",\"position\":\"기사\"}"))
            .andExpect(status().isCreated()).andReturn();
        Number staffNumber = com.jayway.jsonpath.JsonPath.read(staffCreated.getResponse().getContentAsString(), "$.id");
        Long staffId = staffNumber.longValue();
        String code = com.jayway.jsonpath.JsonPath.read(staffCreated.getResponse().getContentAsString(), "$.employeeCode");
        String body = "{\"customerName\":\"예약 고객\",\"phone\":\"01022223333\","
            + "\"email\":\"booking@example.com\",\"address\":\"서울 테스트 주소\","
            + "\"services\":[\"" + option.name + "\"],\"parkingAvailable\":true,"
            + "\"inquiry\":\"방문 전 연락\",\"privacyConsent\":true}";
        var booked = mvc.perform(post("/api/reservations").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content(body))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("REQUESTED"))
            .andReturn();
        String ref = com.jayway.jsonpath.JsonPath.read(booked.getResponse().getContentAsString(), "$.publicRef");
        Reservation reservation = reservations.findAll().stream()
            .filter(row -> ref.equals(row.publicRef)).findFirst().orElseThrow();
        mvc.perform(get("/api/admin/reservations/{id}", reservation.id).cookie(adminSession))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.reservation.customerOrCompanyName").value("예약 고객"))
            .andExpect(jsonPath("$.reservation.services[0]").value(option.name));
        mvc.perform(post("/api/admin/reservations/{id}/approve", reservation.id).cookie(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":0,\"confirmedStart\":\"2026-12-21T10:00:00\"}"))
            .andExpect(status().isOk());
        mvc.perform(put("/api/admin/reservations/{id}/assignment", reservation.id).cookie(adminSession).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":1,\"staffId\":" + staffId + "}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ASSIGNED"));
        mvc.perform(get("/api/staff/schedule/{code}", code))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.jobs[0].publicRef").value(ref))
            .andExpect(jsonPath("$.jobs[0].customerName").value("예약 고객"));
        byte[] image = Base64.getDecoder().decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=");
        MockMultipartFile photo = new MockMultipartFile("photos", "site.png", "image/png", image);
        mvc.perform(multipart("/api/staff/schedule/{code}/jobs/{id}/complete", code, reservation.id)
                .file(photo).param("memo", "Work completed").with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("COMPLETED"))
            .andExpect(jsonPath("$.completionMemo").value("Work completed"))
            .andExpect(jsonPath("$.photoIds.length()").value(1));
        mvc.perform(get("/api/admin/settlements").cookie(adminSession).param("staffId", staffId.toString()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items[0].reservationId").value(reservation.id))
            .andExpect(jsonPath("$.items[0].completionMemo").value("Work completed"))
            .andExpect(jsonPath("$.items[0].photoIds.length()").value(1));
        mvc.perform(multipart("/api/staff/schedule/{code}/jobs/{id}/complete", code, reservation.id)
                .file(photo).with(csrf()))
            .andExpect(status().isConflict());
    }

    private UserAccount user(String role) {
        UserAccount user = new UserAccount();
        user.loginId = role + "-" + UUID.randomUUID();
        user.passwordHash = "test-only";
        user.role = role;
        return users.saveAndFlush(user);
    }

    private Cookie cookie(UserAccount user) { return new Cookie(SessionService.COOKIE_NAME, sessions.issue(user)); }
}
