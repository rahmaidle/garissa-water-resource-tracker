import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ConfirmProvider, useConfirm } from '@/context/ConfirmContext';

function TestHarness({ onResult, danger = false }: { onResult: (v: boolean) => void; danger?: boolean }) {
  const confirm = useConfirm();
  return (
    <button
      onClick={async () => {
        const result = await confirm({
          title: 'Delete this record?',
          message: 'This cannot be undone.',
          confirmLabel: 'Delete',
          danger,
        });
        onResult(result);
      }}
    >
      trigger
    </button>
  );
}

describe('ConfirmContext', () => {
  it('throws when useConfirm is called outside a provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function Broken() {
      useConfirm();
      return null;
    }
    expect(() => render(<Broken />)).toThrow('useConfirm must be used within ConfirmProvider');
    spy.mockRestore();
  });

  it('renders the dialog with the given title and message when triggered', async () => {
    render(<ConfirmProvider><TestHarness onResult={() => {}} /></ConfirmProvider>);
    fireEvent.click(screen.getByText('trigger'));

    expect(await screen.findByText('Delete this record?')).toBeInTheDocument();
    expect(screen.getByText('This cannot be undone.')).toBeInTheDocument();
  });

  it('resolves true and closes the dialog when the confirm button is clicked', async () => {
    const onResult = vi.fn();
    render(<ConfirmProvider><TestHarness onResult={onResult} /></ConfirmProvider>);
    fireEvent.click(screen.getByText('trigger'));

    fireEvent.click(await screen.findByText('Delete'));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(true));
    expect(screen.queryByText('Delete this record?')).not.toBeInTheDocument();
  });

  it('resolves false and closes the dialog when cancel is clicked', async () => {
    const onResult = vi.fn();
    render(<ConfirmProvider><TestHarness onResult={onResult} /></ConfirmProvider>);
    fireEvent.click(screen.getByText('trigger'));

    fireEvent.click(await screen.findByText('Cancel'));

    await waitFor(() => expect(onResult).toHaveBeenCalledWith(false));
    expect(screen.queryByText('Delete this record?')).not.toBeInTheDocument();
  });

  it('only allows one pending confirmation at a time', async () => {
    render(<ConfirmProvider><TestHarness onResult={() => {}} /></ConfirmProvider>);
    fireEvent.click(screen.getByText('trigger'));
    await screen.findByText('Delete this record?');

    // Clicking trigger again before resolving shouldn't stack a second dialog.
    fireEvent.click(screen.getByText('trigger'));
    expect(screen.getAllByText('Delete this record?')).toHaveLength(1);
  });
});
