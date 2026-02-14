import type {
  Concavity,
  EstimateDirection,
  IntegrationInputs,
  IntegrationMethod,
  IntegrationResult,
  MethodTheoryInsight,
  Monotonicity
} from '../types';
import type { EvalFunction } from './functionLibrary';

const MIN_N = 1;
const MAX_N = 500;
const DIRECTION_EPS = 1e-9;

function clampSubintervals(n: number): number {
  if (!Number.isFinite(n)) {
    return MIN_N;
  }
  return Math.max(MIN_N, Math.min(MAX_N, Math.floor(n)));
}

function integrateByMethod(
  f: EvalFunction,
  a: number,
  b: number,
  n: number,
  method: IntegrationMethod
): number {
  const h = (b - a) / n;
  let sum = 0;

  for (let i = 0; i < n; i += 1) {
    const x0 = a + i * h;
    const x1 = x0 + h;

    if (method === 'left') {
      sum += f(x0);
    } else if (method === 'right') {
      sum += f(x1);
    } else if (method === 'midpoint') {
      sum += f((x0 + x1) / 2);
    } else {
      sum += (f(x0) + f(x1)) / 2;
    }
  }

  return sum * h;
}

function compositeSimpson(f: EvalFunction, a: number, b: number, n: number): number {
  const h = (b - a) / n;
  let odd = 0;
  let even = 0;

  for (let i = 1; i < n; i += 1) {
    const x = a + i * h;
    const fx = f(x);
    if (i % 2 === 0) {
      even += fx;
    } else {
      odd += fx;
    }
  }

  return (h / 3) * (f(a) + f(b) + 4 * odd + 2 * even);
}

export function referenceIntegral(
  f: EvalFunction,
  a: number,
  b: number,
  tolerance = 1e-8
): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new Error('Bounds must be finite numbers.');
  }
  if (a === b) {
    return 0;
  }

  if (b < a) {
    return -referenceIntegral(f, b, a, tolerance);
  }

  let n = 32;
  let prev = compositeSimpson(f, a, b, n);

  for (let k = 0; k < 10; k += 1) {
    n *= 2;
    const next = compositeSimpson(f, a, b, n);
    const scale = Math.max(1, Math.abs(next));
    if (Math.abs(next - prev) <= tolerance * scale) {
      return next;
    }
    prev = next;
  }

  return prev;
}

export function classifyEstimateDirection(
  estimate: number,
  reference: number,
  epsilon = DIRECTION_EPS
): EstimateDirection {
  const delta = estimate - reference;
  if (Math.abs(delta) <= epsilon) {
    return 'exact';
  }
  return delta > 0 ? 'over' : 'under';
}

export function expectedDirectionForMethod(
  method: IntegrationMethod,
  monotonicity: Monotonicity,
  concavity: Concavity
): EstimateDirection | null {
  if (method === 'left') {
    if (monotonicity === 'increasing') {
      return 'under';
    }
    if (monotonicity === 'decreasing') {
      return 'over';
    }
    return null;
  }

  if (method === 'right') {
    if (monotonicity === 'increasing') {
      return 'over';
    }
    if (monotonicity === 'decreasing') {
      return 'under';
    }
    return null;
  }

  if (method === 'midpoint') {
    if (concavity === 'concave_up') {
      return 'under';
    }
    if (concavity === 'concave_down') {
      return 'over';
    }
    return null;
  }

  if (concavity === 'concave_up') {
    return 'over';
  }
  if (concavity === 'concave_down') {
    return 'under';
  }
  return null;
}

interface BuildInsightInput {
  method: IntegrationMethod;
  monotonicity: Monotonicity;
  concavity: Concavity;
  observedDirection: EstimateDirection;
  a: number;
  b: number;
}

function behaviorDescription(method: IntegrationMethod, monotonicity: Monotonicity, concavity: Concavity): string {
  if (method === 'left' || method === 'right') {
    if (monotonicity === 'mixed' || monotonicity === 'unknown') {
      return 'function monotonicity is not consistent over this interval';
    }
    return `function is ${monotonicity}`;
  }

  if (concavity === 'mixed' || concavity === 'unknown') {
    return 'function concavity is not consistent over this interval';
  }
  return `function is ${concavity.replace('_', ' ')}`;
}

export function buildMethodTheoryInsight(input: BuildInsightInput): MethodTheoryInsight {
  const { method, monotonicity, concavity, observedDirection, a, b } = input;

  if (!(a < b)) {
    return {
      expectedDirection: null,
      theoryStatus: 'not_applicable',
      reason: 'Directional theorem messaging is shown for intervals where a < b.',
      matchesObserved: null
    };
  }

  const expectedDirection = expectedDirectionForMethod(method, monotonicity, concavity);
  if (!expectedDirection) {
    return {
      expectedDirection: null,
      theoryStatus: 'unsupported',
      reason: `No directional theorem claim shown because ${behaviorDescription(method, monotonicity, concavity)}.`,
      matchesObserved: null
    };
  }

  if (observedDirection === 'exact') {
    return {
      expectedDirection,
      theoryStatus: 'supported',
      reason: 'Observed estimate is exact (within tolerance), so there is no over/under direction to compare.',
      matchesObserved: null
    };
  }

  return {
    expectedDirection,
    theoryStatus: 'supported',
    reason: 'Method assumptions are satisfied on this interval.',
    matchesObserved: observedDirection === expectedDirection
  };
}

export function computeIntegration(
  inputs: IntegrationInputs,
  evaluator: EvalFunction
): IntegrationResult {
  const n = clampSubintervals(inputs.n);
  const estimate = integrateByMethod(evaluator, inputs.a, inputs.b, n, inputs.method);
  const reference = referenceIntegral(evaluator, inputs.a, inputs.b);
  const signedError = estimate - reference;
  const absError = Math.abs(signedError);
  const relError = reference === 0 ? null : absError / Math.abs(reference);

  return {
    estimate,
    reference,
    signedError,
    absError,
    relError,
    direction: classifyEstimateDirection(estimate, reference)
  };
}

export interface ApproximationShape {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  sampleY: number;
}

export function buildApproximationShapes(
  f: EvalFunction,
  a: number,
  b: number,
  nInput: number,
  method: IntegrationMethod
): ApproximationShape[] {
  const n = clampSubintervals(nInput);
  const h = (b - a) / n;
  const shapes: ApproximationShape[] = [];

  for (let i = 0; i < n; i += 1) {
    const x0 = a + i * h;
    const x1 = x0 + h;
    const y0 = f(x0);
    const y1 = f(x1);

    let sampleY = y0;
    if (method === 'right') {
      sampleY = y1;
    } else if (method === 'midpoint') {
      sampleY = f((x0 + x1) / 2);
    } else if (method === 'trapezoid') {
      sampleY = (y0 + y1) / 2;
    }

    shapes.push({ x0, x1, y0, y1, sampleY });
  }

  return shapes;
}

export function sanitizeSubintervals(n: number): number {
  return clampSubintervals(n);
}
