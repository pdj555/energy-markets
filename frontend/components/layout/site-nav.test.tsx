import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { STALE_AFTER_MS, SiteNav } from '@/components/layout/site-nav';
import { formatClock } from '@/lib/format';

describe('SiteNav', () => {
  it('shows when ERCOT last updated', () => {
    const updatedAt = Date.now() - 10 * 60_000;
    render(<SiteNav updatedAt={updatedAt} />);
    expect(screen.getByText(`Updated ${formatClock(updatedAt)} CT`)).toBeInTheDocument();
  });

  it('flags data that stopped refreshing', () => {
    const updatedAt = Date.now() - STALE_AFTER_MS - 60_000;
    render(<SiteNav updatedAt={updatedAt} />);
    expect(screen.getByText(`Stale since ${formatClock(updatedAt)} CT`)).toBeInTheDocument();
  });
});
