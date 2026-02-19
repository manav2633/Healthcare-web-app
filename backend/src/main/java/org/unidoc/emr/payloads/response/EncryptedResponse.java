package org.unidoc.emr.payloads.response;

import org.unidoc.emr.utils.Json;

public class EncryptedResponse {
  private final String message;

  public EncryptedResponse(Object obj) throws Exception {
    this.message = Json.serialize(obj);
  }

  public String getMessage() {
    return message;
  }
}