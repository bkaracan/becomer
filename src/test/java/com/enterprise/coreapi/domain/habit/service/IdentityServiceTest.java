package com.enterprise.coreapi.domain.habit.service;

import com.enterprise.coreapi.common.exception.ApiException;
import com.enterprise.coreapi.common.exception.ErrorCode;
import com.enterprise.coreapi.domain.habit.dto.CreateIdentityRequest;
import com.enterprise.coreapi.domain.habit.dto.IdentityResponse;
import com.enterprise.coreapi.domain.habit.entity.Identity;
import com.enterprise.coreapi.domain.habit.mapper.IdentityMapper;
import com.enterprise.coreapi.domain.habit.repository.IdentityRepository;
import com.enterprise.coreapi.domain.user.entity.User;
import com.enterprise.coreapi.domain.user.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class IdentityServiceTest {

    @Mock
    private IdentityRepository identityRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private IdentityMapper identityMapper;

    @InjectMocks
    private IdentityServiceImpl identityService;

    private User user;

    @BeforeEach
    void setUp() {
        user = new User("burak@enterprise.com", "encoded", "Burak", "Kaya");
    }

    @Test
    @DisplayName("Yeni kimlik oluşturulurken eksik ikon, renk ve eşik değerleri varsayılanlarla doldurulmalıdır")
    void shouldCreateIdentityWithDefaults() {
        CreateIdentityRequest request = new CreateIdentityRequest("Yazar", "Her gün yazar", null, null, 0);

        when(userRepository.findByPublicId(user.getPublicId())).thenReturn(Optional.of(user));
        when(identityRepository.save(any(Identity.class))).thenAnswer(inv -> inv.getArgument(0));
        when(identityMapper.toResponse(any(Identity.class))).thenAnswer(inv -> {
            Identity saved = inv.getArgument(0);
            return new IdentityResponse(saved.getPublicId(), saved.getName(), saved.getTagline(),
                    saved.getIcon(), saved.getColor(), saved.getLevel(), saved.getTotalVotes(),
                    saved.getVotesThreshold(), saved.getDisplayOrder());
        });

        IdentityResponse response = identityService.createIdentity(user.getPublicId(), request);

        assertThat(response.icon()).isEqualTo("🎯");
        assertThat(response.color()).isEqualTo("#6366F1");
        assertThat(response.votesThreshold()).isEqualTo(50);
    }

    @Test
    @DisplayName("Kimliğe oy verildiğinde toplam oy sayısı artmalıdır")
    void shouldCastVoteSuccessfully() {
        Identity identity = new Identity(user, "Koşucu", "Her gün koşar", "🏃", "#10B981", 35);
        when(identityRepository.findByPublicIdAndUser_PublicId(identity.getPublicId(), user.getPublicId()))
                .thenReturn(Optional.of(identity));
        when(identityRepository.save(identity)).thenReturn(identity);
        when(identityMapper.toResponse(identity)).thenReturn(
                new IdentityResponse(identity.getPublicId(), identity.getName(), identity.getTagline(),
                        identity.getIcon(), identity.getColor(), 1, 1, 35, 1)
        );

        IdentityResponse response = identityService.castVote(identity.getPublicId(), user.getPublicId());

        assertThat(identity.getTotalVotes()).isEqualTo(1);
        assertThat(response.totalVotes()).isEqualTo(1);
    }

    @Test
    @DisplayName("Olmayan kimliğe oy verilmeye çalışıldığında RESOURCE_NOT_FOUND fırlatılmalıdır")
    void shouldThrowWhenIdentityNotFoundOnCastVote() {
        UUID missingId = UUID.randomUUID();
        when(identityRepository.findByPublicIdAndUser_PublicId(missingId, user.getPublicId()))
                .thenReturn(Optional.empty());

        assertThatThrownBy(() -> identityService.castVote(missingId, user.getPublicId()))
                .isInstanceOf(ApiException.class)
                .satisfies(ex -> assertThat(((ApiException) ex).getErrorCode()).isEqualTo(ErrorCode.RESOURCE_NOT_FOUND));
    }

    @Test
    @DisplayName("Boş kullanıcı profili için 8 varsayılan kimlik otomatik eklenmelidir")
    @SuppressWarnings("unchecked")
    void shouldSeedEightDefaultIdentitiesWhenEmpty() {
        when(userRepository.findByPublicId(user.getPublicId())).thenReturn(Optional.of(user));
        when(identityRepository.findAllByUser_PublicIdOrderByDisplayOrderAsc(user.getPublicId())).thenReturn(List.of());

        identityService.seedDefaultIdentitiesIfEmpty(user.getPublicId());

        ArgumentCaptor<List<Identity>> captor = ArgumentCaptor.forClass(List.class);
        verify(identityRepository).saveAll(captor.capture());
        assertThat(captor.getValue()).hasSize(8);
    }
}
