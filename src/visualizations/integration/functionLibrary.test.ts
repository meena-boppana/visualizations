import { describe, expect, it } from 'vitest';
import { buildEvaluator, functionPresets } from './functionLibrary';

describe('buildEvaluator', () => {
  it('evaluates valid expressions', () => {
    const parsed = buildEvaluator('sin(x) + x^2');
    expect(parsed.error).toBeNull();
    expect(parsed.evaluator?.(2)).toBeCloseTo(Math.sin(2) + 4, 8);
  });

  it('returns a user-facing error for invalid expressions', () => {
    const parsed = buildEvaluator('sin(');
    expect(parsed.evaluator).toBeNull();
    expect(parsed.error).toMatch(/Invalid expression/i);
  });
});

describe('function preset analyzers', () => {
  it('classifies x^2 monotonicity and concavity by interval', () => {
    const preset = functionPresets.find((item) => item.id === 'x2');
    expect(preset?.analyze?.(0, 3)).toEqual({ monotonicity: 'increasing', concavity: 'concave_up' });
    expect(preset?.analyze?.(-3, 0)).toEqual({ monotonicity: 'decreasing', concavity: 'concave_up' });
    expect(preset?.analyze?.(-1, 1)).toEqual({ monotonicity: 'mixed', concavity: 'concave_up' });
  });

  it('classifies exp(x) as increasing and concave up', () => {
    const preset = functionPresets.find((item) => item.id === 'expx');
    expect(preset?.analyze?.(-5, 2)).toEqual({ monotonicity: 'increasing', concavity: 'concave_up' });
  });

  it('can detect mixed behavior for sin(x) across turning intervals', () => {
    const preset = functionPresets.find((item) => item.id === 'sinx');
    const result = preset?.analyze?.(0, Math.PI);
    expect(result?.monotonicity).toBe('mixed');
  });
});
