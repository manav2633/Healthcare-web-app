package org.unidoc.emr.service;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.HttpServerErrorException;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;
import org.unidoc.emr.config.AbdmConfig;
import org.unidoc.emr.payloads.request.abha.*;

import javax.crypto.Cipher;
import javax.crypto.spec.OAEPParameterSpec;
import javax.crypto.spec.PSource;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.MGF1ParameterSpec;
import java.security.spec.X509EncodedKeySpec;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;

/**
 * ABHA Service implementing ABDM v3 APIs for ABHA enrollment
 * 
 * Flow:
 * 1. Get Gateway Token -> /gateway/v0.5/sessions
 * 2. Get Public Key for encryption -> /enrollment/public/certificate
 * 3. Generate Aadhaar OTP (encrypted) -> /enrollment/request/otp
 * 4. Verify Aadhaar OTP & Enroll -> /enrollment/enrol/byAadhaar
 * 
 * Sandbox URLs:
 * - Gateway: https://dev.abdm.gov.in/gateway/v0.5/sessions
 * - ABHA: https://abhasbx.abdm.gov.in/abha/api/v3/...
 */
@Service
public class AbhaService {

    private static final Logger log = LoggerFactory.getLogger(AbhaService.class);

    @Autowired
    private AbdmConfig abdmConfig;

    @Autowired
    private RestTemplate restTemplate;

    // Cache for gateway token
    private String cachedToken;
    private Instant tokenExpiry;

    // Cache for public key
    private String cachedPublicKey;
    private Instant publicKeyExpiry;

    /**
     * Step 1: Get Gateway Session Token
     * POST https://dev.abdm.gov.in/gateway/v0.5/sessions
     */
    public String getGatewayToken() {
        // Return cached token if still valid
        if (cachedToken != null && tokenExpiry != null && Instant.now().isBefore(tokenExpiry)) {
            log.debug("Using cached gateway token");
            return cachedToken;
        }

        log.info("Fetching new gateway session token");
        var headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);

        var requestBody = GatewaySessionRequest.create(
                abdmConfig.getClientId(),
                abdmConfig.getClientSecret());

        var request = new HttpEntity<>(requestBody, headers);

