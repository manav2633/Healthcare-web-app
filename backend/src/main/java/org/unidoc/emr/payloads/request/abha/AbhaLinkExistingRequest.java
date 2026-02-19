package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonProperty;

/**
 * Request DTO for linking existing ABHA
 * Used for patients who already have ABHA number
 */
public record AbhaLinkExistingRequest(
        @JsonProperty("abhaNumber") String abhaNumber,
        @JsonProperty("abhaAddress") String abhaAddress) {
}
