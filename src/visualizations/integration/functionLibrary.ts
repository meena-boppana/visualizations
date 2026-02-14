import { compile } from 'mathjs';

export interface FunctionPreset {
  id: string;
  label: string;
  expr: string;
}

export const functionPresets: FunctionPreset[] = [
  { id: 'x2', label: 'f(x) = x^2', expr: 'x^2' },
  { id: 'sinx', label: 'f(x) = sin(x)', expr: 'sin(x)' },
  { id: 'expx', label: 'f(x) = e^x', expr: 'exp(x)' },
  { id: 'x3minusx', label: 'f(x) = x^3 - x', expr: 'x^3 - x' }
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
