package com.enterprise.coreapi.domain.habit.dto;

import java.util.List;

public record WeeklyMomentumResponse(
        int yesterdayCompletedCount,
        int yesterdayEarnedXp,
        int last7DaysCompletedCount,
        int last7DaysTotalXp,
        int activeDaysLast7,
        List<DailyActivityPoint> dailyActivity
) {}
