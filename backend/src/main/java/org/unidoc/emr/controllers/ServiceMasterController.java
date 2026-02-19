package org.unidoc.emr.controllers;

import java.math.BigDecimal;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.ServiceType;
import org.unidoc.emr.models.ServiceMaster;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.ServiceTypeRepository;
import org.unidoc.emr.repositories.ServiceMasterRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/services")
public class ServiceMasterController {

    @Autowired
    private ServiceTypeRepository serviceTypeRepo;

    @Autowired
    private ServiceMasterRepository serviceMasterRepo;

    public record ServiceTypeRequest(String keywords, Long tenantId, Long id) {
    }

    public record ServiceMasterRequest(
            Long id,
            Long serviceTypeId,
            Long tenantId,
            String keywords, // or name?
            BigDecimal mrp // ← Add this
    ) {
    }

    @PostMapping("/service-type")
    public EncryptedResponse getServiceTypes(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        ServiceTypeRequest body = Json.deserialize(ServiceTypeRequest.class, req.data());
        String input = body.keywords();
        Long idFilter = null;
        String searchFilter = null;
        if (input != null && !input.trim().isEmpty()) {
            try {
                idFilter = Long.parseLong(input.trim());
            } catch (NumberFormatException ignored) {
                searchFilter = input;
            }
        }
        var results = serviceTypeRepo.findByKeywordsOrId(searchFilter, idFilter, body.tenantId());
        return new EncryptedResponse(Map.of("success", 1, "data", results));
    }

    @PostMapping("/service-master")
    public EncryptedResponse getServiceMasters(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        ServiceMasterRequest body = Json.deserialize(ServiceMasterRequest.class, req.data());
        String input = body.keywords();
        Long idFilter = null;
        String searchFilter = null;
        if (input != null && !input.trim().isEmpty()) {
            try {
                idFilter = Long.parseLong(input.trim());
            } catch (NumberFormatException ignored) {
                searchFilter = input;
            }
        }
        var results = serviceMasterRepo.findByKeywordsOrId(searchFilter, idFilter, body.tenantId(),
                body.serviceTypeId());
        return new EncryptedResponse(Map.of("success", 1, "data", results));
    }

    @PostMapping("/create/service-type")
    public EncryptedResponse createServiceType(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        ServiceTypeRequest body = Json.deserialize(ServiceTypeRequest.class, req.data());

        ServiceType st = new ServiceType();
        st.setName(body.keywords()); // assuming keywords = name for creation
        if (user != null && user.getBranch() != null) {
            st.setBranchId(user.getBranch().getId());
        }
        st.setTenantId(body.tenantId());
        st.setCreatedBy(user != null ? user.getId() : null);
        st = serviceTypeRepo.save(st);
        return new EncryptedResponse(Map.of("success", 1, "data", st));
    }

    @PostMapping("/update/service-type")
    public EncryptedResponse updateServiceType(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        ServiceTypeRequest body = Json.deserialize(ServiceTypeRequest.class, req.data());

        if (body.id() == null)
            throw new IllegalArgumentException("ID required for update");

        ServiceType st = serviceTypeRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("ServiceType not found"));

        st.setName(body.keywords());
        st.setTenantId(body.tenantId());
        st.setUpdatedBy(user != null ? user.getId() : null);
        st.setUpdatedAt(java.time.LocalDateTime.now());
        st = serviceTypeRepo.save(st);
        return new EncryptedResponse(Map.of("success", 1, "data", st));
    }

    @PostMapping("/create/service-master")
    public EncryptedResponse createServiceMaster(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        ServiceMasterRequest body = Json.deserialize(ServiceMasterRequest.class, req.data());

        ServiceMaster sm = new ServiceMaster();
        sm.setName(body.keywords());
        sm.setServiceTypeId(body.serviceTypeId());
        sm.setMrp(body.mrp()); // ← Added
        if (user != null && user.getBranch() != null) {
            sm.setBranchId(user.getBranch().getId());
        }
        sm.setTenantId(body.tenantId());
        sm.setCreatedBy(user != null ? user.getId() : null);
        sm = serviceMasterRepo.save(sm);
        return new EncryptedResponse(Map.of("success", 1, "data", sm));
    }

    @PostMapping("/update/service-master")
    public EncryptedResponse updateServiceMaster(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");
        ServiceMasterRequest body = Json.deserialize(ServiceMasterRequest.class, req.data());

        if (body.id() == null)
            throw new IllegalArgumentException("ID required for update");

        ServiceMaster sm = serviceMasterRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("ServiceMaster not found"));

        sm.setName(body.keywords());
        sm.setServiceTypeId(body.serviceTypeId());
        sm.setTenantId(body.tenantId());
        sm.setMrp(body.mrp()); // ← Added
        sm.setUpdatedBy(user != null ? user.getId() : null);
        sm.setUpdatedAt(java.time.LocalDateTime.now());
        sm = serviceMasterRepo.save(sm);
        return new EncryptedResponse(Map.of("success", 1, "data", sm));
    }

}