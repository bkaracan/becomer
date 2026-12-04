export type HabitTimerStatus = 'HAZIR' | 'DEVAM_EDIYOR' | 'DURAKLATILDI' | 'TAMAMLANDI';
export type ScheduledDay = 'BUGUN' | 'YARIN';
export type DashboardProgramTab = 'PROGRAM' | 'IDENTITIES' | 'TIERS' | 'AGENDA';

export interface UserHabit {
  id: string;
  title: string;
  category:
    | 'zihin'
    | 'beden'
    | 'kariyer'
    | 'odak'
    | 'sosyal'
    | 'hobi'
    | 'sinema_kultur'
    | 'eglence_oyun';
  categoryLabel: string;
  identityId: string;
  // 4 Yasa Alanları
  cue: string; // 1. Yasa: Görünür Kıl (İşaret & Alışkanlık Demeti)
  targetLocation: string; // 1. Yasa: Çevre Tasarımı (Uygulama Niyeti Mekanı)
  craving: string; // 2. Yasa: Çekici Kıl (İstek & Neden)
  twoMinuteMicroStep: string; // 3. Yasa: Kolaylaştır (2 Dakika Kuralı)
  rewardXp: number; // 4. Yasa: Doyurucu Kıl (Ödül & XP)
  timeEstimate: string;
  targetMinutes: number; // Hedef Odak Süresi (dk)
  completed: boolean;
  twoMinuteModeActive?: boolean;
  microStepDone?: boolean;
  // Pomodoro Sayacı Alanları
  timerStatus: HabitTimerStatus;
  remainingSeconds: number;
  initialSeconds: number;
  timerIntervalId?: ReturnType<typeof setInterval>;
  // Atomik Alışkanlıklar Planlama: Yalnızca Bugün veya Yarın
  scheduledDay: ScheduledDay;
  scheduledDate: string; // YYYY-MM-DD
  createdDate?: string; // YYYY-MM-DD
  environmentPrepared?: boolean;
}

export interface DeskCalendarDay {
  isoDate: string;
  dayNumber: number;
  dayName: string;
  dayShort: string;
  monthLong: string;
  monthShort: string;
  year: number;
  isToday: boolean;
  isTomorrow: boolean;
  isWeekend: boolean;
  habits: UserHabit[];
}

export interface UserIdentity {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  level: number;
  totalVotes: number;
  votesThreshold: number;
  color: string;
}

export interface DayStreakItem {
  dayName: string;
  dayShort: string;
  completed: boolean;
  isToday: boolean;
  score: number;
}

export interface CategoryTierItem {
  category: string;
  categoryDisplayName: string;
  icon: string;
  currentTier: 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'DIAMOND';
  currentTierName: string;
  currentTierIcon: string;
  currentTierBadgeCount: number;
  nextTierRequiredCount: number;
  totalBadgesEarned: number;
  progressPercentage: number;
  nextTierName: string;
  maxTierReached: boolean;
}

export interface SingleTaskWarningData {
  runningHabit: UserHabit;
  attemptedHabit: UserHabit;
}

export interface HabitCategoryOption {
  key: string;
  label: string;
  icon: string;
  defaultIdentity: string;
}

export interface HabitInspiration {
  title: string;
  cue: string;
  location: string;
  microStep: string;
}

export interface DashboardQuote {
  text: string;
  author: string;
  source: string;
}
