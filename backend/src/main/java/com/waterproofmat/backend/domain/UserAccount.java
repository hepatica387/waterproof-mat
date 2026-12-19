package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "users")
public class UserAccount {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "login_id", nullable = false, length = 120) public String loginId;
    @Column(name = "password_hash", nullable = false) public String passwordHash;
    @Column(nullable = false, length = 16) public String role;
    @Column(nullable = false, length = 16) public String status = "ACTIVE";
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false) public LocalDateTime updatedAt;
    @Column(name = "last_login_at") public LocalDateTime lastLoginAt;
}
