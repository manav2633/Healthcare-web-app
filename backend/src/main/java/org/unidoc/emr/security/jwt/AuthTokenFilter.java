package org.unidoc.emr.security.jwt;

import java.io.IOException;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.lang.NonNull;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;
import org.unidoc.emr.exceptions.UnauthorizedException;
import org.unidoc.emr.models.User;
import org.unidoc.emr.repositories.UserRepository;
import org.unidoc.emr.security.services.SecurityUserService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

public class AuthTokenFilter extends OncePerRequestFilter {

  static final long TEN_MINS_IN_MILLIS = 10 * 60 * 1000;

  @Value("${spring.profiles.active}")
  private String activeProfile;

  @Value("${app.jwt-expiration-millis}")
  long jwtExpirationMillis;

  @Autowired
  private JwtActions jwtActions;

  @Autowired
  UserRepository userRepository;

  @Autowired
  private SecurityUserService securityUserService;

  @Override
  protected void doFilterInternal(
      @NonNull HttpServletRequest request,
      @NonNull HttpServletResponse response,
      @NonNull FilterChain filterChain) throws ServletException, IOException {

    String fpFromRequest = request.getHeader("fp");
    Optional<Jwt> optJwt = Optional.empty();
    try {
      String token = parseJwt(request);
      optJwt = jwtActions.validate(token, fpFromRequest);
      if (optJwt.isEmpty()) {
        return;
      }
      Jwt jwt = optJwt.get();
      String username = jwt.subject();
      User user = userRepository.findByUsernameWithRelations(username);
      matchTimestampWithDb(user, jwt.issuedAtTimestamp());
      setAuthentication(request, username);
      request.setAttribute("user", user);

      // send a new token if current one is about to expire in 5 mins or less
      if (jwt.expirationTimestamp()
          - System.currentTimeMillis() <= TEN_MINS_IN_MILLIS) {
        // new token will have unchanged issuedAtTimestamp, but extended
        // expirationTimestamp
        var newExpirationTimestamp = System.currentTimeMillis() + jwtExpirationMillis;
        var newJwt = new Jwt(
            jwt.subject(), jwt.fp(), jwt.issuedAtTimestamp(), newExpirationTimestamp);
        String newToken = jwtActions.generate(newJwt);
        response.setHeader("X-Ref", newToken);
        response.setHeader("Access-Control-Expose-Headers", "X-Ref");
      }
    } catch (Exception ex) {
      System.err.println("--- Caught in AuthTokenFilter: " + ex.getMessage());
    } finally {
      filterChain.doFilter(request, response);
    }

  }

  private void setAuthentication(HttpServletRequest request, String username) {
    UserDetails userDetails = securityUserService.loadUserByUsername(username);
    var auth = new UsernamePasswordAuthenticationToken(userDetails, null,
        userDetails.getAuthorities());
    auth.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
    SecurityContextHolder.getContext().setAuthentication(auth);
  }

  private void matchTimestampWithDb(User user, long timestamp)
      throws UnauthorizedException {
    if (activeProfile.equals("dev")) {
      return;
    }
    long differenceInMillis = user.getJwtTimestamp() - timestamp;
    if (Math.abs(differenceInMillis) > 2000) {
      System.err.println("! M T");
      throw new UnauthorizedException("Invalid token");
    }
  }

  private String parseJwt(HttpServletRequest request) {
    String headerAuth = request.getHeader("Authorization");
    if (StringUtils.hasText(headerAuth) && headerAuth.startsWith("Bearer ")) {
      return headerAuth.substring(7, headerAuth.length());
    }
    return null;
  }

}
