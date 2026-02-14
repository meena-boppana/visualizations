import { visualizations } from '../visualizations/registry';

function joinBase(base: string, path: string): string {
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!normalizedBase) {
    return normalizedPath;
  }
  return `${normalizedBase}${normalizedPath}`;
}

interface VisualizationPageProps {
  slug: string;
}

export function VisualizationPage({ slug }: VisualizationPageProps) {
  const item = visualizations.find((candidate) => candidate.meta.slug === slug);
  const base = import.meta.env.BASE_URL;

  if (!item) {
    return (
      <main className="layout">
        <h1>Visualization not found</h1>
        <p className="muted">No visualization is registered at slug: {slug}</p>
        <a className="button" href={joinBase(base, '/')}>
          Back to homepage
        </a>
      </main>
    );
  }

  const Component = item.render;

  return (
    <main className="layout">
      <nav>
        <a className="link" href={joinBase(base, '/')}>
          Home
        </a>
      </nav>
      <Component />
    </main>
  );
}
