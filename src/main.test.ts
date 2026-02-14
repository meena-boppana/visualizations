import { describe, expect, it } from 'vitest';
import { detectVisualizationSlug } from './routing';

describe('detectVisualizationSlug', () => {
  it('detects slug in root deployments', () => {
    expect(detectVisualizationSlug('/viz/integration-approximation/', '/')).toBe(
      'integration-approximation'
    );
  });

  it('detects slug in project base deployments', () => {
    expect(
      detectVisualizationSlug('/visualizations/viz/integration-approximation/', '/visualizations/')
    ).toBe('integration-approximation');
  });

  it('returns null for home path', () => {
    expect(detectVisualizationSlug('/', '/')).toBeNull();
  });
});
