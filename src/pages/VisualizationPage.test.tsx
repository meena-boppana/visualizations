import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { VisualizationPage } from './VisualizationPage';

describe('VisualizationPage', () => {
  it('renders a registered visualization', () => {
    render(<VisualizationPage slug="integration-approximation" />);

    expect(screen.getByRole('heading', { name: /approximate integration/i })).toBeInTheDocument();
  });

  it('renders not-found state for unknown slugs', () => {
    render(<VisualizationPage slug="unknown-slug" />);

    expect(screen.getByRole('heading', { name: /visualization not found/i })).toBeInTheDocument();
  });
});
