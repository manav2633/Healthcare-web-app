package org.unidoc.emr.payloads.request.abha;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.util.List;

/**
 * Response DTO for ABHA profile after enrollment
 */
@JsonIgnoreProperties(ignoreUnknown = true)
public record AbhaProfileResponse(
        @JsonProperty("ABHANumber") String abhaNumber,
        @JsonProperty("preferredAbhaAddress") String preferredAbhaAddress,
        @JsonProperty("name") String name,
        @JsonProperty("firstName") String firstName,
        @JsonProperty("middleName") String middleName,
        @JsonProperty("lastName") String lastName,
        @JsonProperty("gender") String gender,
        @JsonProperty("dayOfBirth") String dayOfBirth,
        @JsonProperty("monthOfBirth") String monthOfBirth,
        @JsonProperty("yearOfBirth") String yearOfBirth,
        @JsonProperty("mobile") String mobile,
        @JsonProperty("email") String email,
        @JsonProperty("address") String address,
        @JsonProperty("districtName") String districtName,
        @JsonProperty("stateName") String stateName,
        @JsonProperty("pinCode") String pinCode,
        @JsonProperty("kycPhoto") String kycPhoto,
        @JsonProperty("profilePhoto") String profilePhoto,
        @JsonProperty("abhaStatus") String abhaStatus,
        @JsonProperty("phrAddress") List<String> phrAddress,
        @JsonProperty("txnId") String txnId,
        @JsonProperty("token") String token,
        @JsonProperty("refreshToken") String refreshToken,
        @JsonProperty("expiresIn") Long expiresIn,
        @JsonProperty("refreshExpiresIn") Long refreshExpiresIn,
        @JsonProperty("message") String message,
        @JsonProperty("isNew") Boolean isNew) {
}
