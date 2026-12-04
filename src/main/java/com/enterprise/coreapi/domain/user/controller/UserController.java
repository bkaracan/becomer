package com.enterprise.coreapi.domain.user.controller;

import com.enterprise.coreapi.common.response.ApiResponse;
import com.enterprise.coreapi.common.security.CurrentUserId;
import com.enterprise.coreapi.domain.user.dto.SetPasswordRequest;
import com.enterprise.coreapi.domain.user.dto.UserProfileResponse;
import com.enterprise.coreapi.domain.user.service.UserService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.slf4j.MDC;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
@SecurityRequirement(name = "BearerAuth")
@Tag(name = "2. Kullanıcı Profil Yönetimi (Users)", description = "Profil görüntüleme, parola belirleme ve sosyal hesap bağlama/koparma uç noktaları")
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    @Operation(summary = "Aktif Kullanıcı Profilini Getir", description = "Oturum açmış kullanıcının bilgilerini, rollerini ve bağlı sosyal hesaplarını listeler.")
    public ApiResponse<UserProfileResponse> getCurrentUser(@CurrentUserId UUID userPublicId) {
        UserProfileResponse response = userService.getProfileByPublicId(userPublicId);
        String traceId = MDC.get("traceId");
        return ApiResponse.success(response, traceId);
    }

    @PostMapping("/me/set-password")
    @Operation(summary = "Yerel Parola Belirle", description = "Sosyal oturum açmayla gelen veya şifresini güncellemek isteyen kullanıcının yerel parola atamasını sağlar.")
    public ApiResponse<Void> setPassword(@CurrentUserId UUID userPublicId,
                                         @Valid @RequestBody SetPasswordRequest request) {
        userService.setPassword(userPublicId, request);
        String traceId = MDC.get("traceId");
        return ApiResponse.success(null, "Parolanız başarıyla güncellendi.", traceId);
    }

    @DeleteMapping("/me/social/{provider}")
    @Operation(summary = "Sosyal Hesap Bağlantısını Kopar", description = "Kullanıcının hesabına bağlı Google veya GitHub federasyonunu kaldırır. Tek giriş yöntemi bu hesap ise silme engellenir.")
    public ApiResponse<Void> unlinkSocial(@CurrentUserId UUID userPublicId,
                                          @PathVariable String provider) {
        userService.unlinkSocialAccount(userPublicId, provider);
        String traceId = MDC.get("traceId");
        return ApiResponse.success(null, provider + " sosyal hesap bağlantısı başarıyla kaldırıldı.", traceId);
    }
}
