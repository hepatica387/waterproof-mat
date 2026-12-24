package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservation_photos")
public class ReservationPhoto {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "reservation_id", nullable = false)
    public Long reservationId;
    @Column(name = "uploaded_by_staff_id", nullable = false)
    public Long uploadedByStaffId;
    @Column(name = "storage_key", nullable = false, length = 255)
    public String storageKey;
    @Column(name = "original_filename", nullable = false, length = 255)
    public String originalFilename;
    @Column(name = "content_type", nullable = false, length = 100)
    public String contentType;
    @Column(name = "byte_size", nullable = false)
    public Long byteSize;
    @Column(name = "created_at", insertable = false, updatable = false)
    public LocalDateTime createdAt;
}
