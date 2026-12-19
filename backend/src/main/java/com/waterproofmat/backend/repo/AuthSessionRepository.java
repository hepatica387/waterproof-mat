package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.AuthSession;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuthSessionRepository extends JpaRepository<AuthSession, Long> {
    Optional<AuthSession> findByTokenHash(byte[] tokenHash);
}
