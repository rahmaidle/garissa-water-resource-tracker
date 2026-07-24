import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import StatusBadge from '@/components/waterpoints/StatusBadge';

describe('StatusBadge', () => {
  it.each([
    ['Functional', 'badge-green'],
    ['Dry', 'badge-amber'],
    ['Damaged', 'badge-red'],
    ['Under Maintenance', 'badge-gray'],
    ['Pending', 'badge-amber'],
    ['In Progress', 'badge-green'],
    ['Resolved', 'badge-green'],
    ['Rejected', 'badge-red'],
  ])('renders "%s" with the %s tone', (status, expectedClass) => {
    render(<StatusBadge status={status} />);
    const badge = screen.getByText(status);
    expect(badge).toHaveClass(expectedClass);
  });

  it('falls back to badge-gray for an unrecognized status', () => {
    render(<StatusBadge status="SomethingUnexpected" />);
    expect(screen.getByText('SomethingUnexpected')).toHaveClass('badge-gray');
  });
});
