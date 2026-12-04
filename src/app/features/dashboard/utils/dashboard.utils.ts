import {
  CATEGORY_LABEL_MAP,
  HABIT_CATEGORIES,
} from '../data/dashboard.constants';
import {
  DayStreakItem,
  HabitTimerStatus,
  UserHabit,
  UserIdentity,
} from '../models/dashboard.models';

export function getTurkishTimeLocativeSuffix(time: string): string {
  if (!time || !time.includes(':')) return "'da";
  const parts = time.split(':');
  const hour = parseInt(parts[0], 10);
  const minute = parseInt(parts[1], 10);

  if (isNaN(hour)) return "'da";

  if (isNaN(minute) || minute === 0) {
    switch (hour) {
      case 3:
      case 4:
      case 5:
      case 13:
      case 14:
      case 15:
      case 23:
        return "'te";
      case 1:
      case 2:
      case 7:
      case 8:
      case 11:
      case 12:
      case 17:
      case 18:
      case 20:
      case 21:
      case 22:
        return "'de";
      case 6:
      case 9:
      case 10:
      case 16:
      case 19:
      case 0:
      case 24:
      default:
        return "'da";
    }
  } else {
    if (minute === 10 || minute === 30) return "'da";
    if (minute === 20 || minute === 50) return "'de";
    if (minute === 40) return "'ta";

    const lastDigit = minute % 10;
    switch (lastDigit) {
      case 3:
      case 4:
      case 5:
        return "'te";
      case 1:
      case 2:
      case 7:
      case 8:
        return "'de";
      case 6:
      case 9:
      default:
        return "'da";
    }
  }
}

export function formatTurkishTimeWithLocative(time: string): string {
  if (!time) return '';
  return `${time}${getTurkishTimeLocativeSuffix(time)}`;
}

export function getTimePeriodLabel(specificTime: string): string {
  if (!specificTime) return '';
  const hour = parseInt(specificTime.split(':')[0], 10);
  if (isNaN(hour)) return '';
  if (hour >= 5 && hour < 12) return '🌅 Sabah Rutini';
  if (hour >= 12 && hour < 17) return '☀️ Öğle & Odak';
  if (hour >= 17 && hour < 22) return '🌆 Akşamüstü';
  return '🌙 Gece Dinlenmesi';
}

export function getTimePeriodBadgeClass(specificTime: string): string {
  if (!specificTime) return '';
  const hour = parseInt(specificTime.split(':')[0], 10);
  if (isNaN(hour)) return '';
  if (hour >= 5 && hour < 12) {
    return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30';
  }
  if (hour >= 12 && hour < 17) {
    return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30';
  }
  if (hour >= 17 && hour < 22) {
    return 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/30';
  }
  return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/30';
}

export function computeFormattedDate(d: Date): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    weekday: 'long',
  }).format(d);
}

export function computeShortDate(d: Date): string {
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
  }).format(d);
}

