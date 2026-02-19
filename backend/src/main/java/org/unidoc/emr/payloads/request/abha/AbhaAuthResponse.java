package org.unidoc.emr.payloads.request.abha;

public record AbhaAuthResponse(String accessToken,
        String tokenType,
        Long expiresIn, String response) {
}
