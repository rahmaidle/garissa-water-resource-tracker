import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { ToastProvider, useToast } from '@/context/ToastContext';

function TestHarness() {
  const toast = useToast();
  return (
    <div>
      <button onClick={() => toast.success('Saved', 'Your changes were saved.')}>fire-success</button>
      <button onClick={() => toast.error('Failed', 'Something went wrong.')}>fire-error</button>
      <button onClick={() => toast.info('Heads up')}>fire-info</button>
    </div>
  );
}

describe('ToastContext', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('throws when useToast is called outside a provider', () => {
    // Suppress the expected React error boundary console noise for this one assertion.
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Broken() {
      useToast();
      return null;
    }
    expect(() => render(<Broken />)).toThrow('useToast must be used within ToastProvider');
    spy.mockRestore();
  });

  it('renders a toast with title and message when fired', async () => {
    render(<ToastProvider><TestHarness /></ToastProvider>);
    fireEvent.click(screen.getByText('fire-success'));

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Your changes were saved.')).toBeInTheDocument();
  });

  it('supports a toast with no message', async () => {
    render(<ToastProvider><TestHarness /></ToastProvider>);
    fireEvent.click(screen.getByText('fire-info'));
    expect(screen.getByText('Heads up')).toBeInTheDocument();
  });

  it('stacks multiple toasts', async () => {
    render(<ToastProvider><TestHarness /></ToastProvider>);
    fireEvent.click(screen.getByText('fire-success'));
    fireEvent.click(screen.getByText('fire-error'));

    expect(screen.getByText('Saved')).toBeInTheDocument();
    expect(screen.getByText('Failed')).toBeInTheDocument();
  });

  it('dismisses a toast when its close button is clicked', async () => {
    render(<ToastProvider><TestHarness /></ToastProvider>);
    fireEvent.click(screen.getByText('fire-success'));
    expect(screen.getByText('Saved')).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Dismiss notification'));
    expect(screen.queryByText('Saved')).not.toBeInTheDocument();
  });

  it('auto-dismisses a toast after the timeout', async () => {
    render(<ToastProvider><TestHarness /></ToastProvider>);
    fireEvent.click(screen.getByText('fire-success'));
    expect(screen.getByText('Saved')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(5000);
    });

    await waitFor(() => expect(screen.queryByText('Saved')).not.toBeInTheDocument());
  });
});
