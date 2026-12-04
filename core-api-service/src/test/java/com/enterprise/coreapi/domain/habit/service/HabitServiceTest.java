package com.enterprise.coreapi.domain.habit.service;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.habit.dto.CreateHabitRequest;
import com.enterprise.coreapi.domain.habit.dto.DashboardSummaryResponse;
import com.enterprise.coreapi.domain.habit.dto.HabitResponse;
import com.enterprise.coreapi.domain.habit.dto.IdentityResponse;
import com.enterprise.coreapi.domain.habit.entity.CategoryTierProgress;
import com.enterprise.coreapi.domain.habit.entity.Habit;
import com.enterprise.coreapi.domain.habit.entity.HabitCategory;
import com.enterprise.coreapi.domain.habit.entity.HabitLog;
import com.enterprise.coreapi.domain.habit.entity.Identity;
import com.enterprise.coreapi.domain.habit.mapper.HabitMapper;
import com.enterprise.coreapi.domain.habit.mapper.KaizenReflectionMapper;
import com.enterprise.coreapi.domain.habit.repository.CategoryTierProgressRepository;
import com.enterprise.coreapi.domain.habit.repository.HabitLogRepository;
import com.enterprise.coreapi.domain.habit.repository.HabitRepository;
import com.enterprise.coreapi.domain.habit.repository.IdentityRepository;
import com.enterprise.coreapi.domain.habit.repository.KaizenReflectionRepository;
import com.enterprise.coreapi.domain.user.entity.User;
import com.enterprise.coreapi.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class HabitServiceTest {

    @Mock
    private HabitRepository habitRepository;
    @Mock
    private HabitLogRepository habitLogRepository;
    @Mock
    private IdentityRepository identityRepository;
    @Mock
    private KaizenReflectionRepository kaizenReflectionRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private IdentityService identityService;
    @Mock
    private CategoryTierProgressRepository categoryTierProgressRepository;
    @Mock
    private HabitMapper habitMapper;
    @Mock
    private KaizenReflectionMapper kaizenReflectionMapper;

    @InjectMocks
    private HabitServiceImpl habitService;

    private User user;
    private Identity identity;
    private Habit habit;

    @BeforeEach
    void setUp() {
        user = new User("burak@enterprise.com", "encoded", "Burak", "Kaya");
        identity = new Identity(user, "Sürekli Öğrenen & Düşünür", "Her gün öğrenir", "📖", "#A855F7", 40);
        habit = new Habit(user, identity, "20 sayfa kitap oku", HabitCategory.ZIHIN, "Kahveden sonra", "1 sayfa oku", 25);
    }

    private HabitResponse toDto(Habit h, boolean completedToday) {
        return new HabitResponse(
                h.getPublicId(),
                h.getIdentity() != null ? h.getIdentity().getPublicId() : null,
                h.getIdentity() != null ? h.getIdentity().getName() : null,
                h.getTitle(),
                h.getCategory().name(),
                h.getCueTrigger(),
                h.getTargetLocation(),
                h.getHabitStackCurrent(),
                h.getHabitStackNew(),
                h.getCravingBenefit(),
                h.getResponseMicroStep(),
                h.getRewardXp(),
                h.getFrequency(),
                h.getTargetMinutes(),
                h.getCurrentStreak(),
                h.getBestStreak(),
                h.isActive(),
                completedToday
        );
    }

    @Test
    @DisplayName("Yeni alışkanlık oluşturulurken varsayılan mekan, XP ve hedef dakika uygulanmalıdır")
    void shouldCreateHabitWithSensibleDefaults() {
        CreateHabitRequest request = new CreateHabitRequest(
                identity.getPublicId().toString(),
                "Sabah yürüyüşü",
                "BEDEN",
                "Uyanınca ayakkabıları giy",
                "   ",
                null,
                null,
                "Enerji artışı",
                "Kapıdan dışarı 2 dakika çık",
                0,
                0
        );

        when(userRepository.findByPublicId(user.getPublicId())).thenReturn(Optional.of(user));
        when(identityRepository.findByPublicIdAndUser_PublicId(identity.getPublicId(), user.getPublicId()))
                .thenReturn(Optional.of(identity));
        when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(habitMapper.toResponse(any(Habit.class))).thenAnswer(inv -> toDto(inv.getArgument(0), false));

        HabitResponse response = habitService.createHabit(user.getPublicId(), request);

        assertThat(response.title()).isEqualTo("Sabah yürüyüşü");
        assertThat(response.category()).isEqualTo("BEDEN");
        assertThat(response.targetLocation()).isEqualTo("Çalışma Alanı");
        assertThat(response.rewardXp()).isEqualTo(20);
        assertThat(response.targetMinutes()).isEqualTo(15);
        assertThat(response.completedToday()).isFalse();
    }

    @Test
    @DisplayName("Alışkanlık tamamlandığında streak, kimlik oyu ve kategori rozeti artmalıdır")
    void shouldIncrementStreakIdentityVoteAndBadgeWhenCompletingHabit() {
        CategoryTierProgress progress = new CategoryTierProgress(user, HabitCategory.ZIHIN);

        when(habitRepository.findByPublicIdAndUser_PublicId(habit.getPublicId(), user.getPublicId()))
                .thenReturn(Optional.of(habit));
        when(habitLogRepository.findByHabit_PublicIdAndLogDate(eq(habit.getPublicId()), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        when(categoryTierProgressRepository.findByUser_PublicIdAndCategory(user.getPublicId(), HabitCategory.ZIHIN))
                .thenReturn(Optional.of(progress));
        when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(habitMapper.toResponse(any(Habit.class))).thenAnswer(inv -> toDto(inv.getArgument(0), false));

        HabitResponse response = habitService.toggleHabitCompletion(habit.getPublicId(), user.getPublicId(), true);

        assertThat(response.completedToday()).isTrue();
        assertThat(habit.getCurrentStreak()).isEqualTo(1);
        assertThat(identity.getTotalVotes()).isEqualTo(1);
        assertThat(progress.getTotalBadges()).isEqualTo(1);
        verify(habitLogRepository).save(any(HabitLog.class));
        verify(identityRepository).save(identity);
        verify(categoryTierProgressRepository).save(progress);
    }

    @Test
    @DisplayName("Tamamlanmış alışkanlık geri alındığında streak, kimlik oyu ve rozet geri alınmalıdır")
    void shouldRevertStreakIdentityVoteAndBadgeWhenUncheckingHabit() {
        habit.incrementStreak();
        identity.addVote();
        CategoryTierProgress progress = new CategoryTierProgress(user, HabitCategory.ZIHIN);
        progress.incrementBadge();
        HabitLog existingLog = new HabitLog(habit, user, LocalDate.now(), false, 25);

        when(habitRepository.findByPublicIdAndUser_PublicId(habit.getPublicId(), user.getPublicId()))
                .thenReturn(Optional.of(habit));
        when(habitLogRepository.findByHabit_PublicIdAndLogDate(eq(habit.getPublicId()), any(LocalDate.class)))
                .thenReturn(Optional.of(existingLog));
        when(categoryTierProgressRepository.findByUser_PublicIdAndCategory(user.getPublicId(), HabitCategory.ZIHIN))
                .thenReturn(Optional.of(progress));
        when(habitRepository.save(any(Habit.class))).thenAnswer(inv -> inv.getArgument(0));
        when(habitMapper.toResponse(any(Habit.class))).thenAnswer(inv -> toDto(inv.getArgument(0), false));

        HabitResponse response = habitService.toggleHabitCompletion(habit.getPublicId(), user.getPublicId(), false);

        assertThat(response.completedToday()).isFalse();
        assertThat(habit.getCurrentStreak()).isZero();
        assertThat(identity.getTotalVotes()).isZero();
        assertThat(progress.getTotalBadges()).isZero();
        verify(habitLogRepository).delete(existingLog);
    }

    @Test
    @DisplayName("Bulunamayan alışkanlık için toggle çağrısı RESOURCE_NOT_FOUND fırlatmalıdır")
    void shouldThrowWhenHabitNotFoundOnToggle() {
        UUID missingId = UUID.randomUUID();
        when(habitRepository.findByPublicIdAndUser_PublicId(missingId, user.getPublicId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> habitService.toggleHabitCompletion(missingId, user.getPublicId(), false))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.RESOURCE_NOT_FOUND));
    }

    @Test
    @DisplayName("Dashboard özeti tamamlanma oranını, XP ve kimlik oylarını doğru hesaplamalıdır")
    void shouldComputeDashboardSummaryCorrectly() {
        Habit completedHabit = new Habit(user, identity, "Kitap oku", HabitCategory.ZIHIN, "Akşam", "1 sayfa", 30);
        completedHabit.incrementStreak();
        completedHabit.incrementStreak();
        Habit pendingHabit = new Habit(user, identity, "Koşu", HabitCategory.BEDEN, "Sabah", "Ayakkabı giy", 20);
        HabitLog completedLog = new HabitLog(completedHabit, user, LocalDate.now(), false, 30);

        // completedHabit ve pendingHabit DB'ye kaydedilmediğinden id'leri ayırt edebilmek için mock üzerinden davranış verelim
        Habit spyCompleted = spy(completedHabit);
        Habit spyPending = spy(pendingHabit);
        when(spyCompleted.getId()).thenReturn(1L);
        when(spyPending.getId()).thenReturn(2L);
        HabitLog spyLog = spy(completedLog);
        when(spyLog.getHabit()).thenReturn(spyCompleted);

        IdentityResponse idRes = new IdentityResponse(identity.getPublicId(), identity.getName(), identity.getTagline(),
                identity.getIcon(), identity.getColor(), 1, 7, 40, 1);

        HabitResponse completedDto = toDto(completedHabit, false);
        HabitResponse pendingDto = toDto(pendingHabit, false);

        when(identityService.getIdentitiesForUser(user.getPublicId())).thenReturn(List.of(idRes));
        when(habitRepository.findAllByUser_PublicIdAndActiveTrueOrderByCreatedAtAsc(user.getPublicId()))
                .thenReturn(List.of(spyCompleted, spyPending));
        when(habitLogRepository.findAllByUser_PublicIdAndLogDate(eq(user.getPublicId()), any(LocalDate.class)))
                .thenReturn(List.of(spyLog));
        when(habitMapper.toResponse(spyCompleted)).thenReturn(completedDto);
        when(habitMapper.toResponse(spyPending)).thenReturn(pendingDto);
        HabitLog yesterdayLog = new HabitLog(pendingHabit, user, LocalDate.now().minusDays(1), false, 20);
        when(habitLogRepository.findAllByUser_PublicIdAndLogDateBetween(
                eq(user.getPublicId()), any(LocalDate.class), any(LocalDate.class)))
                .thenReturn(List.of(yesterdayLog, spyLog));
        when(kaizenReflectionRepository.findByUser_PublicIdAndReflectionDate(eq(user.getPublicId()), any(LocalDate.class)))
                .thenReturn(Optional.empty());
        when(categoryTierProgressRepository.findAllByUser_PublicId(user.getPublicId())).thenReturn(List.of());

        DashboardSummaryResponse summary = habitService.getDashboardSummary(user.getPublicId());

        assertThat(summary.totalHabits()).isEqualTo(2);
        assertThat(summary.completedHabits()).isEqualTo(1);
        assertThat(summary.completionRate()).isEqualTo(50);
        assertThat(summary.totalEarnedXp()).isEqualTo(30);
        assertThat(summary.totalIdentityVotes()).isEqualTo(7);
        assertThat(summary.currentStreak()).isEqualTo(2);
        assertThat(summary.categoryTiers()).hasSize(HabitCategory.values().length);
        assertThat(summary.weeklyMomentum()).isNotNull();
        assertThat(summary.weeklyMomentum().yesterdayCompletedCount()).isEqualTo(1);
        assertThat(summary.weeklyMomentum().yesterdayEarnedXp()).isEqualTo(20);
        assertThat(summary.weeklyMomentum().last7DaysCompletedCount()).isEqualTo(2);
        assertThat(summary.weeklyMomentum().last7DaysTotalXp()).isEqualTo(50);
        assertThat(summary.weeklyMomentum().activeDaysLast7()).isEqualTo(2);
        assertThat(summary.weeklyMomentum().dailyActivity()).hasSize(7);
    }
}
