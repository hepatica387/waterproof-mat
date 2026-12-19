package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.UserAccount;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserAccount, Long> {
    Optional<UserAccount> findByLoginId(String loginId);
    boolean existsByRole(String role);
    Page<UserAccount> findByRole(String role, Pageable pageable);
}
