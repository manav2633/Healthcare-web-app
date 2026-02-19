package org.unidoc.emr.controllers;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.TenantQrCode;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.TenantQrCodeRepository;
import org.unidoc.emr.utils.Json;

import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/tenant-qr")
public class TenantQrCodeController {

    @Autowired
    private TenantQrCodeRepository repository;

    // Request payload for getting QR
    public record GetQrRequest(Long tenantId) {}

    // Request payload for saving QR
    public record SaveQrRequest(
        Long tenantId,
        String qrType,
        String value,
        String qrCode
    ) {}

    // POST: Fetch QR code data for a tenant
    @PostMapping("/get")
    public EncryptedResponse getQrCode(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        GetQrRequest body = Json.deserialize(GetQrRequest.class, req.data());
        
        System.out.println("=== Get QR Request ===");
        System.out.println("tenantId: " + body.tenantId());
        
        if (body.tenantId() == null) {
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", "Tenant ID is required"
            ));
        }
        
        Optional<TenantQrCode> qrCode = repository.findByTenantIdAndIsDeletedFalse(body.tenantId());
        
        if (qrCode.isPresent()) {
            return new EncryptedResponse(Map.of(
                "success", true,
                "data", qrCode.get()
            ));
        } else {
            return new EncryptedResponse(Map.of(
                "success", false,
                "data", (Object) null
            ));
        }
    }

    // POST: Save or update QR code (receives Base64 from frontend)
    @PostMapping("/save")
    public EncryptedResponse saveQrCode(@RequestBody EncryptedRequest req, HttpServletRequest request) throws Exception {
        SaveQrRequest body = Json.deserialize(SaveQrRequest.class, req.data());
        
        System.out.println("tenantId: " + body.tenantId());
        System.out.println("qrType: " + body.qrType());
        System.out.println("value: " + body.value());
        System.out.println("qrCode length: " + (body.qrCode() != null ? body.qrCode().length() : "null"));
        
        // Validate required fields
        if (body.tenantId() == null) {
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", "Tenant ID is required"
            ));
        }
        
        if (body.qrType() == null || body.qrType().trim().isEmpty()) {
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", "QR Type is required"
            ));
        }
        
        if (body.value() == null || body.value().trim().isEmpty()) {
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", "Value is required"
            ));
        }
        
        if (body.qrCode() == null || body.qrCode().trim().isEmpty()) {
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", "QR Code is required"
            ));
        }
        
        try {
            Optional<TenantQrCode> existingOpt = repository.findByTenantIdAndIsDeletedFalse(body.tenantId());

            TenantQrCode entity = existingOpt.orElse(new TenantQrCode());
            
            // Explicitly set all fields
            entity.setTenantId(body.tenantId());
            entity.setQrType(body.qrType());
            entity.setValue(body.value());
            entity.setQrCode(body.qrCode());
            
            // Set audit fields
            Long currentUserId = 1L; // TODO: Replace with actual current user from security context

            if (existingOpt.isEmpty()) {
                entity.setCreatedBy(currentUserId);
            }
            entity.setUpdatedBy(currentUserId);
            
            System.out.println("About to save entity with tenantId: " + entity.getTenantId());
            
            TenantQrCode saved = repository.save(entity);
            
            System.out.println("Successfully saved with ID: " + saved.getId());
            
            return new EncryptedResponse(Map.of(
                "success", true,
                "data", saved
            ));
        } catch (Exception e) {
            e.printStackTrace();
            return new EncryptedResponse(Map.of(
                "success", false,
                "error", e.getMessage()
            ));
        }
    }
}