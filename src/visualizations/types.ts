import type { ComponentType } from 'react';

export interface VisualizationMeta {
  slug: string;
  title: string;
  summary: string;
  tags: string[];
}

export interface VisualizationModule {
  meta: VisualizationMeta;
  render: ComponentType;
}

export type IntegrationMethod = 'left' | 'midpoint' | 'right' | 'trapezoid';
export type EstimateDirection = 'over' | 'under' | 'exact';
export type Monotonicity = 'increasing' | 'decreasing' | 'mixed' | 'unknown';
export type Concavity = 'concave_up' | 'concave_down' | 'mixed' | 'unknown';
export type TheoryStatus = 'supported' | 'unsupported' | 'not_applicable';

export interface IntegrationInputs {
  expr: string;
  a: number;
  b: number;
  n: number;
  method: IntegrationMethod;
}

export interface IntegrationResult {
  estimate: number;
  reference: number;
  signedError: number;
  absError: number;
  relError: number | null;
  direction: EstimateDirection;
}

export interface MethodTheoryInsight {
  expectedDirection: EstimateDirection | null;
  theoryStatus: TheoryStatus;
  reason: string;
  matchesObserved: boolean | null;
}
