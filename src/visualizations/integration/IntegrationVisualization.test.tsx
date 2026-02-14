import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { IntegrationVisualization } from './IntegrationVisualization';

afterEach(() => {
  cleanup();
});

function getEstimatedValueText(): string {
  const estimated = screen.getByText(/Estimated area:/i);
  return estimated.closest('p')?.textContent ?? '';
}

describe('IntegrationVisualization', () => {
  it('renders graph and updates estimate when method changes', async () => {
    const user = userEvent.setup();
    render(<IntegrationVisualization />);

    expect(screen.getByRole('img', { name: /integration-graph/i })).toBeInTheDocument();

    const before = getEstimatedValueText();
    await user.selectOptions(screen.getByLabelText(/^Method$/i), 'trapezoid');
    const after = getEstimatedValueText();

    expect(after).not.toEqual(before);
  });

  it('shows theorem expectation for supported preset behavior', async () => {
    const user = userEvent.setup();
    render(<IntegrationVisualization />);

    await user.selectOptions(screen.getByLabelText(/^Method$/i), 'trapezoid');

    expect(screen.getByRole('region', { name: /method-insight-panel/i })).toBeInTheDocument();
    expect(screen.getByText(/Expected by theorem:/i)).toBeInTheDocument();
    expect(screen.getByText(/Concavity:/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/graph-legend/i)).toBeInTheDocument();
  });

  it('shows midpoint visual-proof guidance and legend cues', async () => {
    const user = userEvent.setup();
    render(<IntegrationVisualization />);

    await user.selectOptions(screen.getByLabelText(/^Method$/i), 'midpoint');

    expect(screen.getByText(/Visual proof \(midpoint\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Midpoint gap: missing area/i)).toBeInTheDocument();
    expect(screen.getByText(/Midpoint gap: excess area/i)).toBeInTheDocument();
  });

  it('hides directional theorem claim for custom functions', async () => {
    const user = userEvent.setup();
    render(<IntegrationVisualization />);

    await user.selectOptions(screen.getByLabelText(/function source/i), 'custom');

    expect(screen.queryByText(/Expected by theorem:/i)).not.toBeInTheDocument();
    expect(screen.getByText(/preset functions only/i)).toBeInTheDocument();
  });

  it('shows an error for invalid custom expressions', async () => {
    const user = userEvent.setup();
    render(<IntegrationVisualization />);

    await user.selectOptions(screen.getByLabelText(/function source/i), 'custom');
    const input = screen.getByLabelText('f(x)');
    await user.clear(input);
    await user.type(input, 'sin(');

    expect(screen.getByText(/invalid expression/i)).toBeInTheDocument();
  });
});
