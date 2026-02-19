package org.unidoc.emr.payloads.request;

public record Captcha(String username, String password, String otp, String captcha,
        String fp, String roleId, Boolean isLogin, String uuid) {

}
