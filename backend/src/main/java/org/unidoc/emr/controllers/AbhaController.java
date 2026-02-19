package org.unidoc.emr.controllers;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import org.unidoc.emr.models.TenantPatient;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.request.EncryptedRequest;
import org.unidoc.emr.payloads.request.abha.*;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.repositories.TenantPatientRepository;
import org.unidoc.emr.service.AbhaService;
import org.unidoc.emr.utils.Json;

import jakarta.servlet.http.HttpServletRequest;

import java.time.Instant;
import java.util.Map;

/**
 * ABHA Controller for Ayushman Bharat Health Account integration
 * 
 * Endpoints:
 * 1. POST /abha/aadhaar/generate-otp - Generate Aadhaar OTP
 * 2. POST /abha/aadhaar/verify-otp - Verify Aadhaar OTP & Create ABHA
 * 3. POST /abha/mobile/generate-otp - Generate Mobile OTP (optional step)
 * 4. POST /abha/mobile/verify-otp - Verify Mobile OTP
 * 5. POST /abha/link/search - Search existing ABHA & send OTP
 * 6. POST /abha/link/verify - Verify OTP & link existing ABHA
 * 7. POST /abha/save - Save ABHA details to patient record
 */
@RestController
@RequestMapping("/abha")
public class AbhaController {

    @Autowired
    private AbhaService abhaService;

    @Autowired
    private TenantPatientRepository tenantPatientRepository;

    // ======================= CREATE NEW ABHA =======================

