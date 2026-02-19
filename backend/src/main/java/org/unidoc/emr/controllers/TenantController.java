package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.TenantRepository;
import org.unidoc.emr.utils.Json;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/tenant")
public class TenantController {

    @Autowired
    private TenantRepository tenantRepository;

    public record SaveTenantRequest(
            Long id,
            String name,
            String registrationNumber) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveTenant(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(SaveTenantRequest.class, req.data());

        Tenant tenant;
        if (body.id() != null) {
            tenant = tenantRepository.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Tenant not found"));
        } else {
            tenant = new Tenant();
        }

        tenant.setName(body.name());
        tenant.setRegistrationNumber(body.registrationNumber());

        tenant = tenantRepository.save(tenant);

        return new EncryptedResponse(Map.of("success", true, "data", tenant));
    }

    public record DeleteTenantRequest(Long id) {
    }

    @PostMapping("/delete")
    public EncryptedResponse deleteTenant(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(DeleteTenantRequest.class, req.data());

        if (!tenantRepository.existsById(body.id())) {
            return new EncryptedResponse(Map.of("success", false, "message", "Tenant not found"));
        }

        tenantRepository.deleteById(body.id());

        return new EncryptedResponse(Map.of("success", true, "message", "Tenant deleted successfully"));
    }

    @PostMapping("/report")
    public EncryptedResponse getTenantReport(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());

        var pageable = PageRequest.of(
                body.pageable().getPageNumber(),
                body.pageable().getPageSize());

        var search = body.search();

        var data = tenantRepository.getTenantReportData(search, pageable);
        var totalElements = tenantRepository.getTenantReportCount(search);
        var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        var response = Map.of(
                "content", data,
                "totalElements", totalElements,
                "totalPages", totalPages);

        return new EncryptedResponse(response);
    }

    public record GetTenantRequest(Long id) {
    }

    @PostMapping("/view")
    public EncryptedResponse getTenant(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(GetTenantRequest.class, req.data());

        var tenant = tenantRepository.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        return new EncryptedResponse(Map.of("success", true, "data", tenant));
    }
}
