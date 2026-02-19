package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response DTO for OTP generation
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record AbhaOtpResponse(
        @JsonProperty("txnId") String txnId,
        @JsonProperty("message") String message) {
}
