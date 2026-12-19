package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "services")
public class ServiceOption {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(nullable = false, length = 120) public String name;
    @Column(nullable = false) public boolean active = true;
    @Column(name = "sort_order", nullable = false) public int sortOrder;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "updated_at", insertable = false, updatable = false) public LocalDateTime updatedAt;
}
