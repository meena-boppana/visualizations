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
    await user.selectOptions(screen.getByLabelText(/method/i), 'trapezoid');
    const after = getEstimatedValueText();

    expect(after).not.toEqual(before);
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
