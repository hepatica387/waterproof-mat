package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "reservation_events")
public class ReservationEvent {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "reservation_id", nullable = false) public Long reservationId;
    @Column(name = "actor_user_id") public Long actorUserId;
    @Column(name = "actor_type", nullable = false, length = 16) public String actorType;
    @Column(name = "event_type", nullable = false, length = 32) public String eventType;
    @Column(name = "from_status", length = 20) public String fromStatus;
    @Column(name = "to_status", length = 20) public String toStatus;
    @Column(length = 500) public String memo;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
}
