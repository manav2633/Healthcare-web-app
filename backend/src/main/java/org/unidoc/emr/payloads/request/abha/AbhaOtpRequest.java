package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Request DTO for generating OTP via Aadhaar
 * Used with /enrollment/request/otp endpoint
 * 
 * ABDM v3 API Format:
 * - scope: ["abha-enrol", "mobile-verify"] or ["abha-enrol"]
 * - loginHint: "aadhaar" for Aadhaar-based enrollment
 * - loginId: Aadhaar number (12 digits)
 * - otpSystem: "aadhaar" for Aadhaar OTP
 */
public record AbhaOtpRequest(
        @JsonProperty("txnId") String txnId,
        @JsonProperty("scope") String[] scope,
        @JsonProperty("loginHint") String loginHint,
        @JsonProperty("loginId") String loginId,
        @JsonProperty("otpSystem") String otpSystem) {
    /**
     * Create request for Aadhaar OTP generation
     * POST /enrollment/request/otp
     */
    public static AbhaOtpRequest forAadhaar(String aadhaarNumber) {
        return new AbhaOtpRequest(
                null,
                new String[] { "abha-enrol" },
                "aadhaar",
                aadhaarNumber,
                "aadhaar");
    }

    /**
     * Create request for Mobile OTP generation (after Aadhaar verification)
     * POST /enrollment/request/otp
     */
    public static AbhaOtpRequest forMobile(String txnId, String mobile) {
        return new AbhaOtpRequest(
                txnId,
                new String[] { "abha-enrol", "mobile-verify" },
                "mobile",
                mobile,
                "abdm");
    }
}
