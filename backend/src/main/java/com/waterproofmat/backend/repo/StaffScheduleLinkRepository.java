package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.StaffScheduleLink;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface StaffScheduleLinkRepository extends JpaRepository<StaffScheduleLink, Long> {
    Optional<StaffScheduleLink> findByStaffUserId(Long staffUserId);
    Optional<StaffScheduleLink> findByEmployeeCodeAndActiveTrue(String employeeCode);
    boolean existsByEmployeeCode(String employeeCode);
}
