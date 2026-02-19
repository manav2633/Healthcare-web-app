package org.unidoc.emr.security.jwt;

import java.util.Date;
import java.util.Optional;

import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.MalformedJwtException;
import io.jsonwebtoken.UnsupportedJwtException;
import io.jsonwebtoken.security.Keys;
import io.jsonwebtoken.security.Password;
import io.jsonwebtoken.security.SecurityException;

@Component
public class JwtActions {
  Password secretKey;

  @Value("${app.jwt-secret}")
  void setJwtSecretKey(String jwtSecretKey) {
    this.secretKey = Keys.password(jwtSecretKey.toCharArray());
  }

  @Value("${app.jwt-expiration-millis}")
  long jwtExpirationMillis;

  public String generate(Jwt jwt) {
    var expirationTimestamp = jwt.expirationTimestamp() == null
        ? jwt.issuedAtTimestamp() + jwtExpirationMillis
        : jwt.expirationTimestamp();
    return Jwts
        .builder()
        .subject(jwt.subject())
        .claim("fp", jwt.fp())
        .issuedAt(new Date(jwt.issuedAtTimestamp()))
        .expiration(new Date(expirationTimestamp))
        .encryptWith(secretKey, Jwts.KEY.PBES2_HS512_A256KW, Jwts.ENC.A256GCM)
        .compact();
  }

  public Optional<Jwt> validate(String token, String fpFromRequest) {
    if (StringUtils.isBlank(token) || "null".equals(token)) {
      return Optional.empty();
    }
    try {
      Claims claims = Jwts.parser().decryptWith(secretKey).build()
          .parseEncryptedClaims(token).getPayload();
      String fpFromClaim = claims.get("fp", String.class);
      if (!fpFromClaim.equals(fpFromRequest)) {
        System.err.println("! F P");
        return Optional.empty();
      }
      String subject = claims.getSubject();
      long issuedAtTimestamp = claims.getIssuedAt().getTime();
      long expirationTimestamp = claims.getExpiration().getTime();
      return Optional
          .of(new Jwt(subject, fpFromClaim, issuedAtTimestamp, expirationTimestamp));
    } catch (SecurityException e) {
      System.err.println("JWT validation error: invalid signature |" + e.getMessage());
    } catch (MalformedJwtException e) {
      System.err.println("JWT validation error: invalid token |" + e.getMessage());
    } catch (ExpiredJwtException e) {
      System.err.println("JWT validation error: expired token |" + e.getMessage());
    } catch (UnsupportedJwtException e) {
      System.err.println("JWT validation error: unsupported token |" + e.getMessage());
    } catch (IllegalArgumentException e) {
      System.err.println("JWT validation error: empty claims |" + e.getMessage());
    }
    return Optional.empty();
  }
}
