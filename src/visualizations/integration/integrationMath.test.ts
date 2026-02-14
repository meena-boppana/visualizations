import { describe, expect, it } from 'vitest';
import type { IntegrationInputs } from '../types';
import { computeIntegration, referenceIntegral } from './integrationMath';

const linear = (x: number) => x;
const quadratic = (x: number) => x * x;

describe('computeIntegration', () => {
  it('computes left, right, midpoint, and trapezoid for f(x)=x on [0, 1] with n=4', () => {
    const base: Omit<IntegrationInputs, 'method'> = {
      expr: 'x',
      a: 0,
      b: 1,
      n: 4
    };

    expect(computeIntegration({ ...base, method: 'left' }, linear).estimate).toBeCloseTo(0.375, 8);
    expect(computeIntegration({ ...base, method: 'right' }, linear).estimate).toBeCloseTo(0.625, 8);
    expect(computeIntegration({ ...base, method: 'midpoint' }, linear).estimate).toBeCloseTo(0.5, 8);
    expect(computeIntegration({ ...base, method: 'trapezoid' }, linear).estimate).toBeCloseTo(0.5, 8);
  });

  it('reduces error as n increases for smooth function using midpoint rule', () => {
    const coarse = computeIntegration(
      {
        expr: 'x^2',
        a: 0,
        b: 1,
        n: 4,
        method: 'midpoint'
      },
      quadratic
    );

    const fine = computeIntegration(
      {
        expr: 'x^2',
        a: 0,
        b: 1,
        n: 40,
        method: 'midpoint'
      },
      quadratic
    );

    expect(fine.absError).toBeLessThan(coarse.absError);
  });

  it('handles reversed bounds', () => {
    const result = computeIntegration(
      {
        expr: 'x^2',
        a: 2,
        b: 0,
        n: 20,
        method: 'trapezoid'
      },
      quadratic
    );

    expect(result.reference).toBeCloseTo(-(8 / 3), 6);
  });

  it('clamps invalid subinterval inputs', () => {
    const result = computeIntegration(
      {
        expr: 'x',
        a: 0,
        b: 1,
        n: Number.NaN,
        method: 'left'
      },
      linear
    );

    expect(Number.isFinite(result.estimate)).toBe(true);
  });
});

describe('referenceIntegral', () => {
  it('matches known integral for x^2 on [0,3]', () => {
    const exact = 9;
    const numeric = referenceIntegral(quadratic, 0, 3, 1e-10);
    expect(numeric).toBeCloseTo(exact, 8);
  });

  it('throws on non-finite bounds', () => {
    expect(() => referenceIntegral(linear, Number.NEGATIVE_INFINITY, 1)).toThrow();
  });
});
