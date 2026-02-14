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
  absError: number;
  relError: number | null;
}
