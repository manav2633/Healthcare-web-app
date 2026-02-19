package org.unidoc.emr.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

@Configuration
@ConfigurationProperties(prefix = "abdm")
public class AbdmConfig {
    private String clientId;
    private String clientSecret;
    private String gatewaySessionUrl;
    private String abhaBaseUrl;

    public String getClientId() {
        return clientId;
    }

    public void setClientId(String clientId) {
        this.clientId = clientId;
    }

    public String getClientSecret() {
        return clientSecret;
    }

    public void setClientSecret(String clientSecret) {
        this.clientSecret = clientSecret;
    }

    public String getGatewaySessionUrl() {
        return gatewaySessionUrl;
    }

    public void setGatewaySessionUrl(String gatewaySessionUrl) {
        this.gatewaySessionUrl = gatewaySessionUrl;
    }

    public String getAbhaBaseUrl() {
        return abhaBaseUrl;
    }

    public void setAbhaBaseUrl(String abhaBaseUrl) {
        this.abhaBaseUrl = abhaBaseUrl;
    }
}