package com.enterprise.coreapi.domain.habit.dto;

import java.time.LocalDate;

public record DailyActivityPoint(
        LocalDate date,
        String dayShort,
        int completedCount,
        int earnedXp
) {}
