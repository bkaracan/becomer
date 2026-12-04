import { Component, computed, input, output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WeeklyMomentumResponse } from '@core/models';
import { UserHabit, UserIdentity } from '../../models/dashboard.models';
import { findIdentityByCategory } from '../../utils/dashboard.utils';

export interface BoostedIdentitySummary {
  identity: UserIdentity;
  votesToday: number;
}

export interface LiveActivityBar {
  dayShort: string;
  completedCount: number;
  earnedXp: number;
  heightPercent: number;
  isToday: boolean;
}

@Component({
  selector: 'app-daily-summary-card',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './daily-summary-card.component.html',
})
export class DailySummaryCardComponent {
  readonly todayHabits = input.required<UserHabit[]>();
  readonly identities = input.required<UserIdentity[]>();
  readonly weeklyMomentum = input<WeeklyMomentumResponse | null>(null);
  readonly currentStreak = input<number>(0);
  readonly formattedDate = input<string>('');

  readonly startTwoMinuteForHabit = output<string>();
  readonly moveRemainingToTomorrow = output<void>();

  readonly showScorecardModal = signal<boolean>(false);

  readonly completedHabits = computed(() =>
    this.todayHabits().filter((h) => h.completed || h.timerStatus === 'TAMAMLANDI'),
  );

  readonly remainingHabits = computed(() =>
    this.todayHabits().filter((h) => !h.completed && h.timerStatus !== 'TAMAMLANDI'),
  );

  readonly totalCount = computed(() => this.todayHabits().length);
  readonly completedCount = computed(() => this.completedHabits().length);

  readonly completionRate = computed(() => {
    const total = this.totalCount();
    return total === 0 ? 0 : Math.round((this.completedCount() / total) * 100);
  });

  readonly earnedXpToday = computed(() =>
    this.completedHabits().reduce((sum, h) => sum + (h.rewardXp || 0), 0),
  );

  readonly focusMinutesToday = computed(() =>
    this.completedHabits().reduce(
      (sum, h) => sum + (h.targetMinutes || parseInt(h.timeEstimate, 10) || 15),
      0,
    ),
  );

  readonly momentumStatus = computed(() => {
    const total = this.totalCount();
    const done = this.completedCount();
    const rate = this.completionRate();
    const left = total - done;

    if (total === 0) {
      return {
        badge: 'Plan Bekliyor',
        badgeClass: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
        headline: 'Bugün için henüz bir alışkanlık eklenmedi',
        subtext: 'Küçük bir 2 dakikalık alışkanlık ekleyerek günün ivmesini başlat.',
      };
    }
    if (done === 0) {
      return {
        badge: 'Başlamaya Hazır',
        badgeClass: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
        headline: 'İlk adım günün en kritik adımıdır',
        subtext: 'En kolay alışkanlığı 2 dakika kuralıyla başlatıp zinciri ateşle.',
      };
    }
    if (rate < 50) {
      return {
        badge: 'İvme Başladı',
        badgeClass: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
        headline: `Harika başlangıç! ${done} kazanım cebe girdi`,
        subtext: `Bir alışkanlık daha tamamlarsan günü yarılamış olacaksın (${left} kaldı).`,
      };
    }
    if (rate < 100) {
      return {
        badge: 'Güçlü Ritim',
        badgeClass: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
        headline: `Günün %${rate}'i tamamlandı!`,
        subtext: `Kusursuz bir gün için sadece ${left} alışkanlık kaldı.`,
      };
    }
    return {
      badge: 'Kusursuz Gün 🏆',
      badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
      headline: 'Bugünün tüm hedefleri tamamlandı!',
      subtext: 'Her tamamladığın alışkanlık yeni kimliğine somut bir oy olarak işlendi.',
    };
  });

