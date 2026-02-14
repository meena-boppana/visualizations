import { useMemo, useState } from 'react';
import type { IntegrationInputs, IntegrationMethod } from '../types';
import { buildEvaluator, functionPresets } from './functionLibrary';
import {
  buildApproximationShapes,
  computeIntegration,
  sanitizeSubintervals
} from './integrationMath';

type Mode = 'preset' | 'custom';

const METHODS: Array<{ label: string; value: IntegrationMethod }> = [
  { label: 'Left', value: 'left' },
  { label: 'Midpoint', value: 'midpoint' },
  { label: 'Right', value: 'right' },
  { label: 'Trapezoid', value: 'trapezoid' }
];

function formatNumber(value: number): string {
  return value.toLocaleString(undefined, {
    maximumFractionDigits: 8
  });
}

function getNiceRange(values: number[]): { min: number; max: number } {
  const finite = values.filter(Number.isFinite);
  if (finite.length === 0) {
    return { min: -1, max: 1 };
  }

  const min = Math.min(...finite);
  const max = Math.max(...finite);
  if (min === max) {
    return { min: min - 1, max: max + 1 };
  }

  const pad = (max - min) * 0.12;
  return { min: min - pad, max: max + pad };
}

export function IntegrationVisualization() {
  const defaultPreset = functionPresets[0];
  if (!defaultPreset) {
    throw new Error('At least one function preset is required.');
  }

  const [mode, setMode] = useState<Mode>('preset');
  const [presetId, setPresetId] = useState(defaultPreset.id);
  const [customExpr, setCustomExpr] = useState('x^2');
  const [a, setA] = useState(0);
  const [b, setB] = useState(3);
  const [n, setN] = useState(6);
  const [method, setMethod] = useState<IntegrationMethod>('left');

  const activeExpr = useMemo(() => {
    if (mode === 'custom') {
      return customExpr;
    }
    return functionPresets.find((preset) => preset.id === presetId)?.expr ?? defaultPreset.expr;
  }, [customExpr, mode, presetId]);

  const parsed = useMemo(() => buildEvaluator(activeExpr), [activeExpr]);

  const integrationInputs: IntegrationInputs = {
    expr: activeExpr,
    a,
    b,
    n,
    method
  };

  const output = useMemo(() => {
    if (!parsed.evaluator) {
      return null;
    }

    try {
      return computeIntegration(integrationInputs, parsed.evaluator);
    } catch (error) {
      return {
        error: error instanceof Error ? error.message : 'Failed to compute integral.'
      };
    }
  }, [integrationInputs, parsed.evaluator]);

  const outputError = output && 'error' in output ? output.error : null;

  const graphData = useMemo(() => {
    if (!parsed.evaluator) {
      return null;
    }

    try {
      const points = 300;
      const curves: Array<{ x: number; y: number }> = [];
      const allY: number[] = [];
      for (let i = 0; i <= points; i += 1) {
        const x = a + ((b - a) * i) / points;
        const y = parsed.evaluator(x);
        curves.push({ x, y });
        allY.push(y);
      }

      const shapes = buildApproximationShapes(parsed.evaluator, a, b, n, method);
      for (const shape of shapes) {
        allY.push(shape.y0, shape.y1, shape.sampleY, 0);
      }

      return { curves, shapes, yRange: getNiceRange(allY) };
    } catch {
      return null;
    }
  }, [a, b, method, n, parsed.evaluator]);

  const width = 780;
  const height = 380;
  const padding = 40;

  const toScreen = (x: number, y: number, yMin: number, yMax: number): [number, number] => {
    const xMin = Math.min(a, b);
    const xMax = Math.max(a, b);
    const xScale = (width - padding * 2) / Math.max(1e-9, xMax - xMin);
    const yScale = (height - padding * 2) / Math.max(1e-9, yMax - yMin);

    const sx = padding + (x - xMin) * xScale;
    const sy = height - padding - (y - yMin) * yScale;
    return [sx, sy];
  };

  return (
    <section className="panel">
      <h2>Approximate Integration</h2>
      <p className="muted">
        Compare approximation methods with a high-precision numerical reference integral.
      </p>

      <div className="controls-grid">
        <label>
          Function source
          <select
            value={mode}
            onChange={(event) => setMode(event.target.value === 'custom' ? 'custom' : 'preset')}
          >
            <option value="preset">Preset</option>
            <option value="custom">Custom</option>
          </select>
        </label>

        {mode === 'preset' ? (
          <label>
            Preset
            <select value={presetId} onChange={(event) => setPresetId(event.target.value)}>
              {functionPresets.map((preset) => (
                <option key={preset.id} value={preset.id}>
                  {preset.label}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            f(x)
            <input
              value={customExpr}
              onChange={(event) => setCustomExpr(event.target.value)}
              placeholder="Example: sin(x) + x^2"
            />
          </label>
        )}

        <label>
          Method
          <select
            value={method}
            onChange={(event) => setMethod(event.target.value as IntegrationMethod)}
          >
            {METHODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <label>
          Lower bound (a)
          <input
            type="number"
            value={a}
            step="0.25"
            onChange={(event) => setA(Number(event.target.value))}
          />
        </label>

        <label>
          Upper bound (b)
          <input
            type="number"
            value={b}
            step="0.25"
            onChange={(event) => setB(Number(event.target.value))}
          />
        </label>

        <label>
          Subintervals (n)
          <input
            type="number"
            min={1}
            max={500}
            value={n}
            onChange={(event) => setN(sanitizeSubintervals(Number(event.target.value)))}
          />
        </label>

        <label className="full-width">
          Subinterval slider
          <input
            type="range"
            min={1}
            max={120}
            value={Math.min(n, 120)}
            onChange={(event) => setN(Number(event.target.value))}
          />
        </label>
      </div>

      {parsed.error ? <p className="error">{parsed.error}</p> : null}

      {outputError ? <p className="error">{outputError}</p> : null}

      {output && !('error' in output) ? (
        <div className="stats">
          <p>
            <strong>Estimated area:</strong> {formatNumber(output.estimate)}
          </p>
          <p>
            <strong>Reference area:</strong> {formatNumber(output.reference)}
          </p>
          <p>
            <strong>Absolute error:</strong> {formatNumber(output.absError)}
          </p>
          <p>
            <strong>Relative error:</strong>{' '}
            {output.relError === null ? 'undefined (reference is 0)' : formatNumber(output.relError)}
          </p>
        </div>
      ) : null}

      <div className="graph-wrap">
        {graphData ? (
          <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="integration-graph">
            <rect x={0} y={0} width={width} height={height} fill="#fbfcff" stroke="#d9dbe1" />

            {(() => {
              const xMin = Math.min(a, b);
              const xMax = Math.max(a, b);
              const [x1, yAxisAtZeroY] = toScreen(xMin, 0, graphData.yRange.min, graphData.yRange.max);
              const [x2] = toScreen(xMax, 0, graphData.yRange.min, graphData.yRange.max);
              const [zeroX] = toScreen(0, graphData.yRange.min, graphData.yRange.min, graphData.yRange.max);

              return (
                <>
                  <line x1={x1} y1={yAxisAtZeroY} x2={x2} y2={yAxisAtZeroY} stroke="#7b7f88" />
                  <line
                    x1={zeroX}
                    y1={padding}
                    x2={zeroX}
                    y2={height - padding}
                    stroke="#7b7f88"
                  />
                </>
              );
            })()}

            {graphData.shapes.map((shape, index) => {
              const [sx0, baseY0] = toScreen(shape.x0, 0, graphData.yRange.min, graphData.yRange.max);
              const [sx1, baseY1] = toScreen(shape.x1, 0, graphData.yRange.min, graphData.yRange.max);

              if (method === 'trapezoid') {
                const [, top0] = toScreen(shape.x0, shape.y0, graphData.yRange.min, graphData.yRange.max);
                const [, top1] = toScreen(shape.x1, shape.y1, graphData.yRange.min, graphData.yRange.max);
                const polygon = `${sx0},${baseY0} ${sx0},${top0} ${sx1},${top1} ${sx1},${baseY1}`;
                return (
                  <polygon
                    key={index}
                    points={polygon}
                    fill="rgba(48, 112, 232, 0.16)"
                    stroke="rgba(48, 112, 232, 0.5)"
                  />
                );
              }

              const [, top] = toScreen(shape.x0, shape.sampleY, graphData.yRange.min, graphData.yRange.max);
              const rectX = Math.min(sx0, sx1);
              const rectW = Math.max(1, Math.abs(sx1 - sx0));
              const rectY = Math.min(top, baseY0);
              const rectH = Math.max(1, Math.abs(top - baseY0));

              return (
                <rect
                  key={index}
                  x={rectX}
                  y={rectY}
                  width={rectW}
                  height={rectH}
                  fill="rgba(48, 112, 232, 0.16)"
                  stroke="rgba(48, 112, 232, 0.5)"
                />
              );
            })}

            <polyline
              fill="none"
              stroke="#20316a"
              strokeWidth={2.2}
              points={graphData.curves
                .map((point) => {
                  const [sx, sy] = toScreen(point.x, point.y, graphData.yRange.min, graphData.yRange.max);
                  return `${sx},${sy}`;
                })
                .join(' ')}
            />
          </svg>
        ) : (
          <p className="muted">Unable to render graph for the current expression and bounds.</p>
        )}
      </div>
    </section>
  );
}
