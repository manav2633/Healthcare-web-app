package org.unidoc.emr.security;

import java.util.Arrays;

import org.unidoc.emr.security.filters.AuthHeaderFilter;
import org.unidoc.emr.security.jwt.AuthEntryPointJwt;
import org.unidoc.emr.security.jwt.AuthTokenFilter;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import static org.springframework.security.web.util.matcher.AntPathRequestMatcher.antMatcher;

@Configuration
public class WebSecurityConfig {

  @Value("${spring.profiles.active}")
  private String activeProfile;

  @Autowired
  private AuthEntryPointJwt jwtEntryPoint;

  @Bean
  AuthTokenFilter authenticationJwtTokenFilter() {
    return new AuthTokenFilter();
  }

  @Bean
  AuthenticationManager authenticationManager(AuthenticationConfiguration config)
      throws Exception {
    return config.getAuthenticationManager();
  }

  @Bean
  BCryptPasswordEncoder passwordEncoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
    CorsConfiguration configuration = new CorsConfiguration();
    if ("dev".equals(activeProfile) || "prod".equals(activeProfile)) {
      configuration.setAllowedOrigins(Arrays.asList("*"));
    } else if ("staging".equals(activeProfile)) {

      configuration.setAllowedOrigins(Arrays.asList("*"));
    }
    configuration.setAllowedMethods(Arrays.asList("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
    configuration.setAllowedHeaders(Arrays.asList("*"));
    UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
    source.registerCorsConfiguration("/**", configuration);

    http
        .headers(
            configurer ->

            configurer
                .xssProtection(it -> it.disable())
                .frameOptions(it -> it.disable()))
        .cors(configurer -> configurer.configurationSource(source))
        .csrf(configurer -> configurer.disable())
        .sessionManagement(
            configurer -> configurer
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .exceptionHandling(
            configurer -> configurer.authenticationEntryPoint(jwtEntryPoint))
        .authorizeHttpRequests(registry -> registry
            .requestMatchers(
                antMatcher("/auth/**"),
                antMatcher("/files/**"),
                antMatcher("/api/pdf/**"),
                antMatcher("/api/calculators/**"),
                antMatcher("/prescription/**"),
                antMatcher("/terms/**"),
                antMatcher("/privacy/**"),
                antMatcher("/faq/**"),
                antMatcher("/feedback/**"),
                antMatcher("/about/**"),
                antMatcher("/contact/**"),
                antMatcher("/pre-operative-note/**"),
                antMatcher("/pre-operative-note/generate-pdf"),
                antMatcher("/ot-note/**"),
                antMatcher("/ot-note/generate-pdf"),
                antMatcher("/public-apis/**"), //added for public APIs
                antMatcher("/cms/**"), //added for cms pages
                antMatcher("/vaccination/**"), //added for cms pages
                antMatcher("/patient-vaccination/**"), //added for cms pages
                antMatcher("/services/**"), 
                antMatcher("/billing-master/**"), 
                antMatcher("/patients"), 
                antMatcher("/ot-note/test/**"))
            .permitAll()
            .anyRequest().authenticated())
        .addFilterBefore(authenticationJwtTokenFilter(),
            UsernamePasswordAuthenticationFilter.class)
        .addFilterBefore(new AuthHeaderFilter(), AuthTokenFilter.class);

    return http.build();
  }

}
