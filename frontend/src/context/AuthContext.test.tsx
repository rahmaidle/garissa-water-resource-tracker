import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: { post: vi.fn(), get: vi.fn() },
}));

const mockedApi = api as unknown as { post: ReturnType<typeof vi.fn>; get: ReturnType<typeof vi.fn> };

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('starts with no user when localStorage is empty', () => {
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.user).toBeNull();
  });

  it('restores the user from localStorage on mount', () => {
    localStorage.setItem('gwrt_user', JSON.stringify({ userId: 'u-1', fullName: 'Ahmed', email: 'ahmed@gwrt.go.ke', role: 'field_officer' }));
    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });
    expect(result.current.user?.fullName).toBe('Ahmed');
  });

  it('login() stores tokens and user, and updates state', async () => {
    mockedApi.post.mockResolvedValue({
      data: {
        data: {
          accessToken: 'access-token-123',
          refreshToken: 'refresh-token-456',
          user: { userId: 'u-1', fullName: 'System Admin', email: 'admin@gwrt.go.ke', role: 'admin' },
        },
      },
    });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await act(async () => {
      await result.current.login('admin@gwrt.go.ke', 'Password123!');
    });

    expect(mockedApi.post).toHaveBeenCalledWith('/auth/login', { email: 'admin@gwrt.go.ke', password: 'Password123!' });
    expect(localStorage.getItem('gwrt_access_token')).toBe('access-token-123');
    expect(localStorage.getItem('gwrt_refresh_token')).toBe('refresh-token-456');
    expect(result.current.user?.role).toBe('admin');
  });

  it('login() propagates a rejected promise on invalid credentials without touching localStorage', async () => {
    mockedApi.post.mockRejectedValue({ response: { data: { message: 'Invalid email or password.' } } });

    const { result } = renderHook(() => useAuth(), { wrapper: AuthProvider });

    await expect(
      act(async () => {
        await result.current.login('wrong@gwrt.go.ke', 'wrong-password');
      })
    ).rejects.toBeTruthy();

    expect(localStorage.getItem('gwrt_access_token')).toBeNull();
    expect(result.current.user).toBeNull();
  });

  it('useAuth() throws when used outside of an AuthProvider', () => {
    // Suppress the expected React error boundary console noise for this one assertion.
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within AuthProvider');
    consoleSpy.mockRestore();
  });
});
