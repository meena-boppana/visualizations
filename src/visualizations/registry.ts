import type { VisualizationModule } from './types';
import { IntegrationVisualization } from './integration/IntegrationVisualization';
import { integrationMeta } from './integration/meta';

const modulesBySlug: Record<string, VisualizationModule> = {
  'integration-approximation': {
    meta: integrationMeta,
    render: IntegrationVisualization
  }
};

export const visualizationPageSlugs = ['integration-approximation'] as const;

export const visualizations: VisualizationModule[] = visualizationPageSlugs.map((slug) => {
  const module = modulesBySlug[slug];
  if (!module) {
    throw new Error(`Missing visualization module registration for slug: ${slug}`);
  }
  return module;
});
