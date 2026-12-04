import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, it, expect, beforeEach } from 'vitest';
import { DailySummaryCardComponent } from './daily-summary-card.component';
import { UserHabit, UserIdentity } from '../../models/dashboard.models';
import { WeeklyMomentumResponse } from '@core/models';

const sampleIdentities: UserIdentity[] = [
  {
    id: 'id-reader',
    name: 'Sürekli Öğrenen & Düşünür',
    tagline: 'Her gün öğrenir',
    icon: '📖',
    level: 1,
    totalVotes: 5,
    votesThreshold: 40,
    color: '#A855F7',
  },
  {
    id: 'id-health',
    name: 'Zinde ve Enerjik Birey',
    tagline: 'Hareket eder',
    icon: '🏃',
    level: 1,
    totalVotes: 2,
    votesThreshold: 35,
    color: '#10B981',
  },
];

function createHabit(overrides: Partial<UserHabit>): UserHabit {
  return {
    id: 'h-1',
    title: 'Kitap Oku',
    category: 'zihin',
    categoryLabel: 'Zihin / Gelişim',
    identityId: 'id-reader',
    cue: 'Kahveden sonra',
    targetLocation: 'Kütüphane',
    craving: 'Odak',
    twoMinuteMicroStep: '1 sayfa oku',
    rewardXp: 25,
    timeEstimate: '20 dk',
    targetMinutes: 20,
    completed: false,
    timerStatus: 'HAZIR',
    remainingSeconds: 1200,
    initialSeconds: 1200,
    scheduledDay: 'BUGUN',
    scheduledDate: '2026-12-05',
    ...overrides,
  };
}

describe('DailySummaryCardComponent', () => {
  let fixture: ComponentFixture<DailySummaryCardComponent>;
  let component: DailySummaryCardComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DailySummaryCardComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(DailySummaryCardComponent);
    component = fixture.componentInstance;
  });

  it('computes today gains, top boosted identity and lightest remaining habit', () => {
    const habits: UserHabit[] = [
      createHabit({ id: 'h-1', completed: true, timerStatus: 'TAMAMLANDI', rewardXp: 30, targetMinutes: 25 }),
      createHabit({
        id: 'h-2',
        title: '5 Dk Esneme',
        category: 'beden',
        identityId: 'id-health',
        completed: false,
        targetMinutes: 5,
      }),
      createHabit({
        id: 'h-3',
        title: '45 Dk Derin Çalışma',
        completed: false,
        targetMinutes: 45,
      }),
    ];

    fixture.componentRef.setInput('todayHabits', habits);
    fixture.componentRef.setInput('identities', sampleIdentities);
    fixture.detectChanges();

    expect(component.completedCount()).toBe(1);
    expect(component.completionRate()).toBe(33);
    expect(component.earnedXpToday()).toBe(30);
    expect(component.focusMinutesToday()).toBe(25);
    expect(component.topBoostedIdentity()?.identity.id).toBe('id-reader');
    expect(component.lightestRemainingHabit()?.id).toBe('h-2');
  });

  it('compares today dynamically against yesterday and updates last 7-day bar live', () => {
    const momentum: WeeklyMomentumResponse = {
      yesterdayCompletedCount: 1,
      yesterdayEarnedXp: 20,
      last7DaysCompletedCount: 3,
      last7DaysTotalXp: 60,
      activeDaysLast7: 2,
      dailyActivity: [
        { date: '2026-11-29', dayShort: 'Paz', completedCount: 0, earnedXp: 0 },
        { date: '2026-11-30', dayShort: 'Pzt', completedCount: 2, earnedXp: 40 },
        { date: '2026-12-01', dayShort: 'Sal', completedCount: 0, earnedXp: 0 },
        { date: '2026-12-02', dayShort: 'Çar', completedCount: 0, earnedXp: 0 },
        { date: '2026-12-03', dayShort: 'Per', completedCount: 0, earnedXp: 0 },
        { date: '2026-12-04', dayShort: 'Cum', completedCount: 1, earnedXp: 20 },
        { date: '2026-12-05', dayShort: 'Cmt', completedCount: 0, earnedXp: 0 },
      ],
    };

    const habits: UserHabit[] = [
      createHabit({ id: 'h-1', completed: true, timerStatus: 'TAMAMLANDI', rewardXp: 25 }),
      createHabit({ id: 'h-2', completed: true, timerStatus: 'TAMAMLANDI', rewardXp: 25 }),
    ];

    fixture.componentRef.setInput('todayHabits', habits);
    fixture.componentRef.setInput('identities', sampleIdentities);
    fixture.componentRef.setInput('weeklyMomentum', momentum);
    fixture.detectChanges();

    expect(component.completionRate()).toBe(100);
    expect(component.yesterdayComparison()?.icon).toBe('🔥');
    expect(component.liveActiveDaysLast7()).toBe(3);
    const todayBar = component.liveSevenDayBars()[6];
    expect(todayBar.isToday).toBe(true);
    expect(todayBar.completedCount).toBe(2);
    expect(todayBar.earnedXp).toBe(50);
  });
});
