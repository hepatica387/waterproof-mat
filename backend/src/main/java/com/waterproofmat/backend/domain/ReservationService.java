package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.io.Serializable;

@Entity @Table(name = "reservation_services") @IdClass(ReservationService.Key.class)
public class ReservationService {
    @Id @Column(name = "reservation_id") public Long reservationId;
    @Id @Column(name = "service_id") public Long serviceId;
    @Column(name = "service_name_snapshot", nullable = false, length = 120) public String serviceNameSnapshot;

    public static class Key implements Serializable {
        public Long reservationId;
        public Long serviceId;
        public Key() {}
        public Key(Long reservationId, Long serviceId) { this.reservationId = reservationId; this.serviceId = serviceId; }
        @Override public boolean equals(Object other) {
            return other instanceof Key key && java.util.Objects.equals(reservationId, key.reservationId) && java.util.Objects.equals(serviceId, key.serviceId);
        }
        @Override public int hashCode() { return java.util.Objects.hash(reservationId, serviceId); }
    }
}
