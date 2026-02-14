import { useMemo, useState } from 'react';
import type {
  Concavity,
  EstimateDirection,
  IntegrationInputs,
  IntegrationMethod,
  MethodTheoryInsight,
  Monotonicity
} from '../types';
import { buildEvaluator, functionPresets } from './functionLibrary';
import {
  buildApproximationShapes,
  buildMethodTheoryInsight,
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

const DIRECTION_COLORS: Record<EstimateDirection, { fill: string; stroke: string }> = {
  over: { fill: 'rgba(230, 117, 23, 0.2)', stroke: 'rgba(194, 85, 0, 0.78)' },
  under: { fill: 'rgba(19, 128, 63, 0.19)', stroke: 'rgba(11, 98, 47, 0.78)' },
  exact: { fill: 'rgba(45, 108, 227, 0.16)', stroke: 'rgba(34, 84, 176, 0.72)' }
};

const MIDPOINT_SLICE_COUNT = 18;
const MIDPOINT_GAP_EPS = 1e-7;
const MIDPOINT_GAP_COLORS = {
  missing: 'rgba(24, 160, 87, 0.28)',
  excess: 'rgba(230, 122, 35, 0.26)'
};

interface Classification {
  monotonicity: Monotonicity;
  concavity: Concavity;
  source: 'preset' | 'custom';
}

interface MidpointGapSlice {
  x0: number;
  x1: number;
  curveY0: number;
  curveY1: number;
  approxY0: number;
  approxY1: number;
  relation: 'missing' | 'excess' | 'exact';
}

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

function formatDirection(direction: EstimateDirection): string {
  if (direction === 'over') {
    return 'Overestimate';
  }
  if (direction === 'under') {
    return 'Underestimate';
  }
  return 'Exact (within tolerance)';
}

function formatMonotonicity(monotonicity: Monotonicity): string {
  if (monotonicity === 'increasing') {
    return 'Increasing';
  }
  if (monotonicity === 'decreasing') {
    return 'Decreasing';
  }
  if (monotonicity === 'mixed') {
    return 'Mixed';
  }
  return 'Unknown';
}

function formatConcavity(concavity: Concavity): string {
  if (concavity === 'concave_up') {
    return 'Concave up';
  }
  if (concavity === 'concave_down') {
    return 'Concave down';
  }
  if (concavity === 'mixed') {
    return 'Mixed';
  }
  return 'Unknown';
}

function theoryStatusLabel(insight: MethodTheoryInsight | null): string {
  if (!insight) {
    return 'None';
  }
  if (insight.theoryStatus === 'supported') {
    return 'Supported';
  }
  if (insight.theoryStatus === 'not_applicable') {
    return 'Not applicable';
  }
  return 'Unavailable';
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

  const selectedPreset = useMemo(() => {
    if (mode !== 'preset') {
      return null;
    }
    return functionPresets.find((preset) => preset.id === presetId) ?? defaultPreset;
  }, [mode, presetId, defaultPreset]);

  const activeExpr = selectedPreset?.expr ?? customExpr;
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

  const integrationResult = output && !('error' in output) ? output : null;
  const outputError = output && 'error' in output ? output.error : null;

  const classification = useMemo<Classification>(() => {
    if (mode !== 'preset' || !selectedPreset?.analyze) {
      return {
        monotonicity: 'unknown',
        concavity: 'unknown',
        source: 'custom'
      };
    }

    try {
      const start = Math.min(a, b);
      const end = Math.max(a, b);
      const result = selectedPreset.analyze(start, end);
      return {
        ...result,
        source: 'preset'
      };
    } catch {
      return {
        monotonicity: 'unknown',
        concavity: 'unknown',
        source: 'preset'
      };
    }
  }, [a, b, mode, selectedPreset]);

  const theoryInsight = useMemo<MethodTheoryInsight | null>(() => {
    if (!integrationResult) {
      return null;
    }

    if (classification.source !== 'preset') {
      return {
        expectedDirection: null,
        theoryStatus: 'unsupported',
        reason: 'Directional theorem guidance is shown for preset functions only.',
        matchesObserved: null
      };
    }

    return buildMethodTheoryInsight({
      method,
      monotonicity: classification.monotonicity,
      concavity: classification.concavity,
      observedDirection: integrationResult.direction,
      a,
      b
    });
  }, [a, b, classification.concavity, classification.monotonicity, classification.source, integrationResult, method]);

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

      const midpointGapSlices: MidpointGapSlice[] = [];
      if (method === 'midpoint') {
        for (const shape of shapes) {
          const width = shape.x1 - shape.x0;
          for (let i = 0; i < MIDPOINT_SLICE_COUNT; i += 1) {
            const x0 = shape.x0 + (width * i) / MIDPOINT_SLICE_COUNT;
            const x1 = shape.x0 + (width * (i + 1)) / MIDPOINT_SLICE_COUNT;
            const curveY0 = parsed.evaluator(x0);
            const curveY1 = parsed.evaluator(x1);
            const approxY0 = shape.sampleY;
            const approxY1 = shape.sampleY;
            const avgGap = ((approxY0 - curveY0) + (approxY1 - curveY1)) / 2;

            let relation: MidpointGapSlice['relation'] = 'exact';
            if (avgGap > MIDPOINT_GAP_EPS) {
              relation = 'excess';
            } else if (avgGap < -MIDPOINT_GAP_EPS) {
              relation = 'missing';
            }

            midpointGapSlices.push({
              x0,
              x1,
              curveY0,
              curveY1,
              approxY0,
              approxY1,
              relation
            });
          }
        }
      }

      return { curves, shapes, midpointGapSlices, yRange: getNiceRange(allY) };
    } catch {
      return null;
    }
  }, [a, b, method, n, parsed.evaluator]);

  const shapeStyle = useMemo(() => {
    if (!integrationResult) {
      return DIRECTION_COLORS.exact;
    }

    const base = DIRECTION_COLORS[integrationResult.direction];
    if (theoryInsight?.theoryStatus === 'supported' && theoryInsight.matchesObserved === false) {
      return {
        fill: base.fill,
        stroke: 'rgba(166, 41, 41, 0.95)'
      };
    }

    return base;
  }, [integrationResult, theoryInsight]);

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

      {integrationResult ? (
        <>
          <div className="stats">
            <p>
              <strong>Estimated area:</strong> {formatNumber(integrationResult.estimate)}
            </p>
            <p>
              <strong>Reference area:</strong> {formatNumber(integrationResult.reference)}
            </p>
            <p>
              <strong>Signed error:</strong> {formatNumber(integrationResult.signedError)}
            </p>
            <p>
              <strong>Absolute error:</strong> {formatNumber(integrationResult.absError)}
            </p>
            <p>
              <strong>Relative error:</strong>{' '}
              {integrationResult.relError === null
                ? 'undefined (reference is 0)'
                : formatNumber(integrationResult.relError)}
            </p>
          </div>

          <section className="insight-panel" aria-label="method-insight-panel">
            <h3>Method Insight</h3>
            <p>
              <strong>Observed result:</strong> {formatDirection(integrationResult.direction)}
            </p>
            <p>
              <strong>Monotonicity:</strong> {formatMonotonicity(classification.monotonicity)}
            </p>
            <p>
              <strong>Concavity:</strong> {formatConcavity(classification.concavity)}
            </p>

            {theoryInsight?.theoryStatus === 'supported' && theoryInsight.expectedDirection ? (
              <>
                <p>
                  <strong>Expected by theorem:</strong> {formatDirection(theoryInsight.expectedDirection)}
                </p>
                {theoryInsight.matchesObserved === null ? (
                  <p className="muted">{theoryInsight.reason}</p>
                ) : (
                  <p>
                    <strong>Matches theorem:</strong> {theoryInsight.matchesObserved ? 'Yes' : 'No'}
                  </p>
                )}
              </>
            ) : null}

            {theoryInsight && theoryInsight.theoryStatus !== 'supported' ? (
              <p className="muted">{theoryInsight.reason}</p>
            ) : null}

            {method === 'midpoint' ? (
              <p className="proof-note">
                <strong>Visual proof (midpoint):</strong> Green gap slices are missing area where the
                curve is above the rectangle. Orange slices are excess area where the rectangle sits
                above the curve.
              </p>
            ) : null}
          </section>
        </>
      ) : null}

      <div className="graph-wrap">
        {integrationResult ? (
          <div className="graph-legend" aria-label="graph-legend">
            <span className={`legend-pill legend-${integrationResult.direction}`}>
              Observed: {formatDirection(integrationResult.direction)}
            </span>
            <span className="legend-pill legend-neutral">Theory: {theoryStatusLabel(theoryInsight)}</span>
            {method === 'midpoint' ? (
              <>
                <span className="legend-pill legend-mid-missing">Midpoint gap: missing area</span>
                <span className="legend-pill legend-mid-excess">Midpoint gap: excess area</span>
              </>
            ) : null}
            {theoryInsight?.theoryStatus === 'supported' && theoryInsight.matchesObserved === false ? (
              <span className="legend-pill legend-warning">Observed mismatch with theorem</span>
            ) : null}
          </div>
        ) : null}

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

            {method === 'midpoint'
              ? graphData.midpointGapSlices.map((slice, index) => {
                  if (slice.relation === 'exact') {
                    return null;
                  }

                  const [sx0, sCurveY0] = toScreen(
                    slice.x0,
                    slice.curveY0,
                    graphData.yRange.min,
                    graphData.yRange.max
                  );
                  const [sx1, sCurveY1] = toScreen(
                    slice.x1,
                    slice.curveY1,
                    graphData.yRange.min,
                    graphData.yRange.max
                  );
                  const [, sApproxY0] = toScreen(
                    slice.x0,
                    slice.approxY0,
                    graphData.yRange.min,
                    graphData.yRange.max
                  );
                  const [, sApproxY1] = toScreen(
                    slice.x1,
                    slice.approxY1,
                    graphData.yRange.min,
                    graphData.yRange.max
                  );

                  const points = `${sx0},${sCurveY0} ${sx1},${sCurveY1} ${sx1},${sApproxY1} ${sx0},${sApproxY0}`;
                  return (
                    <polygon
                      key={`gap-${index}`}
                      points={points}
                      fill={
                        slice.relation === 'missing'
                          ? MIDPOINT_GAP_COLORS.missing
                          : MIDPOINT_GAP_COLORS.excess
                      }
                      stroke="none"
                    />
                  );
                })
              : null}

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
                    fill={shapeStyle.fill}
                    stroke={shapeStyle.stroke}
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
                  fill={shapeStyle.fill}
                  stroke={shapeStyle.stroke}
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
