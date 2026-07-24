import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from '@/pages/auth/LoginPage';
import * as AuthContextModule from '@/context/AuthContext';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return { ...actual, useNavigate: () => mockNavigate };
});

function renderLoginPage() {
  return render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
  });

  it('renders email and password fields and a sign-in button', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderLoginPage();
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('shows a validation error message when login fails', async () => {
    const failingLogin = vi.fn().mockRejectedValue({ response: { data: { message: 'Invalid email or password.' } } });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: failingLogin, logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'wrong@gwrt.go.ke');
    await user.type(screen.getByPlaceholderText('••••••••'), 'wrong-password');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText('Invalid email or password.')).toBeInTheDocument();
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('redirects an admin to /admin after a successful login', async () => {
    const successLogin = vi.fn().mockResolvedValue({
      userId: 'u-1', fullName: 'System Admin', email: 'admin@gwrt.go.ke', role: 'admin',
    });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: successLogin, logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'admin@gwrt.go.ke');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/admin'));
  });

  it('redirects a field officer to /officer after a successful login', async () => {
    const successLogin = vi.fn().mockResolvedValue({
      userId: 'u-2', fullName: 'Ahmed', email: 'officer1@gwrt.go.ke', role: 'field_officer',
    });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: successLogin, logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'officer1@gwrt.go.ke');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/officer'));
  });

  it('redirects a public user to /portal after a successful login', async () => {
    const successLogin = vi.fn().mockResolvedValue({
      userId: 'u-3', fullName: 'Fatuma', email: 'public1@gwrt.go.ke', role: 'public_user',
    });
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: successLogin, logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderLoginPage();
    const user = userEvent.setup();
    await user.type(screen.getByPlaceholderText('you@example.com'), 'public1@gwrt.go.ke');
    await user.type(screen.getByPlaceholderText('••••••••'), 'Password123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => expect(mockNavigate).toHaveBeenCalledWith('/portal'));
  });
});
