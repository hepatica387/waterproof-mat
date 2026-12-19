package com.waterproofmat.backend.reservation;

import com.waterproofmat.backend.repo.ServiceOptionRepository;
import java.util.List;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class PublicServiceController {
    private final ServiceOptionRepository services;
    public PublicServiceController(ServiceOptionRepository services) { this.services = services; }

    @GetMapping("/api/services")
    @Transactional(readOnly = true)
    public List<String> list() {
        return services.findByActiveTrueOrderBySortOrderAsc().stream().map(item -> item.name).toList();
    }
}
