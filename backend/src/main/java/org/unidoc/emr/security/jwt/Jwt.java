package org.unidoc.emr.security.jwt;

public record Jwt(String subject, String fp, long issuedAtTimestamp,
        Long expirationTimestamp) {
}
