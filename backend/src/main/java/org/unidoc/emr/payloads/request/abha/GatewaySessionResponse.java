package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Response DTO for Gateway session token
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record GatewaySessionResponse(
        @JsonProperty("accessToken") String accessToken,
        @JsonProperty("expiresIn") Long expiresIn,
        @JsonProperty("tokenType") String tokenType) {
}
