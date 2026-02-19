package org.unidoc.emr.utils;

import org.unidoc.emr.crypto.Crypto;
import org.unidoc.emr.exceptions.BadRequestException;
import org.springframework.stereotype.Component;
import com.fasterxml.jackson.databind.ObjectMapper;

@Component
public class Json {
  public static final ObjectMapper mapper = new ObjectMapper();
  private static final Crypto crypto = new Crypto();

  static {
    mapper.findAndRegisterModules();
  }

  // Existing method - encrypts then serializes (UNCHANGED)
  public static String serialize(Object obj) throws Exception {
    String jsonString = mapper.writer().writeValueAsString(obj);
    return crypto.encrypt(jsonString);
  }

  // Existing method - decrypts THEN deserializes (for EncryptedRequest - UNCHANGED)
  public static <T> T deserialize(Class<T> tDotClass, String str) throws Exception {
    String decryptedString = crypto.decrypt(str);
    if (decryptedString == null) {
      throw new BadRequestException("Could not read request data");
    }
    return mapper.readerFor(tDotClass).readValue(decryptedString);
  }

  // NEW method - deserializes WITHOUT decryption (for FormData already decrypted)
  public static <T> T deserializeWithoutDecryption(Class<T> tDotClass, String jsonString) throws Exception {
    if (jsonString == null) {
      throw new BadRequestException("Could not read request data");
    }
    return mapper.readerFor(tDotClass).readValue(jsonString);
  }
}