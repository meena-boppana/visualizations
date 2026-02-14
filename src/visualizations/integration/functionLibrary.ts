import { compile } from 'mathjs';
import type { Concavity, Monotonicity } from '../types';

interface FunctionBehavior {
  monotonicity: Monotonicity;
  concavity: Concavity;
}

export interface FunctionPreset {
  id: string;
  label: string;
  expr: string;
  analyze?: (a: number, b: number) => FunctionBehavior;
}

const SAMPLE_COUNT = 240;
const SIGN_EPS = 1e-8;

type SignStability = 'positive' | 'negative' | 'mixed' | 'flat';

function classifySignStability(fn: (x: number) => number, a: number, b: number): SignStability {
  if (!Number.isFinite(a) || !Number.isFinite(b) || a > b) {
    return 'mixed';
  }

  if (a === b) {
    const value = fn(a);
    if (!Number.isFinite(value)) {
      return 'mixed';
    }
    if (value > SIGN_EPS) {
      return 'positive';
    }
    if (value < -SIGN_EPS) {
      return 'negative';
    }
    return 'flat';
  }

  let sawPositive = false;
  let sawNegative = false;

  for (let i = 0; i <= SAMPLE_COUNT; i += 1) {
    const x = a + ((b - a) * i) / SAMPLE_COUNT;
    const value = fn(x);

    if (!Number.isFinite(value)) {
      return 'mixed';
    }

    if (value > SIGN_EPS) {
      sawPositive = true;
    } else if (value < -SIGN_EPS) {
      sawNegative = true;
    }

    if (sawPositive && sawNegative) {
      return 'mixed';
    }
  }

  if (sawPositive) {
    return 'positive';
  }
  if (sawNegative) {
    return 'negative';
  }
  return 'flat';
}

function mapDerivativeSignToMonotonicity(sign: SignStability): Monotonicity {
  if (sign === 'positive') {
    return 'increasing';
  }
  if (sign === 'negative') {
    return 'decreasing';
  }
  if (sign === 'mixed') {
    return 'mixed';
  }
  return 'mixed';
}

function mapSecondDerivativeSignToConcavity(sign: SignStability): Concavity {
  if (sign === 'positive') {
    return 'concave_up';
  }
  if (sign === 'negative') {
    return 'concave_down';
  }
  if (sign === 'mixed') {
    return 'mixed';
  }
  return 'mixed';
}

function analyzeWithDerivatives(
  firstDerivative: (x: number) => number,
  secondDerivative: (x: number) => number,
  a: number,
  b: number
): FunctionBehavior {
  const monotonicity = mapDerivativeSignToMonotonicity(classifySignStability(firstDerivative, a, b));
  const concavity = mapSecondDerivativeSignToConcavity(classifySignStability(secondDerivative, a, b));
  return { monotonicity, concavity };
}

export const functionPresets: FunctionPreset[] = [
  {
    id: 'x2',
    label: 'f(x) = x^2',
    expr: 'x^2',
    analyze: (a, b) => ({
      monotonicity: b <= 0 ? 'decreasing' : a >= 0 ? 'increasing' : 'mixed',
      concavity: 'concave_up'
    })
  },
  {
    id: 'sinx',
    label: 'f(x) = sin(x)',
    expr: 'sin(x)',
    analyze: (a, b) => analyzeWithDerivatives((x) => Math.cos(x), (x) => -Math.sin(x), a, b)
  },
  {
    id: 'expx',
    label: 'f(x) = e^x',
    expr: 'exp(x)',
    analyze: () => ({
      monotonicity: 'increasing',
      concavity: 'concave_up'
    })
  },
  {
    id: 'x3minusx',
    label: 'f(x) = x^3 - x',
    expr: 'x^3 - x',
    analyze: (a, b) => analyzeWithDerivatives((x) => 3 * x * x - 1, (x) => 6 * x, a, b)
  }
];

export type EvalFunction = (x: number) => number;

export interface ParsedExpression {
  evaluator: EvalFunction | null;
  error: string | null;
}

export function buildEvaluator(expr: string): ParsedExpression {
  const trimmed = expr.trim();
  if (!trimmed) {
    return { evaluator: null, error: 'Enter a function expression.' };
  }

  try {
    const compiled = compile(trimmed);
    const evaluator: EvalFunction = (x: number) => {
      const raw = compiled.evaluate({ x });
      if (typeof raw !== 'number' || !Number.isFinite(raw)) {
        throw new Error('Expression must evaluate to a finite real number.');
      }
      return raw;
    };
    return { evaluator, error: null };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid expression.';
    return { evaluator: null, error: `Invalid expression: ${message}` };
  }
}
