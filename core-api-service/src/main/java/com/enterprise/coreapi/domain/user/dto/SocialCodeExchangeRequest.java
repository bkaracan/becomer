package com.enterprise.coreapi.domain.user.dto;

import jakarta.validation.constraints.NotBlank;

public record SocialCodeExchangeRequest(
        @NotBlank(message = "Sosyal giriş yetkilendirme kodu boş olamaz.")
        String code
) {}
