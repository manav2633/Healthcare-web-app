package org.unidoc.emr.payloads.request.abha;

public record AbhaVerifyOtpRequest(String otp,
        String txnId) {

}