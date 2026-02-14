import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { HomePage } from './HomePage';

describe('HomePage', () => {
  it('renders all visualization cards with links', () => {
    render(<HomePage />);

    expect(screen.getByRole('heading', { name: /math visualizations/i })).toBeInTheDocument();

    const openLink = screen.getByRole('link', { name: /open visualization/i });
    expect(openLink).toHaveAttribute('href', expect.stringContaining('/viz/integration-approximation/'));
  });
});
