package com.waterproofmat.backend.repo;

import com.waterproofmat.backend.domain.ServiceOption;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceOptionRepository extends JpaRepository<ServiceOption, Long> {
    List<ServiceOption> findByNameInAndActiveTrue(Collection<String> names);
    List<ServiceOption> findByActiveTrueOrderBySortOrderAsc();
}
