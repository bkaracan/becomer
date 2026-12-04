package com.enterprise.coreapi.security.sso;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.user.dto.AuthTokenResponse;
import com.enterprise.coreapi.domain.user.dto.UserProfileResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.Instant;
import java.util.Collections;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SocialAuthCodeServiceTest {

    private AuthTokenResponse sampleTokenResponse() {
        UserProfileResponse profile = new UserProfileResponse(
                UUID.randomUUID(),
                "burak@enterprise.com",
                "Burak",
                "Kaya",
                false,
                "ACTIVE",
                Set.of("ROLE_USER"),
                Collections.emptySet(),
                Instant.now()
        );
        return new AuthTokenResponse("jwt.access.token", "Bearer", 600, "refresh-1", profile);
    }

    @Test
    @DisplayName("Üretilen sosyal giriş kodu tek seferlik tüketilmeli ve tekrar kullanılamamalıdır")
    void shouldIssueAndConsumeCodeOnlyOnce() {
        SsoProperties properties = new SsoProperties();
        SocialAuthCodeService service = new SocialAuthCodeService(properties);
        AuthTokenResponse expected = sampleTokenResponse();

        String code = service.issueCode(expected);

        assertThat(code).isNotBlank().doesNotContain("jwt.access.token");
        AuthTokenResponse consumed = service.consumeCode(code);
        assertThat(consumed).isEqualTo(expected);

        assertThatThrownBy(() -> service.consumeCode(code))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED_ACCESS));
    }

    @Test
    @DisplayName("Süresi dolmuş sosyal giriş kodu reddedilmelidir")
    void shouldRejectExpiredCode() {
        SsoProperties properties = new SsoProperties();
        properties.setSocialExchangeCodeTimeToLive(Duration.ofSeconds(-1));
        SocialAuthCodeService service = new SocialAuthCodeService(properties);

        String code = service.issueCode(sampleTokenResponse());

        assertThatThrownBy(() -> service.consumeCode(code))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED_ACCESS));
    }

    @Test
    @DisplayName("Boş veya tanımsız kod gönderildiğinde UNAUTHORIZED_ACCESS fırlatılmalıdır")
    void shouldRejectBlankOrUnknownCode() {
        SocialAuthCodeService service = new SocialAuthCodeService(new SsoProperties());

        assertThatThrownBy(() -> service.consumeCode(" "))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED_ACCESS));

        assertThatThrownBy(() -> service.consumeCode("unknown-code"))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED_ACCESS));
    }
}
