import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { AuthService } from './auth.service';
import { TokenStorageService } from './token-storage.service';

describe('AuthService', () => {
  let service: AuthService;
  let tokenStorage: TokenStorageService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        AuthService,
        TokenStorageService,
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    });
    service = TestBed.inject(AuthService);
    tokenStorage = TestBed.inject(TokenStorageService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
    localStorage.clear();
    sessionStorage.clear();
  });

  it('should exchange one-time social code and establish session', () => {
    const mockUser = {
      publicId: 'user-1',
      email: 'burak@enterprise.com',
      firstName: 'Burak',
      lastName: 'Kaya',
      hasLocalPassword: false,
      status: 'ACTIVE',
      roles: ['ROLE_USER'],
      socialAccounts: [],
      createdAt: '2026-01-01T00:00:00Z',
    };

    service.exchangeSocialCode('opaque-code-123').subscribe((res) => {
      expect(res.success).toBe(true);
      expect(res.data.accessToken).toBe('jwt.token.value');
    });

    const req = httpTesting.expectOne('/api/v1/auth/social/exchange');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ code: 'opaque-code-123' });

    req.flush({
      success: true,
      message: 'OK',
      data: {
        accessToken: 'jwt.token.value',
        tokenType: 'Bearer',
        expiresIn: 600,
        refreshToken: 'refresh-1',
        user: mockUser,
      },
      timestamp: '2026-01-01T00:00:00Z',
    });

    expect(service.isAuthenticated()).toBe(true);
    expect(tokenStorage.getAccessToken()).toBe('jwt.token.value');
    expect(service.currentUser()?.email).toBe('burak@enterprise.com');
  });

  it('should clear token and current user on logout', () => {
    const router = TestBed.inject(Router);
    const navigateSpy = vi.spyOn(router, 'navigate').mockResolvedValue(true);

    tokenStorage.setAccessToken('jwt.token.value');
    expect(service.isAuthenticated()).toBe(true);

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(tokenStorage.getAccessToken()).toBeNull();
    expect(service.currentUser()).toBeNull();
    expect(navigateSpy).toHaveBeenCalledWith(['/auth/login']);
  });
});
