package com.enterprise.coreapi.domain.habit.dto;

import jakarta.validation.constraints.Size;

public record KaizenReflectionRequest(
        @Size(max = 2000, message = "Gelişim değerlendirmesi en fazla 2000 karakter olabilir.")
        String whatImprovedOnePercent,

        @Size(max = 2000, message = "Muda israf analizi en fazla 2000 karakter olabilir.")
        String mudaDetected,

        @Size(max = 2000, message = "Yarının PDCA aksiyonu en fazla 2000 karakter olabilir.")
        String pdcaActionForTomorrow
) {}
