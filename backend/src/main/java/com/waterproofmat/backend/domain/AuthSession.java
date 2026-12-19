package com.waterproofmat.backend.domain;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity @Table(name = "auth_sessions")
public class AuthSession {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "user_id", nullable = false) public Long userId;
    @Column(name = "token_hash", nullable = false, columnDefinition = "BINARY(32)") public byte[] tokenHash;
    @Column(name = "created_at", insertable = false, updatable = false) public LocalDateTime createdAt;
    @Column(name = "last_seen_at") public LocalDateTime lastSeenAt;
    @Column(name = "expires_at", nullable = false) public LocalDateTime expiresAt;
    @Column(name = "revoked_at") public LocalDateTime revokedAt;
}
