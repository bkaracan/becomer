package com.enterprise.coreapi.security.sso;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.user.dto.AuthTokenResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Sosyal giriş (Google / GitHub) sonrası JWT Access Token'ı URL query string'de
 * taşımamak için kısa ömürlü, tek kullanımlık opak değişim kodu (one-time code) üretir ve tüketir.
 */
@Service
@RequiredArgsConstructor
public class SocialAuthCodeService {

    private static final SecureRandom SECURE_RANDOM = new SecureRandom();
    private static final int CODE_BYTE_LENGTH = 32;

    private final SsoProperties ssoProperties;
    private final Map<String, PendingExchange> pendingExchanges = new ConcurrentHashMap<>();

    public String issueCode(AuthTokenResponse tokenResponse) {
        purgeExpired();
        byte[] randomBytes = new byte[CODE_BYTE_LENGTH];
        SECURE_RANDOM.nextBytes(randomBytes);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);
        Instant expiresAt = Instant.now().plus(ssoProperties.getSocialExchangeCodeTimeToLive());
        pendingExchanges.put(code, new PendingExchange(tokenResponse, expiresAt));
        return code;
    }

    public AuthTokenResponse consumeCode(String code) {
        if (code == null || code.isBlank()) {
            throw new ApiException(ErrorCode.UNAUTHORIZED_ACCESS, "Geçersiz veya eksik sosyal giriş kodu.");
        }

        PendingExchange pending = pendingExchanges.remove(code);
        if (pending == null || Instant.now().isAfter(pending.expiresAt())) {
            throw new ApiException(ErrorCode.UNAUTHORIZED_ACCESS, "Sosyal giriş kodu geçersiz veya süresi dolmuş.");
        }

        return pending.tokenResponse();
    }

    private void purgeExpired() {
        Instant now = Instant.now();
        pendingExchanges.entrySet().removeIf(entry -> now.isAfter(entry.getValue().expiresAt()));
    }

    private record PendingExchange(AuthTokenResponse tokenResponse, Instant expiresAt) {}
}
