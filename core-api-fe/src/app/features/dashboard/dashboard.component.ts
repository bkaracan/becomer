import { Component, OnInit, OnDestroy, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '@core/auth/auth.service';
import { UserService } from '@core/services/user.service';
import { ToastService } from '@core/services/toast.service';
import { HabitService } from '@core/services/habit.service';
import { WeeklyMomentumResponse } from '@core/models';
import {
  CATEGORY_INSPIRATIONS,
  CATEGORY_LABEL_MAP,
  DEFAULT_CATEGORY_TIERS,
  DEFAULT_IDENTITIES,
  DURATION_PRESETS,
  HABIT_CATEGORIES,
  HOURS_LIST,
  MINUTES_LIST,
  MOTIVATIONAL_QUOTES,
  SUGGESTED_LOCATIONS,
} from './data/dashboard.constants';
import {
  CategoryTierItem,
  DashboardProgramTab,
  DayStreakItem,
  DeskCalendarDay,
  HabitInspiration,
  HabitTimerStatus,
  ScheduledDay,
  SingleTaskWarningData,
  UserHabit,
  UserIdentity,
} from './models/dashboard.models';
import {
  calculateTierProgress,
  computeFormattedDate,
  computeShortDate,
  findIdentityByCategory,
  formatIsoDate,
  formatTimerSeconds,
  formatTurkishTimeWithLocative,
  generateInitialWeekStreak,
  getCategoryBadgeClass,
  getCategoryIcon,
  getCategoryLabel,
  getHabitCardStatusClass,
  getHabitCardTopBarClass,
  getHabitStatusBadgeClass,
  getPostItStyle,
  getTimePeriodBadgeClass,
  getTimePeriodLabel,
  getTimerProgressPercent,
  getTurkishTimeLocativeSuffix,
  playBellNotificationSound,
} from './utils/dashboard.utils';
import { IdentitiesTabComponent } from './components/identities-tab/identities-tab.component';
import { TiersTabComponent } from './components/tiers-tab/tiers-tab.component';
import { DashboardModalsComponent } from './components/dashboard-modals/dashboard-modals.component';
import { DailySummaryCardComponent } from './components/daily-summary-card/daily-summary-card.component';

export type {
  HabitTimerStatus,
  ScheduledDay,
  UserHabit,
  DeskCalendarDay,
  UserIdentity,
  DayStreakItem,
  CategoryTierItem,
};

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    IdentitiesTabComponent,
    TiersTabComponent,
    DashboardModalsComponent,
    DailySummaryCardComponent,
  ],
  templateUrl: './dashboard.component.html',
})
export class DashboardComponent implements OnInit, OnDestroy {
  readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly toastService = inject(ToastService);
  private readonly habitService = inject(HabitService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  // Programım & Ajandam Ana Sekmeleri
  readonly activeProgramTab = signal<DashboardProgramTab>('PROGRAM');
  readonly showAgendaQuickAdd = signal<boolean>(false);
  readonly currentAgendaDate = signal<Date>(new Date());

  readonly currentStreak = signal<number>(0);
  readonly selectedIdentityFilter = signal<string | null>(null);
  readonly showAddHabitForm = signal<boolean>(false);
  readonly isMasteryGuideCollapsed = signal<boolean>(false);
  readonly activeExplainer = signal<string | null>(null);
  readonly masteryStep3Done = signal<boolean>(false);

  // Günlük Planlama (Bugün / Yarın)
  readonly activeScheduleTab = signal<ScheduledDay>('BUGUN');
  readonly newHabitScheduledDay = signal<ScheduledDay>('BUGUN');

  newHabitCategory = 'KARIYER';
  newHabitTitle = '';
  newHabitIdentityId = 'pro';
  newHabitCue = '';
  newHabitHour = '';
  newHabitMinute = '00';
  newHabitSpecificTime = '';
  newHabitLocation = 'Çalışma Masası';
  newHabitMicroStep = '';
  newHabitTargetMinutes = 25;

  readonly hoursList = HOURS_LIST;
  readonly minutesList = MINUTES_LIST;
  readonly durationPresets = DURATION_PRESETS;
  readonly habitCategories = HABIT_CATEGORIES;
  readonly suggestedLocations = SUGGESTED_LOCATIONS;
  readonly categoryInspirations = CATEGORY_INSPIRATIONS;
  readonly quotes = MOTIVATIONAL_QUOTES;

  readonly timeExpiredModalHabit = signal<UserHabit | null>(null);
  readonly singleTaskWarningModal = signal<SingleTaskWarningData | null>(null);
  readonly deleteConfirmModalHabit = signal<UserHabit | null>(null);

  private midnightTimerId?: ReturnType<typeof setTimeout>;
  private midnightCheckIntervalId?: ReturnType<typeof setInterval>;

  // Alışkanlık Kartı Düzenleme Durumu
  readonly editingHabitId = signal<string | null>(null);
  editHabitTitle = '';
  editHabitCategory: UserHabit['category'] = 'kariyer';
  editHabitIdentityId = 'pro';
  editHabitCue = '';
  editHabitHour = '';
  editHabitMinute = '00';
  editHabitSpecificTime = '';
  editHabitLocation = '';
  editHabitMicroStep = '';
  editHabitTargetMinutes = 25;

  readonly weeklyMomentum = signal<WeeklyMomentumResponse | null>(null);

  todayDate = new Date();
  tomorrowDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
  todayIso = formatIsoDate(this.todayDate);
  tomorrowIso = formatIsoDate(this.tomorrowDate);
  formattedDate = computeFormattedDate(this.todayDate);
  todayDateFormatted = this.formattedDate;
  tomorrowDateFormatted = computeFormattedDate(this.tomorrowDate);
  todayDateShort = computeShortDate(this.todayDate);
  tomorrowDateShort = computeShortDate(this.tomorrowDate);

  readonly weekStreak = signal<DayStreakItem[]>(generateInitialWeekStreak());
  readonly identities = signal<UserIdentity[]>(DEFAULT_IDENTITIES.map((i) => ({ ...i })));
  readonly habits = signal<UserHabit[]>([]);
  readonly categoryTiers = signal<CategoryTierItem[]>(
    DEFAULT_CATEGORY_TIERS.map((t) => ({ ...t })),
  );

  readonly activeQuoteIndex = signal<number>(0);
  readonly activeQuote = computed(() => this.quotes[this.activeQuoteIndex()]);

  readonly activeCategoryInspirations = computed(
    () => this.categoryInspirations[this.newHabitCategory] || [],
  );

  readonly totalBadgesEarnedAllCategories = computed(() =>
    this.categoryTiers().reduce((acc, t) => acc + t.totalBadgesEarned, 0),
  );

  readonly currentMonthYearTitle = computed(() =>
    new Intl.DateTimeFormat('tr-TR', { month: 'long', year: 'numeric' }).format(
      this.currentAgendaDate(),
    ),
  );

  readonly agendaRemainingDays = computed<DeskCalendarDay[]>(() => {
    const baseDate = this.currentAgendaDate();
    const year = baseDate.getFullYear();
    const month = baseDate.getMonth();
    const startDay = baseDate.getDate();
    const lastDayOfMonth = new Date(year, month + 1, 0).getDate();
    const todayIsoStr = formatIsoDate(baseDate);
    const tomorrowIsoStr = formatIsoDate(new Date(year, month, startDay + 1));
    const allHabits = this.habits();

    const days: DeskCalendarDay[] = [];
    for (let dayNum = startDay; dayNum <= lastDayOfMonth; dayNum++) {
      const d = new Date(year, month, dayNum);
      const iso = formatIsoDate(d);
      const dayOfWeek = d.getDay();
      const dayHabits = allHabits.filter((h) => {
        const effectiveCreatedDate =
          h.createdDate && h.createdDate >= todayIsoStr ? h.createdDate : todayIsoStr;
        return effectiveCreatedDate === iso;
      });

      days.push({
        isoDate: iso,
        dayNumber: dayNum,
        dayName: new Intl.DateTimeFormat('tr-TR', { weekday: 'long' }).format(d),
        dayShort: new Intl.DateTimeFormat('tr-TR', { weekday: 'short' }).format(d),
        monthLong: new Intl.DateTimeFormat('tr-TR', { month: 'long' }).format(d),
        monthShort: new Intl.DateTimeFormat('tr-TR', { month: 'short' }).format(d),
        year,
        isToday: iso === todayIsoStr,
        isTomorrow: iso === tomorrowIsoStr,
        isWeekend: dayOfWeek === 0 || dayOfWeek === 6,
        habits: dayHabits,
      });
    }
    return days;
  });

  readonly todayHabits = computed(() =>
    this.habits().filter((h) => (h.scheduledDay ?? 'BUGUN') === 'BUGUN'),
  );
  readonly tomorrowHabits = computed(() =>
    this.habits().filter((h) => h.scheduledDay === 'YARIN'),
  );
  readonly displayedHabits = computed(() =>
    this.activeScheduleTab() === 'BUGUN' ? this.todayHabits() : this.tomorrowHabits(),
  );

  readonly totalHabitsCount = computed(() => this.todayHabits().length);
  readonly completedHabitsCount = computed(
    () => this.todayHabits().filter((h) => h.completed).length,
  );
  readonly completionRate = computed(() => {
    const total = this.totalHabitsCount();
    return total === 0 ? 0 : Math.round((this.completedHabitsCount() / total) * 100);
  });
  readonly totalEarnedPoints = computed(() =>
    this.todayHabits().reduce((acc, h) => (h.completed ? acc + h.rewardXp : acc), 0),
  );
  readonly tomorrowHabitsCount = computed(() => this.tomorrowHabits().length);
  readonly totalIdentityVotes = computed(() =>
    this.identities().reduce((acc, i) => acc + i.totalVotes, 0),
  );
  readonly totalFocusMinutes = computed(() =>
    this.todayHabits()
      .filter((h) => h.completed)
      .reduce((acc, h) => acc + (h.targetMinutes || parseInt(h.timeEstimate, 10) || 15), 0),
  );

  readonly masteryStep1Done = computed(() => this.identities().length > 0);
  readonly masteryStep2Done = computed(() => this.habits().length > 0);
  readonly masteryStep4Done = computed(() => this.completedHabitsCount() > 0);
  readonly masteryCompletedCount = computed(() => {
    let count = 0;
    if (this.masteryStep1Done()) count++;
    if (this.masteryStep2Done()) count++;
    if (this.masteryStep3Done()) count++;
    if (this.masteryStep4Done()) count++;
    return count;
  });

  readonly userDisplayName = computed(() => {
    const user = this.authService.currentUser();
    if (!user) return 'Kullanıcı';
    if (user.firstName && user.lastName) return `${user.firstName} ${user.lastName}`;
    if (user.firstName) return user.firstName;
    return user.email.split('@')[0];
  });

  // Template'ten doğrudan kullanılan saf yardımcı fonksiyon referansları
  readonly getTurkishTimeLocativeSuffix = getTurkishTimeLocativeSuffix;
  readonly formatTurkishTimeWithLocative = formatTurkishTimeWithLocative;
  readonly getHabitCardStatusClass = getHabitCardStatusClass;
  readonly getHabitCardTopBarClass = getHabitCardTopBarClass;
  readonly getHabitStatusBadgeClass = getHabitStatusBadgeClass;
  readonly formatTime = formatTimerSeconds;
  readonly getTimerProgressPercent = getTimerProgressPercent;
  readonly getPostItStyle = getPostItStyle;
  readonly getCategoryLabel = getCategoryLabel;
  readonly getCategoryIcon = getCategoryIcon;
  readonly getCategoryBadgeClass = getCategoryBadgeClass;

  ngOnInit(): void {
    this.checkAndApplyStoredMidnightRollover();
    this.startMidnightWatcher();

    this.route.queryParamMap.subscribe((params) => {
      const tab = params.get('tab');
      if (tab === 'identities') {
        this.activeProgramTab.set('IDENTITIES');
      } else if (tab === 'tiers') {
        this.activeProgramTab.set('TIERS');
      } else if (tab === 'agenda') {
        this.activeProgramTab.set('AGENDA');
      } else {
        this.activeProgramTab.set('PROGRAM');
      }
    });

    if (!this.authService.currentUser() && this.authService.isAuthenticated()) {
      this.userService.getCurrentUser().subscribe({
        next: (res) => {
          if (res.success && res.data) {
            this.authService.currentUser.set(res.data);
          }
        },
      });
    }

    if (this.authService.isAuthenticated()) {
      this.habitService.loadDashboardSummary().subscribe({
        next: (res) => {
          if (res.success && res.data) {
            const summary = res.data;
            this.applyDashboardSummary(summary);
            if (summary.habits && summary.habits.length > 0) {
              const scheduleMap = this.getStoredScheduleMap();
              const createdDateMap = this.getStoredCreatedDateMap();
              this.habits.set(
                summary.habits.map((h) => {
                  const mins = h.targetMinutes || 15;
                  const isCompleted = h.completedToday;
                  const sDay: ScheduledDay = scheduleMap[h.publicId] || (h.scheduledDay ?? 'BUGUN');
                  const cDate = createdDateMap[h.publicId] || this.todayIso;
                  if (!createdDateMap[h.publicId]) {
                    this.saveStoredCreatedDate(h.publicId, cDate);
                  }
                  return {
                    id: h.publicId,
                    title: h.title,
                    category: (h.category ? h.category.toLowerCase() : 'kariyer') as UserHabit['category'],
                    categoryLabel: CATEGORY_LABEL_MAP[h.category] || 'Genel',
                    identityId: h.identityPublicId || 'pro',
                    cue: h.cueTrigger,
                    targetLocation: h.targetLocation || 'Çalışma Alanı',
                    craving: h.cravingBenefit || 'Zihni akışa sokmak',
                    twoMinuteMicroStep: h.responseMicroStep,
                    rewardXp: h.rewardXp,
                    timeEstimate: `${mins} dk`,
                    targetMinutes: mins,
                    completed: isCompleted,
                    twoMinuteModeActive: false,
                    microStepDone: isCompleted,
                    timerStatus: isCompleted ? 'TAMAMLANDI' : 'HAZIR',
                    remainingSeconds: isCompleted ? 0 : mins * 60,
                    initialSeconds: mins * 60,
                    scheduledDay: sDay,
                    scheduledDate: sDay === 'BUGUN' ? this.todayIso : this.tomorrowIso,
                    createdDate: cDate,
                    environmentPrepared: false,
                  };
                }),
              );
              this.updateTodayStreakCompletion();
            }
          }
        },
      });
    }
  }

  ngOnDestroy(): void {
    if (this.midnightTimerId) {
      clearTimeout(this.midnightTimerId);
    }
    if (this.midnightCheckIntervalId) {
      clearInterval(this.midnightCheckIntervalId);
    }
    for (const habit of this.habits()) {
      if (habit.timerIntervalId) {
        clearInterval(habit.timerIntervalId);
      }
    }
  }

  selectCategory(catKey: string): void {
    this.newHabitCategory = catKey;
    const cat = this.habitCategories.find((c) => c.key === catKey);
    if (cat) {
      const matchingIdentity =
        this.identities().find((i) => i.id === cat.defaultIdentity) ||
        findIdentityByCategory(this.identities(), catKey);
      if (matchingIdentity) {
        this.newHabitIdentityId = matchingIdentity.id;
      }
    }
  }

  applyInspiration(insp: HabitInspiration): void {
    this.newHabitTitle = insp.title;
    this.newHabitCue = insp.cue;
    this.clearSpecificTime();
    this.newHabitLocation = insp.location;
    this.newHabitMicroStep = insp.microStep;
  }

  getImplementationIntentTime(): string {
    const time = this.newHabitSpecificTime;
    const cue = this.newHabitCue.trim();
    if (time && cue) {
      if (cue.toLowerCase().includes(time)) {
        return `⏰ ${cue}`;
      }
      return `⏰ Saat ${formatTurkishTimeWithLocative(time)} (${cue})`;
    }
    if (time) return `⏰ Saat ${formatTurkishTimeWithLocative(time)}`;
    if (cue) return `⏰ ${cue}`;
    return '⏰ [ZAMAN & TETİKLEYİCİ]';
  }

  getTimePeriodLabel(): string {
    return getTimePeriodLabel(this.newHabitSpecificTime);
  }

  getTimePeriodBadgeClass(): string {
    return getTimePeriodBadgeClass(this.newHabitSpecificTime);
  }

  onSpecificTimeChange(val: string): void {
    this.newHabitSpecificTime = val;
    if (val && val.includes(':')) {
      const [h, m] = val.split(':');
      this.newHabitHour = h;
      this.newHabitMinute = m;
    } else if (!val) {
      this.newHabitHour = '';
      this.newHabitMinute = '00';
    }
  }

  onHourOrMinuteChange(): void {
    this.newHabitSpecificTime = this.newHabitHour
      ? `${this.newHabitHour}:${this.newHabitMinute || '00'}`
      : '';
  }

  onHourInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.replace(/[^0-9]/g, '');
    if (val === '') {
      this.newHabitHour = '';
      this.onHourOrMinuteChange();
      return;
    }
    const num = Math.min(23, Math.max(0, parseInt(val, 10)));
    this.newHabitHour = String(num).padStart(2, '0');
    input.value = this.newHabitHour;
    if (!this.newHabitMinute) this.newHabitMinute = '00';
    this.onHourOrMinuteChange();
  }

  onMinuteInputChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const val = input.value.replace(/[^0-9]/g, '');
    if (val === '') {
      this.newHabitMinute = '00';
      this.onHourOrMinuteChange();
      return;
    }
    const num = Math.min(59, Math.max(0, parseInt(val, 10)));
    this.newHabitMinute = String(num).padStart(2, '0');
    input.value = this.newHabitMinute;
    if (this.newHabitHour === '') {
      this.newHabitHour = String(new Date().getHours()).padStart(2, '0');
    }
    this.onHourOrMinuteChange();
  }

  adjustHour(delta: number): void {
    const baseH = this.newHabitHour ? parseInt(this.newHabitHour, 10) : new Date().getHours();
    this.newHabitHour = String((baseH + delta + 24) % 24).padStart(2, '0');
    if (!this.newHabitMinute) this.newHabitMinute = '00';
    this.onHourOrMinuteChange();
  }

  adjustMinute(delta: number): void {
    if (!this.newHabitHour) {
      this.newHabitHour = String(new Date().getHours()).padStart(2, '0');
    }
    const baseM = this.newHabitMinute ? parseInt(this.newHabitMinute, 10) : 0;
    this.newHabitMinute = String((baseM + delta + 60) % 60).padStart(2, '0');
    this.onHourOrMinuteChange();
  }

  setCurrentTime(): void {
    const now = new Date();
    const roundedMin = Math.round(now.getMinutes() / 5) * 5;
    if (roundedMin >= 60) {
      this.newHabitHour = String((now.getHours() + 1) % 24).padStart(2, '0');
      this.newHabitMinute = '00';
    } else {
      this.newHabitHour = String(now.getHours()).padStart(2, '0');
      this.newHabitMinute = String(roundedMin).padStart(2, '0');
    }
    this.onHourOrMinuteChange();
  }

  clearSpecificTime(): void {
    this.newHabitHour = '';
    this.newHabitMinute = '00';
    this.newHabitSpecificTime = '';
  }

  setLocation(loc: string): void {
    this.newHabitLocation = loc;
  }

  setTargetMinutes(mins: number): void {
    this.newHabitTargetMinutes = mins;
  }

  updateDateState(): void {
    this.todayDate = new Date();
    this.tomorrowDate = new Date(Date.now() + 24 * 60 * 60 * 1000);
    this.todayIso = formatIsoDate(this.todayDate);
    this.tomorrowIso = formatIsoDate(this.tomorrowDate);
    this.formattedDate = computeFormattedDate(this.todayDate);
    this.todayDateFormatted = this.formattedDate;
    this.tomorrowDateFormatted = computeFormattedDate(this.tomorrowDate);
    this.todayDateShort = computeShortDate(this.todayDate);
    this.tomorrowDateShort = computeShortDate(this.tomorrowDate);
    this.currentAgendaDate.set(new Date(this.todayDate));
  }

  updateTodayStreakCompletion(): void {
    const todayIndex = (new Date().getDay() + 6) % 7;
    const hasCompletedHabit = this.todayHabits().some((h) => h.completed);
    this.weekStreak.update((days) =>
      days.map((d, idx) => (idx === todayIndex ? { ...d, completed: hasCompletedHabit } : d)),
    );
  }

  applyDashboardSummary(summary: any): void {
    if (summary.currentStreak !== undefined && summary.currentStreak !== null) {
      this.currentStreak.set(summary.currentStreak);
    }
    if (summary.identities && summary.identities.length > 0) {
      this.identities.set(
        summary.identities.map((i: any) => ({
          id: i.publicId,
          name: i.name,
          tagline: i.tagline,
          icon: i.icon || '🎯',
          level: i.level,
          totalVotes: i.totalVotes,
          votesThreshold: i.votesThreshold,
          color: i.color || '#6366F1',
        })),
      );
      if (
        this.newHabitIdentityId === 'pro' ||
        !this.identities().some((i) => i.id === this.newHabitIdentityId)
      ) {
        const defaultCatId = findIdentityByCategory(this.identities(), this.newHabitCategory);
        this.newHabitIdentityId = defaultCatId ? defaultCatId.id : this.identities()[0].id;
      }
    }
    if (summary.categoryTiers && summary.categoryTiers.length > 0) {
      this.categoryTiers.set(
        summary.categoryTiers.map((ct: any) => ({
          category: ct.category,
          categoryDisplayName: ct.categoryDisplayName,
          icon: ct.icon,
          currentTier: ct.currentTier,
          currentTierName: ct.currentTierName,
          currentTierIcon: ct.currentTierIcon,
          currentTierBadgeCount: ct.currentTierBadgeCount,
          nextTierRequiredCount: ct.nextTierRequiredCount,
          totalBadgesEarned: ct.totalBadgesEarned,
          progressPercentage: ct.progressPercentage,
          nextTierName: ct.nextTierName,
          maxTierReached: ct.maxTierReached,
        })),
      );
    }
    if (summary.weeklyMomentum) {
      this.weeklyMomentum.set(summary.weeklyMomentum);
    }
  }

  startPomodoro(habitId: string): void {
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit || habit.timerStatus === 'TAMAMLANDI') return;

    const runningHabit = this.habits().find(
      (h) => h.id !== habitId && h.timerStatus === 'DEVAM_EDIYOR',
    );
    if (runningHabit) {
      this.singleTaskWarningModal.set({ runningHabit, attemptedHabit: habit });
      this.toastService.warning(
        'Aynı anda birden çok işin yapılması odağı ve verimliliği düşürür! Başka bir alışkanlığa başlamadan önce devam eden alışkanlıkları durdur/tamamla.',
        'Tek Odak Kuralı ⚠️',
      );
      return;
    }

    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    this.habits.update((list) =>
      list.map((h) => (h.id === habitId ? { ...h, timerStatus: 'DEVAM_EDIYOR' } : h)),
    );

    const intervalId = setInterval(() => {
      const current = this.habits().find((h) => h.id === habitId);
      if (!current || current.timerStatus !== 'DEVAM_EDIYOR') {
        clearInterval(intervalId);
        return;
      }

      if (current.remainingSeconds <= 1) {
        clearInterval(intervalId);
        this.habits.update((list) =>
          list.map((h) =>
            h.id === habitId ? { ...h, remainingSeconds: 0, timerIntervalId: undefined } : h,
          ),
        );
        playBellNotificationSound();
        const expired = this.habits().find((h) => h.id === habitId);
        if (expired) this.timeExpiredModalHabit.set(expired);
      } else {
        this.habits.update((list) =>
          list.map((h) =>
            h.id === habitId ? { ...h, remainingSeconds: h.remainingSeconds - 1 } : h,
          ),
        );
      }
    }, 1000);

    this.habits.update((list) =>
      list.map((h) => (h.id === habitId ? { ...h, timerIntervalId: intervalId } : h)),
    );
  }

  pausePomodoro(habitId: string): void {
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit) return;
    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    this.habits.update((list) =>
      list.map((h) =>
        h.id === habitId ? { ...h, timerStatus: 'DURAKLATILDI', timerIntervalId: undefined } : h,
      ),
    );
  }

  resetPomodoro(habitId: string): void {
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit) return;
    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    this.habits.update((list) =>
      list.map((h) =>
        h.id === habitId
          ? {
              ...h,
              remainingSeconds: h.initialSeconds,
              timerStatus: 'HAZIR',
              completed: false,
              timerIntervalId: undefined,
            }
          : h,
      ),
    );
  }

  addExtraTime(habitId: string, minutes: number): void {
    const extraSeconds = Math.max(1, minutes) * 60;
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit) return;
    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    const newRemaining = habit.remainingSeconds + extraSeconds;
    const newInitial = Math.max(habit.initialSeconds, newRemaining);

    this.habits.update((list) =>
      list.map((h) =>
        h.id === habitId
          ? {
              ...h,
              remainingSeconds: newRemaining,
              initialSeconds: newInitial,
              timerStatus: 'DEVAM_EDIYOR',
              timerIntervalId: undefined,
            }
          : h,
      ),
    );

    this.timeExpiredModalHabit.set(null);
    this.toastService.info(
      `+${minutes} dakika odaklanma süresi eklendi! Sayaç devam ediyor.`,
      'Süre Eklendi ⏱️',
    );
    this.startPomodoro(habitId);
  }

  completeHabit(habitId: string): void {
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit || habit.completed) return;
    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    this.habits.update((list) =>
      list.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completed: true,
              timerStatus: 'TAMAMLANDI',
              twoMinuteModeActive: false,
              microStepDone: true,
              remainingSeconds: 0,
              timerIntervalId: undefined,
            }
          : h,
      ),
    );

    this.timeExpiredModalHabit.set(null);

    const catTier = this.categoryTiers().find(
      (ct) => ct.category.toUpperCase() === habit.category.toUpperCase(),
    );
    const catIcon = catTier?.icon || '🎖️';
    const catName = catTier?.categoryDisplayName || habit.categoryLabel;

    this.toastService.success(
      `"+${habit.rewardXp} XP" ve 1x ${catIcon} ${catName} Rozeti kazanıldı!`,
      'Alışkanlık Tamamlandı 🎉',
    );

    this.castIdentityVote(habit.identityId, false);
    this.awardCategoryBadge(habit.category);
    this.updateTodayStreakCompletion();

    this.habitService.toggleHabit(habitId, false).subscribe();
  }

  closeTimeExpiredModal(): void {
    this.timeExpiredModalHabit.set(null);
  }

  closeSingleTaskWarningModal(): void {
    this.singleTaskWarningModal.set(null);
  }

  pauseRunningAndStartAttempted(): void {
    const modalData = this.singleTaskWarningModal();
    if (!modalData) return;

    this.pausePomodoro(modalData.runningHabit.id);
    this.singleTaskWarningModal.set(null);
    this.toastService.info(
      `"${modalData.runningHabit.title}" duraklatıldı. Şimdi "${modalData.attemptedHabit.title}" başlatılıyor.`,
      'Odak Değiştirildi 🔄',
    );
    this.startPomodoro(modalData.attemptedHabit.id);
  }

  toggleHabit(id: string): void {
    const habit = this.habits().find((h) => h.id === id);
    if (!habit) return;

    if (!habit.completed) {
      this.completeHabit(id);
      return;
    }

    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);
    this.habits.update((list) =>
      list.map((h) =>
        h.id === id
          ? {
              ...h,
              completed: false,
              microStepDone: false,
              timerStatus: 'HAZIR',
              remainingSeconds: h.initialSeconds,
              timerIntervalId: undefined,
            }
          : h,
      ),
    );
    this.revokeIdentityVote(habit.identityId);
    this.revokeCategoryBadge(habit.category);
    this.toastService.info(`"${habit.title}" tamamlanma durumu geri alındı.`, 'Durum Güncellendi');
    this.updateTodayStreakCompletion();
    this.habitService.toggleHabit(id, false).subscribe();
  }

  toggleTwoMinuteMode(id: string): void {
    this.habits.update((list) =>
      list.map((h) => (h.id === id ? { ...h, twoMinuteModeActive: !h.twoMinuteModeActive } : h)),
    );
  }

  completeViaMicroStep(id: string): void {
    const habit = this.habits().find((h) => h.id === id);
    if (!habit) return;

    const nextDone = !habit.microStepDone;
    this.habits.update((list) =>
      list.map((h) => (h.id === id ? { ...h, microStepDone: nextDone } : h)),
    );

    if (nextDone) {
      this.masteryStep3Done.set(true);
      this.toastService.success(
        '2 Dakika kuralı mikro adımı yapıldı! Sürtünme sıfırlandı, artık odaklanmaya hazırsınız. ⚡',
        'Mikro Adım Tamamlandı ✓',
      );
    } else {
      this.toastService.info('Mikro adım tamamlanma durumu geri alındı.', 'Güncellendi');
    }
  }

  toggleAddHabitForm(): void {
    this.showAddHabitForm.update((v) => {
      const nextVal = !v;
      if (nextVal) {
        this.newHabitScheduledDay.set(this.activeScheduleTab());
        this.clearSpecificTime();
        const catIdent = findIdentityByCategory(this.identities(), this.newHabitCategory);
        if (catIdent) {
          this.newHabitIdentityId = catIdent.id;
        } else if (this.identities().length > 0) {
          this.newHabitIdentityId = this.identities()[0].id;
        }
      }
      return nextVal;
    });
  }

  switchScheduleTab(tab: ScheduledDay): void {
    this.activeScheduleTab.set(tab);
  }

  setScheduledDay(day: ScheduledDay): void {
    this.newHabitScheduledDay.set(day);
  }

  openAddHabitForCurrentTab(): void {
    this.newHabitScheduledDay.set(this.activeScheduleTab());
    this.clearSpecificTime();
    this.showAddHabitForm.set(true);
  }

  moveHabitToDay(habitId: string, targetDay: ScheduledDay): void {
    this.habits.update((list) =>
      list.map((h) =>
        h.id === habitId
          ? {
              ...h,
              scheduledDay: targetDay,
              scheduledDate: targetDay === 'BUGUN' ? this.todayIso : this.tomorrowIso,
            }
          : h,
      ),
    );
    this.saveStoredSchedule(habitId, targetDay);
    this.updateTodayStreakCompletion();
    const dayLabel = targetDay === 'BUGUN' ? 'Bugün' : 'Yarın';
    this.toastService.info(`Alışkanlık ${dayLabel} programına taşındı.`, 'Program Güncellendi 📅');
  }

  toggleEnvironmentPrepared(habitId: string): void {
    this.habits.update((list) =>
      list.map((h) => {
        if (h.id !== habitId) return h;
        const nextState = !h.environmentPrepared;
        if (nextState) {
          this.toastService.success(
            'Yarının ortamı hazırlandı! (1. Yasa: İşareti Görünür Kıl)',
            'Çevre Tasarlandı 🌿',
          );
        }
        return { ...h, environmentPrepared: nextState };
      }),
    );
  }

  openDeleteConfirmModal(habit: UserHabit, event?: Event): void {
    event?.stopPropagation();
    this.deleteConfirmModalHabit.set(habit);
  }

  closeDeleteConfirmModal(): void {
    this.deleteConfirmModalHabit.set(null);
  }

  confirmDeleteHabit(): void {
    const habit = this.deleteConfirmModalHabit();
    if (!habit) return;
    this.deleteConfirmModalHabit.set(null);
    this.deleteHabit(habit.id);
  }

  deleteHabit(id: string, event?: Event): void {
    event?.stopPropagation();
    const habit = this.habits().find((h) => h.id === id);
    if (!habit) return;
    if (habit.timerIntervalId) clearInterval(habit.timerIntervalId);

    const targetIdentity =
      this.identities().find((i) => i.id === habit.identityId) ||
      findIdentityByCategory(this.identities(), habit.category);
    this.revokeIdentityVote(targetIdentity ? targetIdentity.id : habit.identityId);
    this.revokeCategoryBadge(habit.category);

    this.removeStoredSchedule(id);
    this.removeStoredCreatedDate(id);
    const prevHabits = this.habits();
    this.habits.update((list) => list.filter((h) => h.id !== id));
    this.toastService.info(`"${habit.title}" alışkanlığı kaldırıldı.`, 'Alışkanlık Silindi');

    this.habitService.deleteHabit(id).subscribe({
      next: () => {
        this.habitService.loadDashboardSummary().subscribe({
          next: (res) => {
            if (res.success && res.data) this.applyDashboardSummary(res.data);
          },
        });
      },
      error: () => {
        this.habits.set(prevHabits);
        this.castIdentityVote(targetIdentity ? targetIdentity.id : habit.identityId, false);
        this.awardCategoryBadge(habit.category);
        this.toastService.error('Alışkanlık silinirken bir hata oluştu.', 'Hata');
      },
    });
  }

  addHabit(): void {
    const title = this.newHabitTitle.trim();
    if (!title) return;

    const scheduledDay = this.newHabitScheduledDay();
    const scheduledDate = scheduledDay === 'BUGUN' ? this.todayIso : this.tomorrowIso;
    const createdDate = this.todayIso;

    const categoryKey = this.newHabitCategory || 'KARIYER';
    const selectedIdentity =
      this.identities().find((i) => i.id === this.newHabitIdentityId) ||
      findIdentityByCategory(this.identities(), categoryKey) ||
      this.identities()[0];
    const targetMins = Math.max(1, this.newHabitTargetMinutes || 25);

    const rawCue = this.newHabitCue.trim();
    let effectiveCue = rawCue;
    if (this.newHabitSpecificTime) {
      const timeWithSuffix = formatTurkishTimeWithLocative(this.newHabitSpecificTime);
      effectiveCue = rawCue
        ? rawCue.toLowerCase().includes(this.newHabitSpecificTime)
          ? rawCue
          : `Saat ${timeWithSuffix} - ${rawCue}`
        : `Saat ${timeWithSuffix}`;
    } else if (!effectiveCue) {
      effectiveCue = 'Belirlenen saatte';
    }

    const isValidUuid = (val?: string | null) =>
      !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);

    const request = {
      identityPublicId: isValidUuid(selectedIdentity?.id) ? selectedIdentity?.id : undefined,
      title,
      category: categoryKey,
      cueTrigger: effectiveCue,
      targetLocation: this.newHabitLocation.trim() || 'Çalışma Masası',
      responseMicroStep: this.newHabitMicroStep.trim() || 'İlk 2 dakikayı tamamla',
      rewardXp: 20,
      targetMinutes: targetMins,
      scheduledDay,
      scheduledDate,
    };

    this.habitService.createHabit(request).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const newH = res.data;
          const mins = newH.targetMinutes || targetMins;
          const userHabit: UserHabit = {
            id: newH.publicId,
            title: newH.title,
            category: (newH.category ? newH.category.toLowerCase() : 'kariyer') as UserHabit['category'],
            categoryLabel: getCategoryLabel(newH.category),
            identityId: newH.identityPublicId || 'pro',
            cue: newH.cueTrigger,
            targetLocation: newH.targetLocation || this.newHabitLocation.trim() || 'Çalışma Masası',
            craving: newH.cravingBenefit || 'Yaşam dengesini ve zindeliği korumak',
            twoMinuteMicroStep: newH.responseMicroStep,
            rewardXp: newH.rewardXp,
            timeEstimate: `${mins} dk`,
            targetMinutes: mins,
            completed: false,
            twoMinuteModeActive: false,
            microStepDone: false,
            timerStatus: 'HAZIR',
            remainingSeconds: mins * 60,
            initialSeconds: mins * 60,
            scheduledDay,
            scheduledDate,
            createdDate,
            environmentPrepared: false,
          };
          this.saveStoredSchedule(userHabit.id, scheduledDay);
          this.saveStoredCreatedDate(userHabit.id, createdDate);
          this.habits.update((list) => [...list, userHabit]);
          this.activeScheduleTab.set(scheduledDay);
          const dayLabel = scheduledDay === 'BUGUN' ? 'Bugün' : 'Yarın';
          this.toastService.success(
            `"${userHabit.title}" ${dayLabel} programına ve Ajandam masa takvimine post-it olarak eklendi!`,
            'Alışkanlık & Post-it Eklendi 📌',
          );
          this.habitService.loadDashboardSummary().subscribe({
            next: (summaryRes) => {
              if (summaryRes.success && summaryRes.data) {
                this.applyDashboardSummary(summaryRes.data);
              }
            },
          });
        }
      },
      error: () => {
        this.toastService.error('Alışkanlık kaydedilirken bir sorun oluştu.', 'Hata');
      },
    });

    this.newHabitTitle = '';
    this.newHabitCue = '';
    this.clearSpecificTime();
    this.newHabitMicroStep = '';
    this.newHabitTargetMinutes = 25;
    this.newHabitScheduledDay.set(this.activeScheduleTab());
    this.showAddHabitForm.set(false);
  }

  startEditHabit(habit: UserHabit, event?: Event): void {
    event?.stopPropagation();
    this.editingHabitId.set(habit.id);
    this.editHabitTitle = habit.title;
    this.editHabitCategory = habit.category;
    this.editHabitIdentityId = habit.identityId;
    this.editHabitLocation = habit.targetLocation || 'Çalışma Masası';
    this.editHabitMicroStep = habit.twoMinuteMicroStep || 'İlk 2 dakikayı tamamla';
    this.editHabitTargetMinutes = habit.targetMinutes || 25;
    this.editHabitCue = habit.cue || '';

    const timeMatch = habit.cue?.match(/(?:Saat\s+)?(\d{1,2})[:.](\d{2})/i);
    if (timeMatch) {
      this.editHabitHour = timeMatch[1].padStart(2, '0');
      this.editHabitMinute = timeMatch[2];
      this.editHabitSpecificTime = `${this.editHabitHour}:${this.editHabitMinute}`;
    } else {
      this.editHabitHour = '';
      this.editHabitMinute = '00';
      this.editHabitSpecificTime = '';
    }
  }

  cancelEditHabit(): void {
    this.editingHabitId.set(null);
    this.clearEditSpecificTime();
  }

  onEditTimeChange(): void {
    if (this.editHabitHour) {
      const min = this.editHabitMinute || '00';
      this.editHabitSpecificTime = `${this.editHabitHour}:${min}`;
      this.editHabitCue = `Saat ${formatTurkishTimeWithLocative(this.editHabitSpecificTime)}`;
    } else {
      this.editHabitSpecificTime = '';
    }
  }

  clearEditSpecificTime(): void {
    this.editHabitHour = '';
    this.editHabitMinute = '00';
    this.editHabitSpecificTime = '';
    this.editHabitCue = '';
  }

  adjustEditHour(delta: number): void {
    const baseH = this.editHabitHour ? parseInt(this.editHabitHour, 10) : new Date().getHours();
    this.editHabitHour = String((baseH + delta + 24) % 24).padStart(2, '0');
    if (!this.editHabitMinute) this.editHabitMinute = '00';
    this.onEditTimeChange();
  }

  adjustEditMinute(delta: number): void {
    if (!this.editHabitHour) {
      this.editHabitHour = String(new Date().getHours()).padStart(2, '0');
    }
    const baseM = this.editHabitMinute ? parseInt(this.editHabitMinute, 10) : 0;
    this.editHabitMinute = String((baseM + delta + 60) % 60).padStart(2, '0');
    this.onEditTimeChange();
  }

  setEditCurrentTime(): void {
    const now = new Date();
    const roundedMin = Math.round(now.getMinutes() / 5) * 5;
    if (roundedMin >= 60) {
      this.editHabitHour = String((now.getHours() + 1) % 24).padStart(2, '0');
      this.editHabitMinute = '00';
    } else {
      this.editHabitHour = String(now.getHours()).padStart(2, '0');
      this.editHabitMinute = String(roundedMin).padStart(2, '0');
    }
    this.onEditTimeChange();
  }

  onEditHourInputChange(event: Event): void {
    const num = parseInt((event.target as HTMLInputElement).value, 10);
    if (!isNaN(num) && num >= 0 && num <= 23) {
      this.editHabitHour = String(num).padStart(2, '0');
      if (!this.editHabitMinute) this.editHabitMinute = '00';
      this.onEditTimeChange();
    }
  }

  onEditMinuteInputChange(event: Event): void {
    const num = parseInt((event.target as HTMLInputElement).value, 10);
    if (!isNaN(num) && num >= 0 && num <= 59) {
      this.editHabitMinute = String(num).padStart(2, '0');
      if (!this.editHabitHour) {
        this.editHabitHour = String(new Date().getHours()).padStart(2, '0');
      }
      this.onEditTimeChange();
    }
  }

  setEditLocation(loc: string): void {
    this.editHabitLocation = loc;
  }

  setEditTargetMinutes(mins: number): void {
    this.editHabitTargetMinutes = mins;
  }

  saveEditHabit(habitId: string): void {
    const title = this.editHabitTitle.trim();
    if (!title) {
      this.toastService.warning('Lütfen alışkanlık adı giriniz.', 'Eksik Bilgi');
      return;
    }

    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit) return;

    const categoryKey = (this.editHabitCategory || 'kariyer').toUpperCase();
    const categoryKeyLower = categoryKey.toLowerCase() as UserHabit['category'];
    const selectedIdentity =
      this.identities().find((i) => i.id === this.editHabitIdentityId) ||
      findIdentityByCategory(this.identities(), categoryKey) ||
      this.identities()[0];
    const targetMins = Math.max(1, this.editHabitTargetMinutes || 25);

    let effectiveCue = this.editHabitCue.trim();
    if (this.editHabitSpecificTime) {
      const timeWithSuffix = formatTurkishTimeWithLocative(this.editHabitSpecificTime);
      effectiveCue = effectiveCue
        ? effectiveCue.toLowerCase().includes(this.editHabitSpecificTime)
          ? effectiveCue
          : `Saat ${timeWithSuffix} - ${effectiveCue}`
        : `Saat ${timeWithSuffix}`;
    } else if (!effectiveCue) {
      effectiveCue = 'Belirlenen saatte';
    }

    const newLocation = this.editHabitLocation.trim() || 'Çalışma Masası';
    const newMicroStep = this.editHabitMicroStep.trim() || 'İlk 2 dakikayı tamamla';

    this.habits.update((list) =>
      list.map((h) => {
        if (h.id !== habitId) return h;
        const newInitialSeconds = targetMins * 60;
        const newRemainingSeconds =
          h.timerStatus === 'DEVAM_EDIYOR' || h.timerStatus === 'DURAKLATILDI'
            ? h.remainingSeconds
            : newInitialSeconds;
        return {
          ...h,
          title,
          category: categoryKeyLower,
          categoryLabel: getCategoryLabel(categoryKey),
          identityId: selectedIdentity?.id || h.identityId,
          cue: effectiveCue,
          targetLocation: newLocation,
          twoMinuteMicroStep: newMicroStep,
          targetMinutes: targetMins,
          timeEstimate: `${targetMins} dk`,
          initialSeconds: newInitialSeconds,
          remainingSeconds: newRemainingSeconds,
        };
      }),
    );

    this.editingHabitId.set(null);
    this.clearEditSpecificTime();

    const isValidUuid = (val?: string | null) =>
      !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
    const effectiveIdentityId = isValidUuid(selectedIdentity?.id)
      ? selectedIdentity?.id
      : isValidUuid(habit.identityId)
        ? habit.identityId
        : undefined;

    this.habitService
      .updateHabit(habitId, {
        identityPublicId: effectiveIdentityId,
        title,
        category: categoryKey,
        cueTrigger: effectiveCue,
        targetLocation: newLocation,
        responseMicroStep: newMicroStep,
        targetMinutes: targetMins,
        rewardXp: habit.rewardXp || 20,
      })
      .subscribe({
        next: () => {
          this.toastService.success(
            `"${title}" alışkanlığı başarıyla güncellendi!`,
            'Alışkanlık Güncellendi 🎯',
          );
          this.habitService.loadDashboardSummary().subscribe({
            next: (res) => {
              if (res.success && res.data) this.applyDashboardSummary(res.data);
            },
          });
        },
        error: () => {
          // Local state preserved
        },
      });
  }

  startTwoMinuteForHabit(habitId: string): void {
    const habit = this.habits().find((h) => h.id === habitId);
    if (!habit) return;
    this.habits.update((list) =>
      list.map((h) => (h.id === habitId ? { ...h, twoMinuteModeActive: true } : h)),
    );
    this.activeScheduleTab.set('BUGUN');
    this.masteryStep3Done.set(true);
    this.scrollToHabits();
    this.toastService.info(
      `"${habit.title}" için 2 Dakika Kuralı açıldı. Sadece ilk mikro adımı atman yeterli!`,
      'Sürtünme Sıfırlandı ⚡',
    );
  }

  moveRemainingTodayHabitsToTomorrow(): void {
    const remainingIds = this.todayHabits()
      .filter((h) => !h.completed && h.timerStatus !== 'TAMAMLANDI')
      .map((h) => h.id);

    if (remainingIds.length === 0) return;

    const remainingSet = new Set(remainingIds);
    this.habits.update((list) =>
      list.map((h) => {
        if (!remainingSet.has(h.id)) return h;
        if (h.timerIntervalId) clearInterval(h.timerIntervalId);
        return {
          ...h,
          scheduledDay: 'YARIN' as ScheduledDay,
          scheduledDate: this.tomorrowIso,
          timerStatus: 'HAZIR' as HabitTimerStatus,
          remainingSeconds: h.initialSeconds,
          timerIntervalId: undefined,
        };
      }),
    );

    for (const id of remainingIds) {
      this.saveStoredSchedule(id, 'YARIN');
    }
    this.updateTodayStreakCompletion();
    this.toastService.success(
      `Kalan ${remainingIds.length} alışkanlık yarının programına aktarıldı. Günü huzurla kapatabilirsin.`,
      'Yarına Aktarıldı 📅',
    );
  }

  nextQuote(): void {
    this.activeQuoteIndex.update((idx) => (idx + 1) % this.quotes.length);
  }

  toggleMasteryGuide(): void {
    this.isMasteryGuideCollapsed.update((v) => !v);
  }

  toggleExplainer(key: string): void {
    this.activeExplainer.update((cur) => (cur === key ? null : key));
  }

  setProgramTab(tab: DashboardProgramTab): void {
    this.activeProgramTab.set(tab);
    const queryParamValue =
      tab === 'IDENTITIES'
        ? 'identities'
        : tab === 'TIERS'
          ? 'tiers'
          : tab === 'AGENDA'
            ? 'agenda'
            : 'program';
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab: queryParamValue },
      queryParamsHandling: 'merge',
    });
  }

  openQuickHabitFromAgenda(): void {
    this.newHabitScheduledDay.set('BUGUN');
    const catIdent = findIdentityByCategory(this.identities(), this.newHabitCategory);
    if (catIdent) {
      this.newHabitIdentityId = catIdent.id;
    } else if (this.identities().length > 0) {
      this.newHabitIdentityId = this.identities()[0].id;
    }
    this.showAgendaQuickAdd.set(true);
  }

  addHabitFromAgenda(): void {
    if (!this.newHabitTitle.trim()) return;
    this.newHabitScheduledDay.set('BUGUN');
    this.addHabit();
    this.showAgendaQuickAdd.set(false);
  }

  getCompletedCountForDay(day: DeskCalendarDay): number {
    return day.habits.filter((h) => h.completed || h.timerStatus === 'TAMAMLANDI').length;
  }

  scrollToIdentities(): void {
    this.setProgramTab('IDENTITIES');
    setTimeout(() => {
      document.getElementById('identity-matrix-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  scrollToHabits(): void {
    this.setProgramTab('PROGRAM');
    setTimeout(() => {
      document.getElementById('habits-section')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }

  scrollToDailySummary(): void {
    document.getElementById('daily-summary-section')?.scrollIntoView({ behavior: 'smooth' });
  }

  triggerMasteryTwoMinuteQuickAction(): void {
    const incomplete = this.habits().find((h) => !h.completed);
    if (incomplete) {
      this.habits.update((list) =>
        list.map((h) => (h.id === incomplete.id ? { ...h, twoMinuteModeActive: true } : h)),
      );
      this.scrollToHabits();
    }
    this.masteryStep3Done.set(true);
    this.toastService.info(
      '2 Dakika Kuralı devrede! Görev sürtünmesiz mikro adıma indirgendi. Sadece ilk 2 dakikalık adımı atın!',
      'Sürtünme Sıfırlandı ⚡',
    );
  }

  getIdentityDisplayName(identityId?: string): string {
    if (!identityId) return 'Üretken Kimlik';
    const match =
      this.identities().find((i) => i.id === identityId) ||
      findIdentityByCategory(this.identities(), identityId);
    return match ? match.name : 'Üretken Kimlik';
  }

  onCategorySelectChange(catKey: string): void {
    this.newHabitCategory = catKey;
    const catIdent = findIdentityByCategory(this.identities(), catKey);
    if (catIdent) {
      this.newHabitIdentityId = catIdent.id;
    }
  }

  private castIdentityVote(identityId: string, sendToBackend = true): void {
    const fallback = this.identities().some((i) => i.id === identityId)
      ? null
      : findIdentityByCategory(this.identities(), identityId);
    const effectiveId = fallback ? fallback.id : identityId;

    this.identities.update((list) =>
      list.map((item) => {
        if (item.id !== effectiveId) return item;
        const nextVotes = item.totalVotes + 1;
        const nextLevel = nextVotes >= item.votesThreshold ? item.level + 1 : item.level;
        if (nextLevel > item.level) {
          this.toastService.success(
            `Tebrikler! ${item.name} kimliğinde Seviye ${nextLevel}'e yükseldiniz!`,
            'Seviye Atlandı 🏆',
          );
        }
        return { ...item, totalVotes: nextVotes, level: nextLevel };
      }),
    );

    if (sendToBackend && effectiveId && effectiveId.length > 10) {
      this.habitService.castVote(effectiveId).subscribe();
    }
  }

  private revokeIdentityVote(identityId: string): void {
    const fallback = this.identities().some((i) => i.id === identityId)
      ? null
      : findIdentityByCategory(this.identities(), identityId);
    const effectiveId = fallback ? fallback.id : identityId;

    this.identities.update((list) =>
      list.map((item) =>
        item.id === effectiveId && item.totalVotes > 0
          ? { ...item, totalVotes: item.totalVotes - 1 }
          : item,
      ),
    );
  }

  private awardCategoryBadge(categoryKey: string): void {
    const normKey = categoryKey?.toUpperCase();
    this.categoryTiers.update((list) =>
      list.map((item) => {
        if (item.category.toUpperCase() !== normKey) return item;
        const newTotal = item.totalBadgesEarned + 1;
        const calc = calculateTierProgress(newTotal);
        if (calc.tier !== item.currentTier) {
          this.toastService.success(
            `Tebrikler! ${item.categoryDisplayName} kategorisinde ${calc.tierName} (${calc.tierIcon})'ne terfi ettiniz!`,
            'KÜME ATLADINIZ! 🏆',
          );
        }
        return {
          ...item,
          totalBadgesEarned: newTotal,
          currentTier: calc.tier,
          currentTierName: calc.tierName,
          currentTierIcon: calc.tierIcon,
          currentTierBadgeCount: calc.badgesInTier,
          nextTierRequiredCount: calc.requiredForNext,
          nextTierName: calc.nextTierName,
          progressPercentage: calc.percentage,
          maxTierReached: calc.tier === 'DIAMOND',
        };
      }),
    );
  }

  private revokeCategoryBadge(categoryKey: string): void {
    const normKey = categoryKey?.toUpperCase();
    this.categoryTiers.update((list) =>
      list.map((item) => {
        if (item.category.toUpperCase() !== normKey || item.totalBadgesEarned <= 0) return item;
        const newTotal = item.totalBadgesEarned - 1;
        const calc = calculateTierProgress(newTotal);
        return {
          ...item,
          totalBadgesEarned: newTotal,
          currentTier: calc.tier,
          currentTierName: calc.tierName,
          currentTierIcon: calc.tierIcon,
          currentTierBadgeCount: calc.badgesInTier,
          nextTierRequiredCount: calc.requiredForNext,
          nextTierName: calc.nextTierName,
          progressPercentage: calc.percentage,
          maxTierReached: calc.tier === 'DIAMOND',
        };
      }),
    );
  }

  private getStoredScheduleMap(): Record<string, ScheduledDay> {
    try {
      const raw = localStorage.getItem('atomic_habit_schedules');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private saveStoredSchedule(habitId: string, day: ScheduledDay): void {
    try {
      const map = this.getStoredScheduleMap();
      map[habitId] = day;
      localStorage.setItem('atomic_habit_schedules', JSON.stringify(map));
      localStorage.setItem('atomic_habit_schedule_last_date', this.todayIso);
    } catch {
      // Ignore localStorage errors
    }
  }

  private removeStoredSchedule(habitId: string): void {
    try {
      const map = this.getStoredScheduleMap();
      delete map[habitId];
      localStorage.setItem('atomic_habit_schedules', JSON.stringify(map));
    } catch {
      // Ignore localStorage errors
    }
  }

  private getStoredCreatedDateMap(): Record<string, string> {
    try {
      const raw = localStorage.getItem('atomic_habit_created_dates');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  private saveStoredCreatedDate(habitId: string, isoDate: string): void {
    try {
      const map = this.getStoredCreatedDateMap();
      map[habitId] = isoDate;
      localStorage.setItem('atomic_habit_created_dates', JSON.stringify(map));
    } catch {
      // Ignore localStorage errors
    }
  }

  private removeStoredCreatedDate(habitId: string): void {
    try {
      const map = this.getStoredCreatedDateMap();
      delete map[habitId];
      localStorage.setItem('atomic_habit_created_dates', JSON.stringify(map));
    } catch {
      // Ignore localStorage errors
    }
  }

  private checkAndApplyStoredMidnightRollover(): void {
    const today = formatIsoDate(new Date());
    const lastDate = localStorage.getItem('atomic_habit_schedule_last_date');

    if (!lastDate) {
      localStorage.setItem('atomic_habit_schedule_last_date', today);
      return;
    }

    if (lastDate !== today) {
      const scheduleMap = this.getStoredScheduleMap();
      let hasChanges = false;
      for (const habitId of Object.keys(scheduleMap)) {
        if (scheduleMap[habitId] === 'YARIN') {
          scheduleMap[habitId] = 'BUGUN';
          hasChanges = true;
        }
      }
      if (hasChanges) {
        localStorage.setItem('atomic_habit_schedules', JSON.stringify(scheduleMap));
      }
      localStorage.setItem('atomic_habit_schedule_last_date', today);
    }
  }

  private startMidnightWatcher(): void {
    this.scheduleNextMidnightTimer();
    this.midnightCheckIntervalId = setInterval(() => {
      if (formatIsoDate(new Date()) !== this.todayIso) {
        this.handleMidnightRollover();
      }
    }, 30000);
  }

  private scheduleNextMidnightTimer(): void {
    if (this.midnightTimerId) clearTimeout(this.midnightTimerId);
    const now = new Date();
    const nextMidnight = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      0,
      0,
      1,
      0,
    );
    const msUntilMidnight = Math.max(1000, nextMidnight.getTime() - now.getTime());
    this.midnightTimerId = setTimeout(() => this.handleMidnightRollover(), msUntilMidnight);
  }

  private handleMidnightRollover(): void {
    this.updateDateState();

    const scheduleMap = this.getStoredScheduleMap();
    let movedCount = 0;
    for (const habitId of Object.keys(scheduleMap)) {
      if (scheduleMap[habitId] === 'YARIN') {
        scheduleMap[habitId] = 'BUGUN';
        movedCount++;
      }
    }
    localStorage.setItem('atomic_habit_schedules', JSON.stringify(scheduleMap));
    localStorage.setItem('atomic_habit_schedule_last_date', this.todayIso);

    for (const h of this.habits()) {
      if (h.timerIntervalId) clearInterval(h.timerIntervalId);
    }

    this.habits.update((list) =>
      list.map((h) => ({
        ...h,
        scheduledDay: 'BUGUN',
        scheduledDate: this.todayIso,
        completed: false,
        microStepDone: false,
        timerStatus: 'HAZIR',
        remainingSeconds: h.initialSeconds,
        timerIntervalId: undefined,
      })),
    );

    this.activeScheduleTab.set('BUGUN');

    this.habitService.loadDashboardSummary().subscribe({
      next: (res) => {
        if (res.success && res.data) this.applyDashboardSummary(res.data);
      },
    });

    if (movedCount > 0) {
      this.toastService.success(
        `00:00 Gün dönümü gerçekleşti! Dün hazırladığınız ${movedCount} adet yarının programı bugünün programına aktarıldı. 🌅`,
        'Yeni Gün Başladı 🗓️',
      );
    } else {
      this.toastService.info(
        '00:00 Gün dönümü gerçekleşti! Yeni günün hedeflerine hazır mısınız? 🌅',
        'Yeni Gün Başladı 🗓️',
      );
    }

    this.scheduleNextMidnightTimer();
  }
}
