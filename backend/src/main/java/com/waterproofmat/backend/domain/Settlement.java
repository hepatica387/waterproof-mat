package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity @Table(name = "settlements")
public class Settlement {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "reservation_id", nullable = false) public Long reservationId;
    @Column(name = "staff_user_id", nullable = false) public Long staffUserId;
    @Column(nullable = false, precision = 13, scale = 2) public BigDecimal amount;
    @Column(name = "settled_at", nullable = false) public LocalDateTime settledAt;
    @Column(name = "settled_by_admin_id", nullable = false) public Long settledByAdminId;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
}
