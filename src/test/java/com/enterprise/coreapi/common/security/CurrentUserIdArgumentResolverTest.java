package com.enterprise.coreapi.common.security;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.user.dto.UserProfileResponse;
import com.enterprise.coreapi.domain.user.service.UserService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.oauth2.jwt.Jwt;

import java.time.Instant;
import java.util.Collections;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CurrentUserIdArgumentResolverTest {

    @Mock
    private UserService userService;

    @InjectMocks
    private CurrentUserIdArgumentResolver resolver;

    @Test
    @DisplayName("JWT user_id claim üzerinden kullanıcı publicId çözümlenmelidir")
    void shouldResolveFromJwtUserIdClaim() {
        UUID expectedId = UUID.randomUUID();
        Jwt jwt = mock(Jwt.class);
        Authentication auth = mock(Authentication.class);

        when(auth.isAuthenticated()).thenReturn(true);
        when(auth.getPrincipal()).thenReturn(jwt);
        when(jwt.getClaimAsString("user_id")).thenReturn(expectedId.toString());

        UUID actual = resolver.resolveUserPublicId(auth);

        assertThat(actual).isEqualTo(expectedId);
    }

    @Test
    @DisplayName("OAuth2User email attribute üzerinden fallback ile publicId çözümlenmelidir")
    void shouldResolveFromOAuth2UserEmailFallback() {
        UUID expectedId = UUID.randomUUID();
        OAuth2User oauth2User = mock(OAuth2User.class);
        Authentication auth = mock(Authentication.class);

        when(auth.isAuthenticated()).thenReturn(true);
        when(auth.getPrincipal()).thenReturn(oauth2User);
        when(oauth2User.getAttributes()).thenReturn(Map.of("email", "burak@enterprise.com"));
        when(userService.getProfileByEmail("burak@enterprise.com")).thenReturn(
                new UserProfileResponse(expectedId, "burak@enterprise.com", "Burak", "Kaya",
                        true, "ACTIVE", Set.of("ROLE_USER"), Collections.emptySet(), Instant.now())
        );

        UUID actual = resolver.resolveUserPublicId(auth);

        assertThat(actual).isEqualTo(expectedId);
    }

    @Test
    @DisplayName("Kimlik doğrulama yoksa UNAUTHORIZED_ACCESS fırlatılmalıdır")
    void shouldThrowWhenUnauthenticated() {
        assertThatThrownBy(() -> resolver.resolveUserPublicId(null))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.UNAUTHORIZED_ACCESS));
    }
}
