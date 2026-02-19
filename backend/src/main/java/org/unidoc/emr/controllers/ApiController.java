package org.unidoc.emr.controllers;

import java.util.HashMap;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;
import org.unidoc.emr.models.User;
import org.unidoc.emr.payloads.response.EncryptedResponse;
import org.unidoc.emr.payloads.response.UserResponse;

import jakarta.servlet.http.HttpServletRequest;

@RestController
public class ApiController {

  @PostMapping("/verify")
  public <json> EncryptedResponse verifyUser(HttpServletRequest req)
      throws Exception {
    User user = (User) req.getAttribute("user");

    
    UserResponse userResponse = new UserResponse(user);

    var result = new HashMap<String, Object>();
    result.put("verified", true);
    result.put("user", userResponse);
    return new EncryptedResponse(result);
  }

}
