import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from '@/pages/LandingPage';
import api from '@/lib/api';

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn() },
}));

const mockedApi = api as unknown as { get: ReturnType<typeof vi.fn> };

function renderLanding() {
  return render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>
  );
}

describe('LandingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 42, page: 1, limit: 1, totalPages: 42 } } });
  });

  it('renders the hero headline and primary CTAs', () => {
    renderLanding();
    expect(screen.getByText(/Real-time visibility into every water point/i)).toBeInTheDocument();
    expect(screen.getAllByText('Get Started').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sign In').length + screen.getAllByText('Sign in').length).toBeGreaterThan(0);
  });

  it('links primary CTAs to registration and sign-in respectively', () => {
    renderLanding();
    const getStartedLinks = screen.getAllByText('Get Started').map((el) => el.closest('a'));
    getStartedLinks.forEach((link) => expect(link).toHaveAttribute('href', '/register'));

    const signInLinks = screen.getAllByText(/sign in/i).map((el) => el.closest('a')).filter(Boolean);
    signInLinks.forEach((link) => expect(link).toHaveAttribute('href', '/login'));
  });

  it('renders all major marketing sections', () => {
    renderLanding();
    expect(screen.getByText('Everything one water authority needs')).toBeInTheDocument();
    expect(screen.getByText('Designed around how water actually gets managed')).toBeInTheDocument();
    expect(screen.getByText('All six sub-counties, one system')).toBeInTheDocument();
    expect(screen.getByText('What the people using it say')).toBeInTheDocument();
    expect(screen.getByText('What GWRT is designed to change')).toBeInTheDocument();
    expect(screen.getByText('Ready to see it running on real data?')).toBeInTheDocument();
  });

  it('lists all six real Garissa County sub-counties in the coverage section', () => {
    renderLanding();
    ['Garissa Township', 'Balambala', 'Lagdera', 'Dadaab', 'Fafi', 'Ijara'].forEach((name) => {
      expect(screen.getByText(name)).toBeInTheDocument();
    });
  });

  it('fetches and displays the live water point count from the public API', async () => {
    renderLanding();
    await waitFor(() => expect(mockedApi.get).toHaveBeenCalledWith('/water-points', { params: { limit: 1 } }));
    await waitFor(() => expect(screen.getByText('42')).toBeInTheDocument(), { timeout: 2000 });
    expect(screen.getByText('Live')).toBeInTheDocument();
  });

  it('does not crash and falls back gracefully if the stats request fails', async () => {
    mockedApi.get.mockRejectedValue(new Error('network error'));
    renderLanding();
    await waitFor(() => expect(mockedApi.get).toHaveBeenCalled());
    expect(screen.getByText('Water points registered')).toBeInTheDocument();
  });

  it('includes footer contact information', () => {
    renderLanding();
    expect(screen.getByText(/water@garissa\.go\.ke/)).toBeInTheDocument();
    expect(screen.getByText(/Garissa County Water Office/)).toBeInTheDocument();
  });
});
