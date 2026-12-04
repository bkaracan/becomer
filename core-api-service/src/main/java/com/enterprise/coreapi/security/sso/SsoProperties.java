package com.enterprise.coreapi.security.sso;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;

import java.time.Duration;
import java.util.List;

/**
 * Kurumsal SSO, CORS ve Frontend yönlendirme ayarları (application.yml -> sso.*).
 * Sabit localhost değerleri yerine ortam değişkenleriyle yönetilir.
 */
@Getter
@Setter
@ConfigurationProperties(prefix = "sso")
public class SsoProperties {

    private String issuerUrl = "http://localhost:8080";
    private String frontendUrl = "http://localhost:4200";
    private Duration socialExchangeCodeTimeToLive = Duration.ofSeconds(60);
    private Cors cors = new Cors();
    private Token token = new Token();

    public String getNormalizedFrontendUrl() {
        return frontendUrl != null ? frontendUrl.replaceAll("/+$", "") : "http://localhost:4200";
    }

    public String getNormalizedIssuerUrl() {
        return issuerUrl != null ? issuerUrl.replaceAll("/+$", "") : "http://localhost:8080";
    }

    @Getter
    @Setter
    public static class Cors {
        private List<String> allowedOrigins = List.of(
                "http://localhost:4200",
                "http://127.0.0.1:4200",
                "http://localhost:3000",
                "http://127.0.0.1:3000"
        );
    }

    @Getter
    @Setter
    public static class Token {
        private Duration accessTokenTimeToLive = Duration.ofMinutes(10);
        private Duration refreshTokenTimeToLive = Duration.ofDays(30);
    }
}
