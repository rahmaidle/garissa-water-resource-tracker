import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import ProtectedRoute from '@/routes/ProtectedRoute';
import * as AuthContextModule from '@/context/AuthContext';
import type { User } from '@/types';

function renderProtected(allowedRoles: User['role'][] | undefined, initialPath = '/admin') {
  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route element={<ProtectedRoute allowedRoles={allowedRoles} />}>
          <Route path="/admin" element={<div>Admin dashboard content</div>} />
        </Route>
        <Route path="/login" element={<div>Login page</div>} />
        <Route path="/unauthorized" element={<div>Unauthorized page</div>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProtectedRoute', () => {
  it('redirects to /login when there is no authenticated user', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: null, isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderProtected(['admin']);
    expect(screen.getByText('Login page')).toBeInTheDocument();
  });

  it('redirects to /unauthorized when the user role is not in allowedRoles', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { userId: 'u-1', fullName: 'Fatuma', email: 'public@gwrt.go.ke', role: 'public_user' },
      isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderProtected(['admin']);
    expect(screen.getByText('Unauthorized page')).toBeInTheDocument();
  });

  it('renders the nested route when the user has an allowed role', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { userId: 'u-2', fullName: 'System Admin', email: 'admin@gwrt.go.ke', role: 'admin' },
      isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderProtected(['admin']);
    expect(screen.getByText('Admin dashboard content')).toBeInTheDocument();
  });

  it('renders the nested route when no allowedRoles restriction is given', () => {
    vi.spyOn(AuthContextModule, 'useAuth').mockReturnValue({
      user: { userId: 'u-3', fullName: 'Ahmed', email: 'officer@gwrt.go.ke', role: 'field_officer' },
      isLoading: false, login: vi.fn(), logout: vi.fn(), refreshUser: vi.fn(),
    });

    renderProtected(undefined);
    expect(screen.getByText('Admin dashboard content')).toBeInTheDocument();
  });
});
