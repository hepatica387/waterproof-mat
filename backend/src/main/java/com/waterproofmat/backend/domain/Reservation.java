package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity @Table(name = "reservations")
public class Reservation {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "public_ref", nullable = false, length = 32) public String publicRef;
    @Column(name = "customer_or_company_name", nullable = false, length = 120) public String customerOrCompanyName;
    @Column(name = "contact_phone", nullable = false, length = 30) public String contactPhone;
    @Column(name = "contact_email", nullable = false, length = 254) public String contactEmail;
    @Column(nullable = false, length = 255) public String address;
    @Column(name = "address_detail", length = 255) public String addressDetail;
    @Column(name = "parking_available", nullable = false) public boolean parkingAvailable;
    @Column(columnDefinition = "TEXT") public String inquiry;
    @Column(name = "confirmed_start") public LocalDateTime confirmedStart;
    @Column(name = "quoted_amount", precision = 13, scale = 2) public BigDecimal quotedAmount;
    @Column(nullable = false, length = 20) public String status = "REQUESTED";
    @Column(name = "assigned_staff_id") public Long assignedStaffId;
    @Column(name = "privacy_policy_version", nullable = false, length = 40) public String privacyPolicyVersion;
    @Column(name = "privacy_consented_at", nullable = false) public LocalDateTime privacyConsentedAt;
    @Version @Column(nullable = false) public Long version;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false) public LocalDateTime updatedAt;
}
