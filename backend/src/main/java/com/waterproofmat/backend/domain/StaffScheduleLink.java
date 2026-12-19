package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "staff_schedule_links")
public class StaffScheduleLink {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "staff_user_id", nullable = false) public Long staffUserId;
    @Column(name = "employee_code", nullable = false, length = 40) public String employeeCode;
    @Column(nullable = false) public boolean active = true;
    @Column(name = "created_by_admin_id", nullable = false) public Long createdByAdminId;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false) public LocalDateTime updatedAt;
    @Column(name = "revoked_at") public LocalDateTime revokedAt;
}
