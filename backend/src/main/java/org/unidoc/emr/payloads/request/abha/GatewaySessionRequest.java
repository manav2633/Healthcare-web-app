package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Request DTO for Gateway session token
 */
public record GatewaySessionRequest(
        @JsonProperty("clientId") String clientId,
        @JsonProperty("clientSecret") String clientSecret,
        @JsonProperty("grantType") String grantType) {
    public static GatewaySessionRequest create(String clientId, String clientSecret) {
        return new GatewaySessionRequest(clientId, clientSecret, "client_credentials");
    }
}
