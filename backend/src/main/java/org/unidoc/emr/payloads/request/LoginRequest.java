package org.unidoc.emr.payloads.request;

public record LoginRequest(String username, String password, String otp, String captcha,
        String fp, Boolean resend, String fcmToken) {
}
