import { visualizations } from '../visualizations/registry';

function joinBase(base: string, path: string): string {
  const normalizedBase = base.endsWith('/') ? base.slice(0, -1) : base;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!normalizedBase) {
    return normalizedPath;
  }
  return `${normalizedBase}${normalizedPath}`;
}

export function HomePage() {
  const base = import.meta.env.BASE_URL;

  return (
    <main className="layout">
      <header>
        <h1>Math Visualizations</h1>
        <p className="muted">
          Interactive visual tools for explaining core math concepts.
        </p>
      </header>

      <section className="cards">
        {visualizations.map(({ meta }) => (
          <article key={meta.slug} className="card">
            <h2>{meta.title}</h2>
            <p>{meta.summary}</p>
            <p className="tags">{meta.tags.join(' · ')}</p>
            <a className="button" href={joinBase(base, `viz/${meta.slug}/`)}>
              Open visualization
            </a>
          </article>
        ))}
      </section>
    </main>
  );
}
