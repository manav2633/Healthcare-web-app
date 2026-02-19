package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Branch;
import org.unidoc.emr.models.Tenant;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.BranchRepository;
import org.unidoc.emr.repositories.TenantRepository;
import org.unidoc.emr.utils.Json;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/branch")
public class BranchController {

    @Autowired
    private BranchRepository branchRepository;

    @Autowired
    private TenantRepository tenantRepository;

    public record SaveBranchRequest(
            Long id,
            String name,
            String code,
            Long tenantId) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveBranch(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(SaveBranchRequest.class, req.data());

        if (body.tenantId() == null) {
            return new EncryptedResponse(Map.of("success", false, "message", "Tenant ID is required"));
        }

        Tenant tenant = tenantRepository.findById(body.tenantId())
                .orElseThrow(() -> new RuntimeException("Tenant not found"));

        Branch branch;
        if (body.id() != null) {
            branch = branchRepository.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Branch not found"));
        } else {
            branch = new Branch();
        }

        branch.setName(body.name());
        branch.setCode(body.code());
        branch.setTenant(tenant);

        branch = branchRepository.save(branch);

        return new EncryptedResponse(Map.of("success", true, "data", branch));
    }

    public record DeleteBranchRequest(Long id) {
    }

    @PostMapping("/delete")
    public EncryptedResponse deleteBranch(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(DeleteBranchRequest.class, req.data());

        if (!branchRepository.existsById(body.id())) {
            return new EncryptedResponse(Map.of("success", false, "message", "Branch not found"));
        }

        branchRepository.deleteById(body.id());

        return new EncryptedResponse(Map.of("success", true, "message", "Branch deleted successfully"));
    }

    @PostMapping("/report")
    public EncryptedResponse getBranchReport(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());

        var pageable = PageRequest.of(
                body.pageable().getPageNumber(),
                body.pageable().getPageSize());

        var search = body.search();

        Long tenantId = body.custom() != null && body.custom().containsKey("tenantId")
                ? ((Number) body.custom().get("tenantId")).longValue()
                : null;

        var data = branchRepository.getBranchReportData(search, tenantId, pageable);
        var totalElements = branchRepository.getBranchReportCount(search, tenantId);
        var totalPages = (int) Math.ceil((double) totalElements / pageable.getPageSize());

        var response = Map.of(
                "content", data,
                "totalElements", totalElements,
                "totalPages", totalPages);

        return new EncryptedResponse(response);
    }

    public record GetBranchRequest(Long id) {
    }

    @PostMapping("/view")
    public EncryptedResponse getBranch(@Valid @RequestBody EncryptedRequest req) throws Exception {
        var body = Json.deserialize(GetBranchRequest.class, req.data());

        var branch = branchRepository.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Branch not found"));

        return new EncryptedResponse(Map.of("success", true, "data", branch));
    }
}
