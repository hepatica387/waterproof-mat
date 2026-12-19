package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "staff_profiles")
public class StaffProfile {
    @Id @Column(name = "user_id") public Long userId;
    @Column(nullable = false, length = 80) public String name;
    @Column(length = 30) public String phone;
    @Column(length = 80) public String team;
    @Column(length = 80) public String position;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false) public LocalDateTime updatedAt;
}
