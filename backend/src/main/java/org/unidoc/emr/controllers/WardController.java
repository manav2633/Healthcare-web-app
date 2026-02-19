package org.unidoc.emr.controllers;

import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.Ward;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.LongId;
import org.unidoc.emr.payloads.request.OmniReport;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.WardRepository;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/ipd/wards")
public class WardController {

    @Autowired
    private WardRepository wardRepo;

    public record WardPayload(
            Long id,
            String name,
            String wardType,
            String floor,
            String department,
            Boolean isActive) {
    }

    @PostMapping("/save")
    public EncryptedResponse saveWard(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        WardPayload body = Json.deserialize(WardPayload.class, req.data());
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        Ward ward;
        if (body.id() != null) {
            ward = wardRepo.findById(body.id())
                    .orElseThrow(() -> new RuntimeException("Ward not found with id: " + body.id()));
        } else {
            ward = new Ward();
            // Set branchId only on new ward creation
            if (user != null && user.getBranch() != null) {
                ward.setBranchId(user.getBranch().getId());
            }
        }

        ward.setName(body.name());
        ward.setWardType(body.wardType());
        ward.setFloor(body.floor());
        ward.setDepartment(body.department());
        ward.setIsActive(body.isActive());

        ward = wardRepo.save(ward);
        return new EncryptedResponse(Map.of("success", true, "ward", ward));
    }

    @Transactional
    @PostMapping("/delete")
    public EncryptedResponse deleteWard(@RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        wardRepo.deleteById(body.id());
        return new EncryptedResponse("Ward deleted successfully");
    }

    @PostMapping("/list")
    public EncryptedResponse getWards(@Valid @RequestBody EncryptedRequest req, HttpServletRequest request)
            throws Exception {
        var body = Json.deserialize(OmniReport.class, req.data());
        var pageable = body.pageable();
        var search = body.search();
        var user = (org.unidoc.emr.models.User) request.getAttribute("user");

        Long branchId = null;
        if (user != null && user.getBranch() != null) {
            branchId = user.getBranch().getId();
        }

        var result = wardRepo.getWardsReport(search, branchId, pageable);
        return new EncryptedResponse(result);
    }

    @PostMapping("/view")
    public EncryptedResponse viewWard(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        LongId body = Json.deserialize(LongId.class, req.data());
        var ward = wardRepo.findById(body.id())
                .orElseThrow(() -> new RuntimeException("Ward not found with id: " + body.id()));
        return new EncryptedResponse(ward);
    }
}