    /**
     * Step 1: Generate Aadhaar OTP
     * Request: { "aadhaarNumber": "123456789012" }
     * Response: { "success": true, "txnId": "uuid" }
     */
    @PostMapping("/aadhaar/generate-otp")
    public EncryptedResponse generateAadhaarOtp(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record AadhaarOtpRequest(String aadhaarNumber) {
            }
            var body = Json.deserialize(AadhaarOtpRequest.class, req.data());

            String txnId = abhaService.generateAadhaarOtp(body.aadhaarNumber());

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "txnId", txnId,
                    "message", "OTP sent to Aadhaar-linked mobile number"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Step 2: Verify Aadhaar OTP and Create ABHA
     * Request: { "txnId": "uuid", "otp": "123456", "mobile": "9876543210" }
     * Response: { "success": true, "abhaNumber": "12-3456-7890-1234",
     * "abhaAddress": "name@abdm" }
     * OR: { "success": true, "txnId": "uuid", "message": "Mobile OTP sent..." }
     * (multi-step)
     */
    @PostMapping("/aadhaar/verify-otp")
    public EncryptedResponse verifyAadhaarOtp(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record VerifyAadhaarRequest(String txnId, String otp, String mobile) {
            }
            var body = Json.deserialize(VerifyAadhaarRequest.class, req.data());

            AbhaProfileResponse profile = abhaService.verifyAadhaarOtpAndEnroll(
                    body.txnId(), body.otp(), body.mobile());

            // Check if this is a multi-step response (need mobile OTP) or complete
            if (profile.abhaNumber() != null && !profile.abhaNumber().isEmpty()) {
                // ABHA created successfully
                return new EncryptedResponse(Map.of(
                        "success", true,
                        "abhaNumber", profile.abhaNumber(),
                        "abhaAddress", profile.preferredAbhaAddress() != null ? profile.preferredAbhaAddress() : "",
                        "name", profile.name() != null ? profile.name() : "",
                        "gender", profile.gender() != null ? profile.gender() : "",
                        "yearOfBirth", profile.yearOfBirth() != null ? profile.yearOfBirth() : "",
                        "mobile", profile.mobile() != null ? profile.mobile() : "",
                        "isNew", profile.isNew() != null ? profile.isNew() : true,
                        "message", profile.isNew() != null && profile.isNew()
                                ? "New ABHA created successfully"
                                : "Existing ABHA found and linked"));
            } else {
                // Need mobile OTP verification
                return new EncryptedResponse(Map.of(
                        "success", true,
                        "txnId", profile.txnId() != null ? profile.txnId() : "",
                        "message", profile.message() != null ? profile.message() : "Mobile OTP sent. Please verify."));
            }
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    // ======================= MOBILE VERIFICATION (OPTIONAL)
    // =======================

    /**
     * Generate Mobile OTP (after Aadhaar verification if mobile not linked)
     * Request: { "txnId": "uuid", "mobile": "9876543210" }
     */
    @PostMapping("/mobile/generate-otp")
    public EncryptedResponse generateMobileOtp(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record MobileOtpRequest(String txnId, String mobile) {
            }
            var body = Json.deserialize(MobileOtpRequest.class, req.data());

            String newTxnId = abhaService.generateMobileOtp(body.txnId(), body.mobile());

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "txnId", newTxnId,
                    "message", "OTP sent to mobile number"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Verify Mobile OTP and complete ABHA creation
     * Request: { "txnId": "uuid", "otp": "123456" }
     */
    @PostMapping("/mobile/verify-otp")
    public EncryptedResponse verifyMobileOtp(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record VerifyMobileRequest(String txnId, String otp) {
            }
            var body = Json.deserialize(VerifyMobileRequest.class, req.data());

            AbhaProfileResponse profile = abhaService.verifyMobileOtp(body.txnId(), body.otp());

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "abhaNumber", profile.abhaNumber() != null ? profile.abhaNumber() : "",
                    "abhaAddress", profile.preferredAbhaAddress() != null ? profile.preferredAbhaAddress() : "",
                    "name", profile.name() != null ? profile.name() : "",
                    "gender", profile.gender() != null ? profile.gender() : "",
                    "yearOfBirth", profile.yearOfBirth() != null ? profile.yearOfBirth() : "",
                    "mobile", profile.mobile() != null ? profile.mobile() : "",
                    "isNew", true,
                    "message", "ABHA created successfully"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    // ======================= LINK EXISTING ABHA =======================

    /**
     * Search existing ABHA and send OTP
     * Request: { "abhaAddress": "name@abdm" }
     */
    @PostMapping("/link/search")
    public EncryptedResponse searchAbha(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record SearchRequest(String abhaAddress) {
            }
            var body = Json.deserialize(SearchRequest.class, req.data());

            String txnId = abhaService.searchAbhaAndSendOtp(body.abhaAddress());

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "txnId", txnId,
                    "message", "OTP sent to ABHA-linked mobile number"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    /**
     * Verify OTP and get ABHA profile for linking
     * Request: { "txnId": "uuid", "otp": "123456" }
     */
    @PostMapping("/link/verify")
    public EncryptedResponse verifyAbhaLink(@RequestBody EncryptedRequest req) throws Exception {
        try {
            record VerifyLinkRequest(String txnId, String otp) {
            }
            var body = Json.deserialize(VerifyLinkRequest.class, req.data());

            AbhaProfileResponse profile = abhaService.verifyAbhaLoginOtp(body.txnId(), body.otp());

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "abhaNumber", profile.abhaNumber(),
                    "abhaAddress", profile.preferredAbhaAddress(),
                    "name", profile.name() != null ? profile.name() : "",
                    "gender", profile.gender() != null ? profile.gender() : "",
                    "yearOfBirth", profile.yearOfBirth() != null ? profile.yearOfBirth() : "",
                    "mobile", profile.mobile() != null ? profile.mobile() : "",
                    "message", "ABHA verified successfully"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }

    // ======================= SAVE ABHA TO PATIENT =======================

    /**
     * Save ABHA details to patient's TenantPatient record
     * Request: { "tenantPatientId": 123, "abhaNumber": "12-3456-7890-1234",
     * "abhaAddress": "name@abdm" }
     */
    @PostMapping("/save")
    public EncryptedResponse saveAbhaToPatient(
            @RequestBody EncryptedRequest req,
            HttpServletRequest request) throws Exception {
        try {
            record SaveAbhaRequest(Long tenantPatientId, String abhaNumber, String abhaAddress) {
            }
            var body = Json.deserialize(SaveAbhaRequest.class, req.data());

            User loggedInUser = (User) request.getAttribute("user");

            TenantPatient tenantPatient = tenantPatientRepository.findById(body.tenantPatientId())
                    .orElseThrow(() -> new RuntimeException("Patient not found"));

            // Verify patient belongs to same tenant
            if (!tenantPatient.getTenant().getId().equals(loggedInUser.getTenant().getId())) {
                throw new RuntimeException("Unauthorized: Patient belongs to different tenant");
            }

            // Update ABHA fields
            tenantPatient.setAbhaNumber(body.abhaNumber());
            tenantPatient.setAbhaAddress(body.abhaAddress());
            tenantPatient.setAbhaLinked(true);
            tenantPatient.setAbhaVerifiedAt(Instant.now());

            tenantPatientRepository.save(tenantPatient);

            return new EncryptedResponse(Map.of(
                    "success", true,
                    "message", "ABHA linked to patient successfully"));
        } catch (RuntimeException e) {
            return new EncryptedResponse(Map.of(
                    "success", false,
                    "error", e.getMessage()));
        }
    }
}