package org.unidoc.emr.payloads.request.abha;

public record AbhaCreateRequest(
        String txnId,
        String firstName,
        String lastName,
        String gender,
        String yearOfBirth,
        String stateCode,
        String districtCode) {
}