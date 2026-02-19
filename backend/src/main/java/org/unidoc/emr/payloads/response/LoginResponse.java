package org.unidoc.emr.payloads.response;

import org.unidoc.emr.models.User;

public record LoginResponse(String token, User user) {
}
