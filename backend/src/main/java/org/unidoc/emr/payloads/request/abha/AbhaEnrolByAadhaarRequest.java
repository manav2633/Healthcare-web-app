package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Request DTO for ABHA enrollment via Aadhaar OTP verification
 * Used with /enrollment/enrol/byAadhaar endpoint
 */
public record AbhaEnrolByAadhaarRequest(
        @JsonProperty("authData") AuthData authData,
        @JsonProperty("consent") Consent consent) {
    public record AuthData(
            @JsonProperty("authMethods") String[] authMethods,
            @JsonProperty("otp") OtpData otp) {
    }

    public record OtpData(
            @JsonProperty("txnId") String txnId,
            @JsonProperty("otpValue") String otpValue,
            @JsonProperty("mobile") String mobile) {
    }

    public record Consent(
            @JsonProperty("code") String code,
            @JsonProperty("version") String version) {
    }

    public static AbhaEnrolByAadhaarRequest create(String txnId, String otp, String mobile) {
        return new AbhaEnrolByAadhaarRequest(
                new AuthData(
                        new String[] { "otp" },
                        new OtpData(txnId, otp, mobile)),
                new Consent("abha-enrollment", "1.4"));
    }
}
