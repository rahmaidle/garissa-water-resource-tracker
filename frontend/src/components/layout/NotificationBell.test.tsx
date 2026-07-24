import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import NotificationBell from '@/components/layout/NotificationBell';
import api from '@/lib/api';
import { useAuth } from '@/context/AuthContext';

vi.mock('@/lib/api', () => ({
  default: { get: vi.fn(), patch: vi.fn() },
}));

vi.mock('@/context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const navigateSpy = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...actual, useNavigate: () => navigateSpy };
});

const mockedApi = api as unknown as { get: ReturnType<typeof vi.fn>; patch: ReturnType<typeof vi.fn> };
const mockedUseAuth = useAuth as unknown as ReturnType<typeof vi.fn>;

function renderBell() {
  return render(
    <MemoryRouter>
      <NotificationBell />
    </MemoryRouter>
  );
}

const sampleNotifications = [
  {
    notification_id: 'n-1',
    title: 'New Complaint Submitted',
    message: 'A new Broken Pump complaint has been submitted.',
    type: 'warning',
    is_read: false,
    related_entity_type: 'complaint',
    related_entity_id: 'c-1',
    created_at: new Date().toISOString(),
  },
  {
    notification_id: 'n-2',
    title: 'Account Approved',
    message: 'Your GWRT account has been approved.',
    type: 'success',
    is_read: true,
    related_entity_type: null,
    related_entity_id: null,
    created_at: new Date().toISOString(),
  },
];

describe('NotificationBell', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedUseAuth.mockReturnValue({ user: { userId: 'u-1', fullName: 'Admin', email: 'admin@gwrt.go.ke', role: 'admin' } });
  });

  it('shows an unread count badge when there are unread notifications', async () => {
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 3, page: 1, limit: 1, totalPages: 3 } } });

    renderBell();

    await waitFor(() => expect(screen.getByText('3')).toBeInTheDocument());
  });

  it('does not show a badge when there are no unread notifications', async () => {
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 0, page: 1, limit: 1, totalPages: 1 } } });

    renderBell();

    await waitFor(() => expect(mockedApi.get).toHaveBeenCalled());
    expect(screen.queryByText('0')).not.toBeInTheDocument();
  });

  it('caps the displayed badge at "9+" for large unread counts', async () => {
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 42, page: 1, limit: 1, totalPages: 42 } } });

    renderBell();

    await waitFor(() => expect(screen.getByText('9+')).toBeInTheDocument());
  });

  it('opens the dropdown and lists recent notifications on click', async () => {
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 1, page: 1, limit: 1, totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: sampleNotifications, meta: { totalItems: 1, page: 1, limit: 10, totalPages: 1 } } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText('New Complaint Submitted')).toBeInTheDocument());
    expect(screen.getByText('Account Approved')).toBeInTheDocument();
  });

  it('shows an empty state when there are no notifications at all', async () => {
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 0, page: 1, limit: 10, totalPages: 1 } } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText("You're all caught up.")).toBeInTheDocument());
  });

  it('marks a notification as read and navigates to its resolved link when clicked', async () => {
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 1, page: 1, limit: 1, totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: sampleNotifications, meta: { totalItems: 1, page: 1, limit: 10, totalPages: 1 } } });
    mockedApi.patch.mockResolvedValue({ data: { success: true } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText('New Complaint Submitted')).toBeInTheDocument());
    fireEvent.click(screen.getByText('New Complaint Submitted'));

    expect(mockedApi.patch).toHaveBeenCalledWith('/notifications/n-1/read');
    expect(navigateSpy).toHaveBeenCalledWith('/admin/complaints');
  });

  it('does not call the read endpoint again for an already-read notification, but still navigates if applicable', async () => {
    const readComplaintNotification = { ...sampleNotifications[0], is_read: true };
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 0, page: 1, limit: 1, totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: [readComplaintNotification], meta: { totalItems: 0, page: 1, limit: 10, totalPages: 1 } } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText('New Complaint Submitted')).toBeInTheDocument());
    fireEvent.click(screen.getByText('New Complaint Submitted'));

    expect(mockedApi.patch).not.toHaveBeenCalled();
    expect(navigateSpy).toHaveBeenCalledWith('/admin/complaints');
  });

  it('marks all notifications as read and clears the badge', async () => {
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 2, page: 1, limit: 1, totalPages: 2 } } })
      .mockResolvedValueOnce({ data: { data: sampleNotifications, meta: { totalItems: 2, page: 1, limit: 10, totalPages: 1 } } });
    mockedApi.patch.mockResolvedValue({ data: { success: true } });

    renderBell();
    await waitFor(() => expect(screen.getByText('2')).toBeInTheDocument());

    fireEvent.click(screen.getByLabelText('Notifications'));
    await waitFor(() => expect(screen.getByText('New Complaint Submitted')).toBeInTheDocument());

    fireEvent.click(screen.getByText('Mark all read'));

    expect(mockedApi.patch).toHaveBeenCalledWith('/notifications/read-all');
    await waitFor(() => expect(screen.queryByText('2')).not.toBeInTheDocument());
  });

  it('routes public users to the reports page for complaint notifications', async () => {
    mockedUseAuth.mockReturnValue({ user: { userId: 'u-2', fullName: 'Fatuma', email: 'public1@gwrt.go.ke', role: 'public_user' } });
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 1, page: 1, limit: 1, totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: sampleNotifications, meta: { totalItems: 1, page: 1, limit: 10, totalPages: 1 } } });
    mockedApi.patch.mockResolvedValue({ data: { success: true } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText('New Complaint Submitted')).toBeInTheDocument());
    fireEvent.click(screen.getByText('New Complaint Submitted'));

    expect(navigateSpy).toHaveBeenCalledWith('/portal/reports');
  });

  it('does not navigate for notifications with no related entity', async () => {
    mockedApi.get
      .mockResolvedValueOnce({ data: { data: [], meta: { totalItems: 0, page: 1, limit: 1, totalPages: 1 } } })
      .mockResolvedValueOnce({ data: { data: sampleNotifications, meta: { totalItems: 0, page: 1, limit: 10, totalPages: 1 } } });

    renderBell();
    fireEvent.click(screen.getByLabelText('Notifications'));

    await waitFor(() => expect(screen.getByText('Account Approved')).toBeInTheDocument());
    fireEvent.click(screen.getByText('Account Approved'));

    expect(navigateSpy).not.toHaveBeenCalled();
  });

  it('closes the dropdown when clicking outside of it', async () => {
    mockedApi.get.mockResolvedValue({ data: { data: [], meta: { totalItems: 0, page: 1, limit: 10, totalPages: 1 } } });

    render(
      <MemoryRouter>
        <div>
          <NotificationBell />
          <div data-testid="outside">Outside</div>
        </div>
      </MemoryRouter>
    );

    fireEvent.click(screen.getByLabelText('Notifications'));
    await waitFor(() => expect(screen.getByText("You're all caught up.")).toBeInTheDocument());

    fireEvent.mouseDown(screen.getByTestId('outside'));
    await waitFor(() => expect(screen.queryByText("You're all caught up.")).not.toBeInTheDocument());
  });
});
