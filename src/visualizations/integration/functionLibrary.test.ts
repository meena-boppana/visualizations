import { describe, expect, it } from 'vitest';
import { buildEvaluator } from './functionLibrary';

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
