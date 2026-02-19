package org.unidoc.emr.services;

import java.util.Random;

import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.unidoc.emr.exceptions.BadRequestException;
import org.unidoc.emr.models.User;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.security.jwt.Jwt;
import org.unidoc.emr.security.jwt.JwtActions;

import kotlin.text.Regex;

@Service
public class UserService {

  @Autowired
  AuthenticationManager authenticationManager;

  @Autowired
  UserRepository userRepo;

  @Autowired
  JwtActions jwtActions;

  static final String UPPERCASE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ";
  static final String LOWERCASE_ALPHABET = "abcdefghjkmnpqrstuvwxyz";
  static final String DIGITS = "123456789";
  static final String SPECIAL_CHARACTERS = "$@";

  public void validatePassword(String password) throws Exception {
    if (StringUtils.isBlank(password) || password.length() < 8) {
      throw new BadRequestException("Invalid password");
    }
  }

  public boolean isValidRegex(String inputString, String pattern) {
    var regex = new Regex(pattern);
    return regex.matches(inputString);
  }

  public User authenticateUser(String username, String password)
      throws Exception {

    userRepo.findByUsername(username);

    Authentication authentication = authenticationManager
        .authenticate(new UsernamePasswordAuthenticationToken(username, password));
    SecurityContextHolder.getContext().setAuthentication(authentication);

    return userRepo.findByUsername(username);

  }

  public String generateJwt(User user, String fp, Long expirationTimestamp) {
    long now = System.currentTimeMillis();
    String jwt = jwtActions.generate(new Jwt(user.getUsername(), fp, now, expirationTimestamp));
    user.setJwtTimestamp(now);

    return jwt;
  }

  public static String generatePassword() {
    StringBuffer passBuffer = new StringBuffer();
    Random random = new Random();
    int index = random.nextInt(UPPERCASE_ALPHABET.length());
    passBuffer.append(UPPERCASE_ALPHABET.charAt(index));
    index = random.nextInt(LOWERCASE_ALPHABET.length());
    passBuffer.append(LOWERCASE_ALPHABET.charAt(index));
    for (int i = 0; i < 3; ++i) {
      index = random.nextInt(LOWERCASE_ALPHABET.length());
      passBuffer.append(LOWERCASE_ALPHABET.charAt(index));
    }
    index = random.nextInt(SPECIAL_CHARACTERS.length());
    passBuffer.append(SPECIAL_CHARACTERS.charAt(index));
    for (int i = 0; i < 3; ++i) {
      index = random.nextInt(DIGITS.length());
      passBuffer.append(DIGITS.charAt(index));
    }
    return passBuffer.toString();
  }

  @Transactional
  public void verifyUuid(String requestUuid, Long userId) throws Exception {
    var user = userRepo.findLockedById(userId);
    var userUuid = user.getUuid();
    if (StringUtils.isBlank(requestUuid) || StringUtils.isBlank(userUuid)
        || !requestUuid.equals(userUuid)) {
      throw new BadRequestException("Invalid request. Please try again.");
    }
    user.setUuid(null);
    userRepo.save(user);
  }

}