  readonly boostedIdentitiesToday = computed<BoostedIdentitySummary[]>(() => {
    const completed = this.completedHabits();
    const identities = this.identities();
    if (completed.length === 0 || identities.length === 0) return [];

    const countMap = new Map<string, { identity: UserIdentity; votesToday: number }>();
    for (const habit of completed) {
      const matched =
        identities.find((i) => i.id === habit.identityId) ||
        findIdentityByCategory(identities, habit.category);
      if (!matched) continue;
      const existing = countMap.get(matched.id);
      if (existing) {
        existing.votesToday += 1;
      } else {
        countMap.set(matched.id, { identity: matched, votesToday: 1 });
      }
    }

    return Array.from(countMap.values()).sort((a, b) => b.votesToday - a.votesToday);
  });

  readonly topBoostedIdentity = computed<BoostedIdentitySummary | null>(() => {
    const list = this.boostedIdentitiesToday();
    return list.length > 0 ? list[0] : null;
  });

  readonly lightestRemainingHabit = computed<UserHabit | null>(() => {
    const remaining = this.remainingHabits();
    if (remaining.length === 0) return null;
    return [...remaining].sort((a, b) => (a.targetMinutes || 15) - (b.targetMinutes || 15))[0];
  });

  readonly yesterdayComparison = computed(() => {
    const momentum = this.weeklyMomentum();
    const doneToday = this.completedCount();
    const xpToday = this.earnedXpToday();

    if (!momentum) {
      return null;
    }

    const diffCount = doneToday - momentum.yesterdayCompletedCount;
    const diffXp = xpToday - momentum.yesterdayEarnedXp;

    if (momentum.yesterdayCompletedCount === 0 && doneToday > 0) {
      return {
        icon: '🚀',
        text: `Düne göre +${doneToday} alışkanlık (+${xpToday} XP) öndesin!`,
        toneClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300',
      };
    }
    if (diffCount > 0 || (diffCount === 0 && diffXp > 0)) {
      return {
        icon: '🔥',
        text: `Dünü geçtin! (+${Math.max(0, diffXp)} XP daha fazla kazanım)`,
        toneClass: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-700 dark:text-emerald-300',
      };
    }
    if (doneToday > 0 && diffCount === 0) {
      return {
        icon: '✨',
        text: `Dünle aynı istikrarı yakaladın (${doneToday} alışkanlık).`,
        toneClass: 'bg-indigo-500/10 border-indigo-500/20 text-indigo-700 dark:text-indigo-300',
      };
    }
    if (momentum.yesterdayCompletedCount > 0) {
      const needed = momentum.yesterdayCompletedCount - doneToday + 1;
      return {
        icon: '🎯',
        text: `Dün ${momentum.yesterdayCompletedCount} alışkanlık tamamladın; geçmek için ${needed} adım kaldı.`,
        toneClass: 'bg-amber-500/10 border-amber-500/20 text-amber-700 dark:text-amber-300',
      };
    }
    return null;
  });

  readonly liveSevenDayBars = computed<LiveActivityBar[]>(() => {
    const momentum = this.weeklyMomentum();
    const rawDays = momentum?.dailyActivity ?? [];
    if (rawDays.length === 0) return [];

    const doneToday = this.completedCount();
    const xpToday = this.earnedXpToday();

    const merged = rawDays.map((day, idx) => {
      const isToday = idx === rawDays.length - 1;
      return {
        dayShort: day.dayShort,
        completedCount: isToday ? doneToday : day.completedCount,
        earnedXp: isToday ? xpToday : day.earnedXp,
        isToday,
      };
    });

    const maxCount = Math.max(1, ...merged.map((d) => d.completedCount));
    return merged.map((d) => ({
      ...d,
      heightPercent: d.completedCount === 0 ? 12 : Math.max(24, Math.round((d.completedCount / maxCount) * 100)),
    }));
  });

  readonly liveActiveDaysLast7 = computed(() => {
    const bars = this.liveSevenDayBars();
    if (bars.length === 0) {
      return this.completedCount() > 0 ? 1 : 0;
    }
    return bars.filter((b) => b.completedCount > 0).length;
  });

  openScorecard(): void {
    this.showScorecardModal.set(true);
  }

  closeScorecard(): void {
    this.showScorecardModal.set(false);
  }
}