export function formatIsoDate(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateInitialWeekStreak(referenceDate = new Date()): DayStreakItem[] {
  const todayIndex = (referenceDate.getDay() + 6) % 7;
  const weekDays: Array<{ name: string; short: string }> = [
    { name: 'Pazartesi', short: 'Pzt' },
    { name: 'Salı', short: 'Sal' },
    { name: 'Çarşamba', short: 'Çar' },
    { name: 'Perşembe', short: 'Per' },
    { name: 'Cuma', short: 'Cum' },
    { name: 'Cumartesi', short: 'Cmt' },
    { name: 'Pazar', short: 'Paz' },
  ];

  return weekDays.map((d, idx) => ({
    dayName: d.name,
    dayShort: d.short,
    completed: false,
    isToday: idx === todayIndex,
    score: 0,
  }));
}

export function formatTimerSeconds(seconds: number): string {
  if (!seconds || seconds < 0) return '00:00';
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export function getTimerProgressPercent(habit: UserHabit): number {
  if (habit.timerStatus === 'TAMAMLANDI') return 100;
  if (!habit.initialSeconds || habit.initialSeconds <= 0) return 0;
  const elapsed = habit.initialSeconds - habit.remainingSeconds;
  return Math.min(100, Math.max(0, Math.round((elapsed / habit.initialSeconds) * 100)));
}

export function findIdentityByCategory(
  identities: UserIdentity[],
  catKey: string,
): UserIdentity | undefined {
  if (!catKey) return undefined;
  const key = catKey.toUpperCase();
  return identities.find((i) => {
    const name = i.name.toLowerCase();
    switch (key) {
      case 'SINEMA_KULTUR':
      case 'CULTURE':
        return (
          name.includes('sinema') ||
          name.includes('kültür') ||
          i.icon === '🎬' ||
          i.id === 'culture'
        );
      case 'EGLENCE_OYUN':
      case 'ENTERTAINER':
        return (
          name.includes('kaşif') ||
          name.includes('oyun') ||
          i.icon === '🎮' ||
          i.id === 'entertainer'
        );
      case 'ODAK':
      case 'MINDFUL':
        return (
          name.includes('dingin') ||
          name.includes('bilinçli') ||
          i.icon === '🧘' ||
          i.id === 'mindful'
        );
      case 'KARIYER':
      case 'PRO':
        return (
          name.includes('üretken') ||
          name.includes('profesyonel') ||
          i.icon === '💼' ||
          i.icon === '💻' ||
          i.id === 'pro'
        );
      case 'BEDEN':
      case 'HEALTH':
        return (
          name.includes('zinde') ||
          name.includes('enerjik') ||
          i.icon === '🏃' ||
          i.id === 'health'
        );
      case 'ZIHIN':
      case 'READER':
        return (
          name.includes('öğrenen') ||
          name.includes('düşünür') ||
          i.icon === '📖' ||
          i.id === 'reader'
        );
      case 'SOSYAL':
      case 'SOCIAL':
        return (
          name.includes('sosyal') || name.includes('dost') || i.icon === '☕' || i.id === 'social'
        );
      case 'HOBI':
      case 'CREATIVE':
        return (
          name.includes('yaratıcı') ||
          name.includes('sanat') ||
          i.icon === '🎨' ||
          i.id === 'creative'
        );
      default:
        return false;
    }
  });
}

export function getCategoryLabel(category?: string): string {
  return (category ? CATEGORY_LABEL_MAP[category.toUpperCase()] : null) || 'Genel';
}

export function getCategoryIcon(category?: string): string {
  const key = (category || 'KARIYER').toUpperCase();
  const found = HABIT_CATEGORIES.find((c) => c.key === key);
  return found ? found.icon : '📌';
}

export function getHabitCardStatusClass(habit: UserHabit): string {
  const isCompleted = habit.completed || habit.timerStatus === 'TAMAMLANDI';
  const effectiveStatus: HabitTimerStatus = isCompleted ? 'TAMAMLANDI' : habit.timerStatus;

  switch (effectiveStatus) {
    case 'DEVAM_EDIYOR':
      return 'border-emerald-500/70 bg-gradient-to-br from-emerald-500/15 via-teal-500/10 to-transparent ring-2 ring-emerald-500/35 shadow-lg shadow-emerald-500/15';
    case 'DURAKLATILDI':
      return 'border-amber-500/70 bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-transparent ring-2 ring-amber-500/35 shadow-md shadow-amber-500/15';
    case 'TAMAMLANDI':
      return 'border-cyan-500/70 bg-gradient-to-br from-cyan-500/15 via-teal-500/10 to-emerald-500/5 ring-2 ring-cyan-500/35 shadow-md shadow-cyan-500/15';
    case 'HAZIR':
    default:
      return 'border-blue-500/40 hover:border-blue-500/70 bg-gradient-to-br from-blue-500/10 via-indigo-500/5 to-transparent ring-1 ring-blue-500/20 shadow-sm shadow-blue-500/5';
  }
}

export function getHabitCardTopBarClass(habit: UserHabit): string {
  const isCompleted = habit.completed || habit.timerStatus === 'TAMAMLANDI';
  const effectiveStatus: HabitTimerStatus = isCompleted ? 'TAMAMLANDI' : habit.timerStatus;

  switch (effectiveStatus) {
    case 'DEVAM_EDIYOR':
      return 'bg-gradient-to-r from-emerald-500 via-teal-400 to-green-500 shadow-xs shadow-emerald-500/50 animate-pulse';
    case 'DURAKLATILDI':
      return 'bg-gradient-to-r from-amber-500 via-orange-400 to-yellow-500 shadow-xs shadow-amber-500/50';
    case 'TAMAMLANDI':
      return 'bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 shadow-xs shadow-cyan-500/50';
    case 'HAZIR':
    default:
      return 'bg-gradient-to-r from-blue-500 via-indigo-500 to-sky-400 shadow-xs shadow-blue-500/50';
  }
}

export function getHabitStatusBadgeClass(status: HabitTimerStatus): string {
  switch (status) {
    case 'DEVAM_EDIYOR':
      return 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/40 shadow-xs shadow-emerald-500/20';
    case 'DURAKLATILDI':
      return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/40 shadow-xs shadow-amber-500/20';
    case 'TAMAMLANDI':
      return 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/40 shadow-xs shadow-cyan-500/20';
    case 'HAZIR':
    default:
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/30 shadow-xs shadow-blue-500/10';
  }
}

export function getPostItStyle(habit: UserHabit, index: number): string {
  const isDone = habit.completed || habit.timerStatus === 'TAMAMLANDI';
  const tilt =
    index % 2 === 0 ? '-rotate-[0.6deg] hover:rotate-0' : 'rotate-[0.6deg] hover:rotate-0';
  if (isDone) {
    return `bg-gradient-to-br from-emerald-100 via-teal-100 to-amber-100 border-emerald-500/60 ${tilt}`;
  }

  switch (habit.category) {
    case 'zihin':
      return `bg-gradient-to-br from-amber-200 via-yellow-100 to-amber-100 border-amber-400/70 hover:scale-[1.01] ${tilt}`;
    case 'beden':
      return `bg-gradient-to-br from-lime-200 via-emerald-100 to-yellow-100 border-emerald-400/60 hover:scale-[1.01] ${tilt}`;
    case 'sosyal':
    case 'hobi':
      return `bg-gradient-to-br from-rose-200 via-pink-100 to-amber-100 border-rose-400/60 hover:scale-[1.01] ${tilt}`;
    case 'odak':
    case 'sinema_kultur':
      return `bg-gradient-to-br from-sky-200 via-cyan-100 to-indigo-100 border-sky-400/60 hover:scale-[1.01] ${tilt}`;
    default:
      return `bg-gradient-to-br from-yellow-200 via-amber-100 to-yellow-100 border-amber-400/80 hover:scale-[1.01] ${tilt}`;
  }
}

export function getCategoryBadgeClass(category: string): string {
  switch (category?.toLowerCase()) {
    case 'kariyer':
      return 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20';
    case 'beden':
      return 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20';
    case 'zihin':
      return 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20';
    case 'sosyal':
      return 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20';
    case 'hobi':
      return 'bg-pink-500/10 text-pink-600 dark:text-pink-400 border border-pink-500/20';
    case 'sinema_kultur':
      return 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20';
    case 'eglence_oyun':
      return 'bg-violet-500/10 text-violet-600 dark:text-violet-400 border border-violet-500/20';
    case 'odak':
      return 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20';
    default:
      return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border border-slate-500/20';
  }
}

export function getTierLevelIndex(tier: string): number {
  switch (tier) {
    case 'BRONZE':
      return 0;
    case 'SILVER':
      return 1;
    case 'GOLD':
      return 2;
    case 'PLATINUM':
      return 3;
    case 'DIAMOND':
      return 4;
    default:
      return 0;
  }
}

export function getTierBadgeStyle(tier: string): string {
  switch (tier) {
    case 'BRONZE':
      return 'bg-gradient-to-r from-amber-950/20 via-amber-900/15 to-amber-800/20 text-amber-700 dark:text-amber-300 border-amber-600/30 shadow-xs';
    case 'SILVER':
      return 'bg-gradient-to-r from-slate-200/70 via-slate-300/40 to-slate-200/60 dark:from-slate-800/60 dark:via-slate-700/40 dark:to-slate-800/50 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-600/50 shadow-xs';
    case 'GOLD':
      return 'bg-gradient-to-r from-amber-500/20 via-yellow-400/25 to-amber-500/15 text-amber-600 dark:text-yellow-300 border-amber-400/50 shadow-xs shadow-amber-500/10';
    case 'PLATINUM':
      return 'bg-gradient-to-r from-teal-500/20 via-emerald-400/20 to-cyan-500/20 text-teal-600 dark:text-teal-300 border-teal-400/50 shadow-xs shadow-teal-500/10';
    case 'DIAMOND':
      return 'bg-gradient-to-r from-cyan-500/25 via-blue-500/20 to-indigo-500/25 text-cyan-600 dark:text-cyan-200 border-cyan-400/60 shadow-sm shadow-cyan-500/25 ring-1 ring-cyan-400/30';
    default:
      return 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20';
  }
}

export function getTierCardStyle(tier: string): string {
  switch (tier) {
    case 'BRONZE':
      return 'hover:border-amber-600/40 hover:shadow-amber-900/5';
    case 'SILVER':
      return 'hover:border-slate-400/50 hover:shadow-slate-900/5';
    case 'GOLD':
      return 'hover:border-amber-400/50 hover:shadow-amber-500/10';
    case 'PLATINUM':
      return 'hover:border-teal-400/50 hover:shadow-teal-500/10';
    case 'DIAMOND':
      return 'hover:border-cyan-400/60 hover:shadow-cyan-500/15 border-cyan-500/20';
    default:
      return 'hover:border-indigo-500/30';
  }
}

export function getTierProgressGradient(tier: string): string {
  switch (tier) {
    case 'BRONZE':
      return 'from-amber-600 to-amber-500';
    case 'SILVER':
      return 'from-slate-400 to-slate-200';
    case 'GOLD':
      return 'from-amber-500 via-yellow-400 to-amber-300';
    case 'PLATINUM':
      return 'from-teal-500 via-emerald-400 to-cyan-400';
    case 'DIAMOND':
      return 'from-cyan-400 via-sky-300 to-indigo-400';
    default:
      return 'from-emerald-500 to-teal-400';
  }
}

export function getTierGlowStyle(tier: string): string {
  switch (tier) {
    case 'BRONZE':
      return 'from-amber-600/10 to-transparent';
    case 'SILVER':
      return 'from-slate-400/10 to-transparent';
    case 'GOLD':
      return 'from-amber-400/15 via-yellow-500/10 to-transparent';
    case 'PLATINUM':
      return 'from-teal-400/15 via-emerald-500/10 to-transparent';
    case 'DIAMOND':
      return 'from-cyan-400/20 via-blue-500/15 to-transparent';
    default:
      return 'from-indigo-500/10 to-transparent';
  }
}

export function calculateTierProgress(total: number) {
  if (total < 10) {
    const inTier = Math.max(0, total);
    return {
      tier: 'BRONZE' as const,
      tierName: 'Bronz Küme',
      tierIcon: '🥉',
      badgesInTier: inTier,
      requiredForNext: 10,
      nextTierName: 'Gümüş Küme',
      percentage: Math.min(100, Math.round((inTier / 10) * 100)),
    };
  }
  if (total < 35) {
    const inTier = total - 10;
    return {
      tier: 'SILVER' as const,
      tierName: 'Gümüş Küme',
      tierIcon: '🥈',
      badgesInTier: inTier,
      requiredForNext: 25,
      nextTierName: 'Altın Küme',
      percentage: Math.min(100, Math.round((inTier / 25) * 100)),
    };
  }
  if (total < 85) {
    const inTier = total - 35;
    return {
      tier: 'GOLD' as const,
      tierName: 'Altın Küme',
      tierIcon: '🥇',
      badgesInTier: inTier,
      requiredForNext: 50,
      nextTierName: 'Platin Küme',
      percentage: Math.min(100, Math.round((inTier / 50) * 100)),
    };
  }
  if (total < 185) {
    const inTier = total - 85;
    return {
      tier: 'PLATINUM' as const,
      tierName: 'Platin Küme',
      tierIcon: '💠',
      badgesInTier: inTier,
      requiredForNext: 100,
      nextTierName: 'Elmas Küme',
      percentage: Math.min(100, Math.round((inTier / 100) * 100)),
    };
  }
  return {
    tier: 'DIAMOND' as const,
    tierName: 'Elmas Küme',
    tierIcon: '💎',
    badgesInTier: total - 185,
    requiredForNext: 0,
    nextTierName: 'Zirve Seviye',
    percentage: 100,
  };
}

export function playBellNotificationSound(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();

    if (ctx.state === 'suspended') {
      ctx.resume();
    }

    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.15);
    gain1.gain.setValueAtTime(0, now);
    gain1.gain.linearRampToValueAtTime(0.2, now + 0.04);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);

    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.08);
    osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.22);
    gain2.gain.setValueAtTime(0, now + 0.08);
    gain2.gain.linearRampToValueAtTime(0.15, now + 0.14);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);

    osc1.start(now);
    osc1.stop(now + 1.2);
    osc2.start(now + 0.08);
    osc2.stop(now + 1.4);
  } catch {
    // Tarayıcı ses izni engeli varsa sessizce devam et
  }
}