        try {
            log.debug("Calling: {}", abdmConfig.getGatewaySessionUrl());
            GatewaySessionResponse response = restTemplate.postForObject(
                    abdmConfig.getGatewaySessionUrl(),
                    request,
                    GatewaySessionResponse.class);

            if (response == null || response.accessToken() == null) {
                throw new RuntimeException("Failed to get gateway token - null response");
            }

            cachedToken = response.accessToken();
            // Set expiry 5 minutes before actual expiry for safety
            tokenExpiry = Instant.now().plusSeconds(response.expiresIn() - 300);

            log.info("Gateway token obtained successfully, expires in {} seconds", response.expiresIn());
            return cachedToken;

        } catch (HttpServerErrorException.ServiceUnavailable e) {
            log.error("ABDM Gateway service unavailable (503)", e);
            throw new RuntimeException("ABDM service is temporarily unavailable. Please try again later.");
        } catch (HttpClientErrorException.Unauthorized e) {
            log.error("ABDM Gateway authentication failed (401)", e);
            throw new RuntimeException("ABDM authentication failed. Please check credentials.");
        } catch (HttpClientErrorException.Forbidden e) {
            log.error("ABDM Gateway access forbidden (403) - likely geo-restriction", e);
            throw new RuntimeException(
                    "ABDM service is not available from this location. ABDM APIs are restricted to India only.");
        } catch (RestClientException e) {
            String errorMsg = e.getMessage();
            log.error("Failed to connect to ABDM Gateway: {}", errorMsg);
            // Check for geo-restriction in CloudFront error
            if (errorMsg != null && (errorMsg.contains("403") || errorMsg.contains("block access from your country"))) {
                throw new RuntimeException(
                        "ABDM service is not available from this location. ABDM APIs are restricted to India only.");
            }
            throw new RuntimeException("Failed to connect to ABDM service: " + errorMsg);
        }
    }

    /**
     * Get ABDM Public Key for RSA encryption
     * GET /profile/public/certificate (ABHA v3 API)
     * 
     * Note: Using hardcoded key for now as API returns inconsistent results
     */
    public String getPublicKey() {
        // ALWAYS use the verified sandbox public key (from curl test)
        // The API sometimes returns truncated/different keys causing "Invalid LoginId"
        // errors
        log.info("Using verified ABDM sandbox public key");
        String rawKey = "MIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAstWB95C5pHLXiYW59qyO4Xb+59KYVm9Hywbo77qETZVAyc6VIsxU+UWhd/k/YtjZibCznB+HaXWX9TVTFs9Nwgv7LRGq5uLczpZQDrU7dnGkl/urRA8p0Jv/f8T0MZdFWQgks91uFffeBmJOb58u68ZRxSYGMPe4hb9XXKDVsgoSJaRNYviH7RgAI2QhTCwLEiMqIaUX3p1SAc178ZlN8qHXSSGXvhDR1GKM+y2DIyJqlzfik7lD14mDY/I4lcbftib8cv7llkybtjX1AayfZp4XpmIXKWv8nRM488/jOAF81Bi13paKgpjQUUuwq9tb5Qd/DChytYgBTBTJFe7irDFCmTIcqPr8+IMB7tXA3YXPp3z605Z6cGoYxezUm2Nz2o6oUmarDUntDhq/PnkNergmSeSvS8gD9DHBuJkJWZweG3xOPXiKQAUBr92mdFhJGm6fitO5jsBxgpmulxpG0oKDy9lAOLWSqK92JMcbMNHn4wRikdI9HSiXrrI7fLhJYTbyU3I4v5ESdEsayHXuiwO/1C8y56egzKSw44GAtEpbAkTNEEfK5H5R0QnVBIXOvfeF4tzGvmkfOO6nNXU3o/WAdOyV3xSQ9dqLY5MEL4sJCGY1iJBIAQ452s8v0ynJG5Yq+8hNhsCVnklCzAlsIzQpnSVDUVEzv17grVAw078CAwEAAQ==";
        return formatAsPem(rawKey);
    }

    /**
     * Format raw public key content as PEM
     */
    private String formatAsPem(String keyContent) {
        // Remove any existing formatting
        String cleanKey = keyContent
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s+", "");

        // Add proper PEM formatting with 64-char lines
        StringBuilder pem = new StringBuilder("-----BEGIN PUBLIC KEY-----\n");
        for (int i = 0; i < cleanKey.length(); i += 64) {
            pem.append(cleanKey.substring(i, Math.min(i + 64, cleanKey.length()))).append("\n");
        }
        pem.append("-----END PUBLIC KEY-----");
        return pem.toString();
    }

    /**
     * DTO for public key response
     */
    private record PublicKeyResponse(String publicKey) {
    }

    /**
     * Encrypt data using ABDM RSA public key with OAEP padding
     * ABDM uses RSA/ECB/OAEPWithSHA-1AndMGF1Padding
     */
    private String encryptWithPublicKey(String data) {
        try {
            String publicKeyPem = getPublicKey();

            log.info("Encrypting data (length: {}) with public key", data.length());

            // Remove PEM headers and decode
            String publicKeyContent = publicKeyPem
                    .replace("-----BEGIN PUBLIC KEY-----", "")
                    .replace("-----END PUBLIC KEY-----", "")
                    .replaceAll("\\s+", "");

            log.debug("Public key content length: {}, first 20 chars: {}",
                    publicKeyContent.length(), publicKeyContent.substring(0, Math.min(20, publicKeyContent.length())));

            byte[] keyBytes = Base64.getDecoder().decode(publicKeyContent);
            log.debug("Decoded key bytes length: {}", keyBytes.length);

            X509EncodedKeySpec keySpec = new X509EncodedKeySpec(keyBytes);
            KeyFactory keyFactory = KeyFactory.getInstance("RSA");
            PublicKey publicKey = keyFactory.generatePublic(keySpec);

            log.debug("RSA key size: {} bits",
                    ((java.security.interfaces.RSAPublicKey) publicKey).getModulus().bitLength());

            // ABDM requires OAEP padding with SHA-1 (not SHA-256)
            Cipher cipher = Cipher.getInstance("RSA/ECB/OAEPWithSHA-1AndMGF1Padding");
            OAEPParameterSpec oaepParams = new OAEPParameterSpec(
                    "SHA-1", "MGF1", MGF1ParameterSpec.SHA1, PSource.PSpecified.DEFAULT);
            cipher.init(Cipher.ENCRYPT_MODE, publicKey, oaepParams);
            byte[] encryptedBytes = cipher.doFinal(data.getBytes(java.nio.charset.StandardCharsets.UTF_8));

            String encrypted = Base64.getEncoder().encodeToString(encryptedBytes);
            log.info("Encrypted data length: {}, first 20 chars: {}", encrypted.length(),
                    encrypted.substring(0, Math.min(20, encrypted.length())));
            return encrypted;
        } catch (Exception e) {
            log.error("Failed to encrypt data: {}", e.getMessage(), e);
            throw new RuntimeException("Encryption failed: " + e.getMessage());
        }
    }

    /**
     * Step 2: Generate Aadhaar OTP
     * 
     * ABHA v3 API: POST /enrollment/request/otp
     * 
     * @param aadhaarNumber 12-digit Aadhaar number
     * @return Transaction ID for OTP verification
     */
    public String generateAadhaarOtp(String aadhaarNumber) {
        log.info("Generating Aadhaar OTP for Aadhaar: {}****{}",
                aadhaarNumber.substring(0, 4),
                aadhaarNumber.substring(8));

        var token = getGatewayToken();
        var headers = createHeaders(token);
        System.out.println(aadhaarNumber);
        // ABHA v3 API format - requires encrypted Aadhaar
        String encryptedAadhaar = encryptWithPublicKey(aadhaarNumber);

        var requestBody = Map.of(
                "scope", new String[] { "abha-enrol" },
                "loginHint", "aadhaar",
                "loginId", encryptedAadhaar,
                "otpSystem", "aadhaar");

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/enrollment/request/otp";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null || !response.containsKey("txnId")) {
                throw new RuntimeException("Failed to generate OTP - invalid response: " + response);
            }

            String txnId = (String) response.get("txnId");
            log.info("Aadhaar OTP sent successfully, txnId: {}", txnId);
            return txnId;

        } catch (HttpClientErrorException e) {
            String errorBody = e.getResponseBodyAsString();
            log.error("Failed to generate Aadhaar OTP: {} - {}", e.getStatusCode(), errorBody);

            if (errorBody.contains("Invalid Aadhaar") || errorBody.contains("invalid aadhaar")) {
                throw new RuntimeException("Invalid Aadhaar number. Please check and try again.");
            }
            throw handleClientError(e, "generate Aadhaar OTP");
        } catch (HttpServerErrorException e) {
            log.error("ABDM server error: {}", e.getResponseBodyAsString());
            throw new RuntimeException("ABDM service error. Please try again later.");
        }
    }

    /**
     * Step 3: Verify Aadhaar OTP and get user details
     * 
     * ABHA v3 API: POST /enrollment/enrol/byAadhaar
     * 
     * @param txnId Transaction ID from OTP generation
     * @param otp   OTP received on Aadhaar-linked mobile
     * @return Transaction ID for next step
     */
    public String verifyAadhaarOtp(String txnId, String otp) {
        log.info("Verifying Aadhaar OTP");

        var token = getGatewayToken();
        var headers = createHeaders(token);

        // Encrypt OTP
        String encryptedOtp = encryptWithPublicKey(otp);

        var requestBody = Map.of(
                "authData", Map.of(
                        "authMethods", new String[] { "otp" },
                        "otp", Map.of(
                                "txnId", txnId,
                                "otpValue", encryptedOtp)),
                "consent", Map.of(
                        "code", "abha-enrollment",
                        "version", "1.4"));

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/enrollment/enrol/byAadhaar";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null || !response.containsKey("txnId")) {
                throw new RuntimeException("Failed to verify OTP - invalid response");
            }

            String newTxnId = (String) response.get("txnId");
            log.info("Aadhaar OTP verified successfully, txnId: {}", newTxnId);
            return newTxnId;

        } catch (HttpClientErrorException e) {
            log.error("Failed to verify OTP: {} - {}", e.getStatusCode(), e.getResponseBodyAsString());
            if (e.getResponseBodyAsString().contains("Invalid OTP")
                    || e.getResponseBodyAsString().contains("wrong otp")) {
                throw new RuntimeException("Invalid OTP. Please check and try again.");
            }
            throw handleClientError(e, "verify Aadhaar OTP");
        }
    }

    /**
     * Step 4: Generate Mobile OTP (for mobile verification)
     * 
     * ABHA v3 API: POST /enrollment/request/otp (with mobile scope)
     */
    public String generateMobileOtpForAadhaar(String txnId, String mobile) {
        log.info("Generating Mobile OTP for: {}****{}", mobile.substring(0, 3), mobile.substring(7));

        var token = getGatewayToken();
        var headers = createHeaders(token);

        var requestBody = Map.of(
                "scope", new String[] { "abha-enrol", "mobile-verify" },
                "loginHint", "mobile",
                "loginId", mobile,
                "otpSystem", "abdm",
                "txnId", txnId);

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/enrollment/request/otp";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null || !response.containsKey("txnId")) {
                throw new RuntimeException("Failed to generate Mobile OTP");
            }

            String newTxnId = (String) response.get("txnId");
            log.info("Mobile OTP sent successfully");
            return newTxnId;

        } catch (HttpClientErrorException e) {
            log.error("Failed to generate Mobile OTP: {}", e.getResponseBodyAsString());
            throw handleClientError(e, "generate Mobile OTP");
        }
    }

    /**
     * Step 5: Verify Mobile OTP and Create ABHA
     * 
     * ABHA v3 API: POST /enrollment/auth/byAbdm
     */
    public AbhaProfileResponse verifyMobileOtpAndCreateAbha(String txnId, String otp) {
        log.info("Verifying Mobile OTP and creating ABHA");

        var token = getGatewayToken();
        var headers = createHeaders(token);

        String encryptedOtp = encryptWithPublicKey(otp);

        var requestBody = Map.of(
                "authData", Map.of(
                        "authMethods", new String[] { "otp" },
                        "otp", Map.of(
                                "txnId", txnId,
                                "otpValue", encryptedOtp)));

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/enrollment/auth/byAbdm";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null) {
                throw new RuntimeException("Failed to create ABHA");
            }

            // Parse response to AbhaProfileResponse
            return new AbhaProfileResponse(
                    (String) response.get("healthIdNumber"),
                    (String) response.get("healthId"),
                    (String) response.get("name"),
                    (String) response.get("firstName"),
                    (String) response.get("middleName"),
                    (String) response.get("lastName"),
                    (String) response.get("gender"),
                    (String) response.get("dayOfBirth"),
                    (String) response.get("monthOfBirth"),
                    (String) response.get("yearOfBirth"),
                    (String) response.get("mobile"),
                    (String) response.get("email"),
                    (String) response.get("address"),
                    (String) response.get("districtName"),
                    (String) response.get("stateName"),
                    (String) response.get("pincode"),
                    (String) response.get("kycPhoto"),
                    null, // profilePhoto
                    "ACTIVE",
                    null, // phrAddress
                    txnId,
                    (String) response.get("token"),
                    (String) response.get("refreshToken"),
                    null, null, // expires
                    "ABHA created successfully",
                    true // isNew
            );

        } catch (HttpClientErrorException e) {
            log.error("Failed to create ABHA: {}", e.getResponseBodyAsString());
            throw handleClientError(e, "create ABHA");
        }
    }

    /**
     * Combined: Verify Aadhaar OTP and Enroll (for simpler flow)
     * Uses HealthID v2 API for complete ABHA creation
     */
    public AbhaProfileResponse verifyAadhaarOtpAndEnroll(String txnId, String otp, String mobile) {
        log.info("Verifying Aadhaar OTP and enrolling ABHA");

        // Step 1: Verify Aadhaar OTP
        String newTxnId = verifyAadhaarOtp(txnId, otp);

        // Step 2: Generate Mobile OTP
        String mobileTxnId = generateMobileOtpForAadhaar(newTxnId, mobile);

        // For sandbox, mobile OTP is also 123456
        // Return with mobileTxnId so frontend can verify mobile OTP
        return new AbhaProfileResponse(
                null, null, null, null, null, null, null, null, null, null,
                mobile, null, null, null, null, null, null, null, null, null,
                mobileTxnId, null, null, null, null,
                "Mobile OTP sent. Please verify mobile OTP to complete ABHA creation.",
                false);
    }

    /**
     * Generate Mobile OTP (for mobile verification after Aadhaar OTP)
     * Uses controller's /mobile/generate-otp endpoint
     */
    public String generateMobileOtp(String txnId, String mobile) {
        log.info("Generating Mobile OTP for verification");
        // Delegate to the HealthID v2 method
        return generateMobileOtpForAadhaar(txnId, mobile);
    }

    /**
     * Verify Mobile OTP and complete ABHA creation
     * Uses HealthID v2 API
     */
    public AbhaProfileResponse verifyMobileOtp(String txnId, String otp) {
        log.info("Verifying Mobile OTP and creating ABHA");
        return verifyMobileOtpAndCreateAbha(txnId, otp);
    }

    /**
     * Search for existing ABHA by Health ID / ABHA Address
     * ABHA v3 API: POST /profile/login/request/otp
     */
    public String searchAbhaAndSendOtp(String abhaAddress) {
        log.info("Searching ABHA and sending OTP for: {}", abhaAddress);

        var token = getGatewayToken();
        var headers = createHeaders(token);

        // ABHA v3 format for ABHA login
        var requestBody = Map.of(
                "scope", new String[] { "abha-login", "mobile-verify" },
                "loginHint", "abha-address",
                "loginId", abhaAddress,
                "otpSystem", "abdm");

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/profile/login/request/otp";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null || !response.containsKey("txnId")) {
                throw new RuntimeException("ABHA address not found or OTP generation failed");
            }

            String responseTxnId = (String) response.get("txnId");
            log.info("OTP sent for ABHA login");
            return responseTxnId;

        } catch (HttpClientErrorException.NotFound e) {
            log.warn("ABHA address not found: {}", abhaAddress);
            throw new RuntimeException("ABHA address not found. Please check and try again.");
        } catch (HttpClientErrorException e) {
            log.error("Failed to search ABHA: {}", e.getResponseBodyAsString());
            throw handleClientError(e, "search ABHA");
        }
    }

    /**
     * Verify OTP and get ABHA profile for linking
     * ABHA v3 API: POST /profile/login/verify
     */
    public AbhaProfileResponse verifyAbhaLoginOtp(String txnId, String otp) {
        log.info("Verifying ABHA login OTP");

        var token = getGatewayToken();
        var headers = createHeaders(token);

        String encryptedOtp = encryptWithPublicKey(otp);

        var requestBody = Map.of(
                "scope", new String[] { "abha-login" },
                "authData", Map.of(
                        "authMethods", new String[] { "otp" },
                        "otp", Map.of(
                                "txnId", txnId,
                                "otpValue", encryptedOtp)));

        var request = new HttpEntity<>(requestBody, headers);
        String url = abdmConfig.getAbhaBaseUrl() + "/profile/login/verify";

        try {
            log.debug("Calling: {}", url);
            @SuppressWarnings("unchecked")
            Map<String, Object> response = restTemplate.postForObject(url, request, Map.class);

            if (response == null) {
                throw new RuntimeException("Failed to verify ABHA login - null response");
            }

            log.info("ABHA login verified, profile retrieved");

            return new AbhaProfileResponse(
                    (String) response.get("healthIdNumber"),
                    (String) response.get("healthId"),
                    (String) response.get("name"),
                    (String) response.get("firstName"),
                    (String) response.get("middleName"),
                    (String) response.get("lastName"),
                    (String) response.get("gender"),
                    (String) response.get("dayOfBirth"),
                    (String) response.get("monthOfBirth"),
                    (String) response.get("yearOfBirth"),
                    (String) response.get("mobile"),
                    (String) response.get("email"),
                    (String) response.get("address"),
                    (String) response.get("districtName"),
                    (String) response.get("stateName"),
                    (String) response.get("pincode"),
                    (String) response.get("kycPhoto"),
                    null,
                    "ACTIVE",
                    null,
                    txnId,
                    (String) response.get("token"),
                    (String) response.get("refreshToken"),
                    null, null,
                    "ABHA verified successfully",
                    false);

        } catch (HttpClientErrorException e) {
            log.error("Failed to verify ABHA login: {}", e.getResponseBodyAsString());
            throw handleClientError(e, "verify ABHA login");
        }
    }

    /**
     * Create HTTP headers with required ABDM headers
     */
    private HttpHeaders createHeaders(String token) {
        var headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(token);
        headers.set("REQUEST-ID", UUID.randomUUID().toString());
        // ABDM requires timestamp in format: YYYY-MM-DDTHH:MM:SS.000Z
        String timestamp = java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'")
                .withZone(java.time.ZoneOffset.UTC)
                .format(Instant.now());
        headers.set("TIMESTAMP", timestamp);
        return headers;
    }

    /**
     * Handle HTTP client errors with proper messages
     */
    private RuntimeException handleClientError(HttpClientErrorException e, String operation) {
        HttpStatus status = (HttpStatus) e.getStatusCode();

        return switch (status) {
            case UNAUTHORIZED -> new RuntimeException("Session expired. Please try again.");
            case NOT_FOUND -> new RuntimeException("Resource not found. Please check your input.");
            case BAD_REQUEST -> new RuntimeException("Invalid request. Please check your input.");
            case TOO_MANY_REQUESTS -> new RuntimeException("Too many attempts. Please wait and try again.");
            default -> new RuntimeException("Failed to " + operation + ": " + e.getMessage());
        };
    }
}